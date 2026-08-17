import { AppError } from '../../common/errors/AppError';
import { ListOrdersQuery, UpdateOrderStatusDto } from './orders.dto';
import { adminAuditLogRepository, orderStatusHistoryRepository, ordersRepository, usersRepository } from '../../repositories';
import { OrderStatusHistoryRow, OrderWithRelationsRow, OrderCustomerRef } from '../../models';
import { AUDIT_ACTIONS, ORDER_STATUS_TRANSITIONS } from '../../common/constants/business.constants';

function toOrderSummary(row: OrderWithRelationsRow & { order_items?: { quantity: number }[] }) {
  return {
    id: row.id,
    orderNumber: row.order_number,
    status: row.status,
    total: row.total,
    itemCount: (row.order_items ?? []).reduce((s, i) => s + i.quantity, 0),
    createdAt: row.created_at,
  };
}

function toOrderDetail(row: OrderWithRelationsRow) {
  return {
    id: row.id,
    orderNumber: row.order_number,
    status: row.status,
    subtotal: row.subtotal,
    shippingCost: row.shipping_cost,
    tax: row.tax,
    total: row.total,
    shippingAddress: row.shipping_address_snapshot,
    shippingMethod: row.shipping_method,
    contactEmail: row.contact_email,
    loyaltyPointsAwarded: row.loyalty_points_awarded,
    items: (row.order_items ?? []).map((i) => ({
      id: i.id,
      productTitle: i.product_title,
      variantLabel: i.variant_label,
      sku: i.sku,
      quantity: i.quantity,
      unitPrice: i.unit_price,
      lineTotal: Math.round(i.unit_price * i.quantity * 100) / 100,
    })),
    statusHistory: (row.order_status_history ?? [])
      .slice()
      .sort((a: OrderStatusHistoryRow, b: OrderStatusHistoryRow) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
      .map((h) => ({ status: h.status, note: h.note, createdAt: h.created_at })),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const ordersService = {
  // -------------------- Customer --------------------
  async listMyOrders(userId: string, page: number, perPage: number) {
    const { items, count } = await ordersRepository.listForUser(userId, page, perPage);

    return {
      items: items.map(toOrderSummary),
      total: count,
      page,
      perPage,
      totalPages: Math.max(1, Math.ceil(count / perPage)),
    };
  },

  async getMyOrder(userId: string, orderId: string) {
    const order = await ordersRepository.findByIdForUser(orderId, userId);
    if (!order) throw AppError.notFound('Order not found');
    return toOrderDetail(order);
  },

  // -------------------- Admin --------------------
  async adminGetOrder(orderId: string) {
    const order = await ordersRepository.findByIdWithCustomer(orderId);
    if (!order) throw AppError.notFound('Order not found');
    return { ...toOrderDetail(order), customer: order.users ?? null };
  },

  async adminListOrders(query: ListOrdersQuery) {
    let resolvedUserId: string | undefined;
    if (query.customerEmail) {
      const user = await usersRepository.findIdByEmailIlike(query.customerEmail);
      resolvedUserId = user?.id;
    }

    const { items, count } = await ordersRepository.adminList(query, resolvedUserId);

    return {
      items: (items as (OrderWithRelationsRow & { users: OrderCustomerRef | null })[]).map((row) => ({
        ...toOrderSummary(row),
        customer: row.users ?? null,
      })),
      total: count,
      page: query.page,
      perPage: query.perPage,
      totalPages: Math.max(1, Math.ceil(count / query.perPage)),
    };
  },

  async adminUpdateOrderStatus(orderId: string, dto: UpdateOrderStatusDto, adminUserId: string) {
    const order = await ordersRepository.findStatusById(orderId);
    if (!order) throw AppError.notFound('Order not found');

    const allowed = ORDER_STATUS_TRANSITIONS[order.status] ?? [];
    if (order.status !== dto.status && !allowed.includes(dto.status)) {
      throw AppError.badRequest(
        `Cannot transition order from "${order.status}" to "${dto.status}"`,
        'INVALID_STATUS_TRANSITION',
      );
    }

    const updated = await ordersRepository.updateStatus(orderId, { status: dto.status });

    await orderStatusHistoryRepository.create({
      order_id: orderId,
      status: dto.status,
      changed_by: adminUserId,
      note: dto.note,
    });

    await adminAuditLogRepository.record({
      admin_user_id: adminUserId,
      action: AUDIT_ACTIONS.ORDER_STATUS_UPDATED,
      entity_type: 'order',
      entity_id: orderId,
      metadata: { from: order.status, to: dto.status, note: dto.note },
    });

    return toOrderDetail(updated);
  },
};

import { supabase } from '../supabase/client';
import {
  OrderCustomerRef,
  OrderRow,
  OrderStatusHistoryInsert,
  OrderUpdate,
  OrderWithRelationsRow,
} from '../models';
import { assertNoError, unwrapList, unwrapListWithCount, unwrapNullable, unwrapRequired } from './base.repository';
import { ListOrdersQuery } from '../modules/orders/orders.dto';

const TABLE = 'orders';
export const ORDER_DETAIL_SELECT = '*, order_items(*), order_status_history(*)';

export const ordersRepository = {
  async listForUser(userId: string, page: number, perPage: number) {
    const result = await supabase
      .from(TABLE)
      .select('*, order_items(quantity)', { count: 'exact' })
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range((page - 1) * perPage, page * perPage - 1);
    return unwrapListWithCount<OrderWithRelationsRow & { order_items: { quantity: number }[] }>(
      result as any,
      'Failed to load orders',
    );
  },

  async findByIdForUser(orderId: string, userId: string): Promise<OrderWithRelationsRow | null> {
    const result = await supabase
      .from(TABLE)
      .select(ORDER_DETAIL_SELECT)
      .eq('id', orderId)
      .eq('user_id', userId)
      .maybeSingle();
    return unwrapNullable(result as any, 'Failed to load order');
  },

  async findByIdWithCustomer(orderId: string): Promise<(OrderWithRelationsRow & { users: OrderCustomerRef | null }) | null> {
    const result = await supabase
      .from(TABLE)
      .select(`${ORDER_DETAIL_SELECT}, users(id, email, full_name)`)
      .eq('id', orderId)
      .maybeSingle();
    return unwrapNullable(result as any, 'Failed to load order');
  },

  async findStatusById(orderId: string): Promise<Pick<OrderRow, 'id' | 'status'> | null> {
    const result = await supabase.from(TABLE).select('id, status').eq('id', orderId).maybeSingle();
    return unwrapNullable(result as any, 'Failed to look up order');
  },

  async adminList(query: ListOrdersQuery, resolvedUserId?: string) {
    let dbQuery = supabase.from(TABLE).select('*, order_items(quantity), users(email, full_name)', { count: 'exact' });

    if (query.status) dbQuery = dbQuery.eq('status', query.status);
    if (query.dateFrom) dbQuery = dbQuery.gte('created_at', query.dateFrom);
    if (query.dateTo) dbQuery = dbQuery.lte('created_at', query.dateTo);
    if (query.customerEmail) {
      dbQuery = dbQuery.eq('user_id', resolvedUserId ?? '00000000-0000-0000-0000-000000000000');
    }

    const result = await dbQuery
      .order('created_at', { ascending: false })
      .range((query.page - 1) * query.perPage, query.page * query.perPage - 1);
    return unwrapListWithCount<OrderWithRelationsRow & { order_items: { quantity: number }[]; users: OrderCustomerRef | null }>(
      result as any,
      'Failed to load orders',
    );
  },

  async listLoyaltyHistoryForUser(userId: string) {
    const result = await supabase
      .from(TABLE)
      .select('id, order_number, loyalty_points_awarded, created_at')
      .eq('user_id', userId)
      .gt('loyalty_points_awarded', 0)
      .order('created_at', { ascending: false });
    return unwrapList<Pick<OrderRow, 'id' | 'order_number' | 'loyalty_points_awarded' | 'created_at'>>(
      result as any,
      'Failed to load loyalty history',
    );
  },

  async listForCustomer(customerId: string) {
    const result = await supabase
      .from(TABLE)
      .select('id, order_number, status, total, created_at')
      .eq('user_id', customerId)
      .order('created_at', { ascending: false });
    return unwrapList(result as any, 'Failed to load customer orders');
  },

  async updateStatus(orderId: string, patch: OrderUpdate): Promise<OrderWithRelationsRow> {
    const result = await supabase.from(TABLE).update(patch).eq('id', orderId).select(ORDER_DETAIL_SELECT).single();
    return unwrapRequired(result as any, 'Failed to update order status');
  },
};

export const orderStatusHistoryRepository = {
  async create(insert: OrderStatusHistoryInsert): Promise<void> {
    const result = await supabase.from('order_status_history').insert(insert);
    assertNoError(result as any, 'Failed to record order status history');
  },
};

import { IsoDateTime, OrderStatus, Uuid } from './enums';

/** Mirrors the `orders` table. */
export interface OrderRow {
  id: Uuid;
  user_id: Uuid | null;
  order_number: string;
  status: OrderStatus;
  subtotal: number;
  shipping_cost: number;
  tax: number;
  total: number;
  shipping_address_id: Uuid | null;
  shipping_address_snapshot: Record<string, unknown> | null;
  shipping_method: string | null;
  stripe_payment_intent_id: string | null;
  contact_email: string | null;
  loyalty_points_awarded: number;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
}

/** Mirrors the `order_items` table. */
export interface OrderItemRow {
  id: Uuid;
  order_id: Uuid;
  variant_id: Uuid | null;
  product_title: string;
  variant_label: string | null;
  sku: string | null;
  quantity: number;
  unit_price: number;
}

/** Mirrors the `order_status_history` table. */
export interface OrderStatusHistoryRow {
  id: Uuid;
  order_id: Uuid;
  status: OrderStatus;
  changed_by: Uuid | null;
  note: string | null;
  created_at: IsoDateTime;
}

export interface OrderWithRelationsRow extends OrderRow {
  order_items: OrderItemRow[];
  order_status_history: OrderStatusHistoryRow[];
}

export interface OrderCustomerRef {
  id: Uuid;
  email: string;
  full_name: string | null;
}

export type OrderUpdate = Partial<Pick<OrderRow, 'status'>>;
export type OrderStatusHistoryInsert = Pick<OrderStatusHistoryRow, 'order_id' | 'status'> &
  Partial<Pick<OrderStatusHistoryRow, 'changed_by' | 'note'>>;

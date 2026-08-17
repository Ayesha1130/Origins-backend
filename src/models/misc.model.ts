import { CheckoutSessionStatus, IsoDateTime, Uuid } from './enums';

/** Mirrors the `wishlists` table. */
export interface WishlistRow {
  id: Uuid;
  user_id: Uuid;
  product_id: Uuid;
  created_at: IsoDateTime;
}

/** Mirrors the `recently_viewed` table. */
export interface RecentlyViewedRow {
  id: Uuid;
  user_id: Uuid | null;
  session_token: string | null;
  product_id: Uuid;
  viewed_at: IsoDateTime;
}

/** Mirrors the `admin_audit_log` table. */
export interface AdminAuditLogRow {
  id: Uuid;
  admin_user_id: Uuid | null;
  action: string;
  entity_type: string;
  entity_id: string | null;
  metadata: Record<string, unknown> | null;
  created_at: IsoDateTime;
}

/** Mirrors the `checkout_sessions` table. */
export interface CheckoutSessionRow {
  id: Uuid;
  cart_id: Uuid;
  user_id: Uuid | null;
  stripe_payment_intent_id: string | null;
  shipping_address_id: Uuid | null;
  shipping_address_snapshot: Record<string, unknown>;
  shipping_method: string;
  contact_email: string | null;
  subtotal: number;
  shipping_cost: number;
  tax: number;
  total: number;
  status: CheckoutSessionStatus;
  order_id: Uuid | null;
  created_at: IsoDateTime;
}

export type WishlistInsert = Pick<WishlistRow, 'user_id' | 'product_id'>;
export type RecentlyViewedInsert = Pick<RecentlyViewedRow, 'product_id'> &
  Partial<Pick<RecentlyViewedRow, 'user_id' | 'session_token'>>;
export type AdminAuditLogInsert = Pick<AdminAuditLogRow, 'action' | 'entity_type'> &
  Partial<Pick<AdminAuditLogRow, 'admin_user_id' | 'entity_id' | 'metadata'>>;
export type CheckoutSessionInsert = Pick<
  CheckoutSessionRow,
  'cart_id' | 'shipping_address_snapshot' | 'shipping_method' | 'subtotal' | 'shipping_cost' | 'tax' | 'total'
> &
  Partial<
    Pick<
      CheckoutSessionRow,
      'user_id' | 'stripe_payment_intent_id' | 'shipping_address_id' | 'contact_email' | 'status'
    >
  >;
export type CheckoutSessionUpdate = Partial<Pick<CheckoutSessionRow, 'status' | 'order_id'>>;

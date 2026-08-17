export const LOYALTY_TIERS = [
  { name: 'platinum', minPoints: 5000 },
  { name: 'gold', minPoints: 2000 },
  { name: 'silver', minPoints: 500 },
  { name: 'bronze', minPoints: 0 },
] as const;

export const SHIPPING_RATES: Record<string, number> = { standard: 6.99, express: 19.99 };
export const FREE_STANDARD_SHIPPING_THRESHOLD = 150;
/** Flat placeholder tax rate; swap for a tax service (e.g. Stripe Tax) post-MVP. */
export const TAX_RATE = 0.08;

export const MAX_RECENTLY_VIEWED = 20;
export const DEFAULT_RELATED_PRODUCTS_LIMIT = 8;
export const LOW_STOCK_THRESHOLD = 5;

export const GUEST_CART_TOKEN_LENGTH = 32;

/** Valid forward transitions for the order status lifecycle (PRD section 17). */
export const ORDER_STATUS_TRANSITIONS: Record<string, string[]> = {
  pending: ['processing', 'cancelled'],
  processing: ['shipped', 'cancelled'],
  shipped: ['delivered', 'refunded'],
  delivered: ['refunded'],
  cancelled: [],
  refunded: [],
};

export const AUDIT_ACTIONS = {
  CUSTOMER_REACTIVATED: 'customer.reactivated',
  CUSTOMER_DEACTIVATED: 'customer.deactivated',
  ORDER_STATUS_UPDATED: 'order.status_updated',
} as const;

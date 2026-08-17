/**
 * Enum types mirroring Postgres `create type ... as enum (...)` definitions
 * in supabase/migrations/0001_init_schema.sql.
 *
 * These are exposed both as runtime enum objects (for referencing well-known
 * values, e.g. `UserRoleEnum.Admin`) and as plain string-literal union types
 * (`UserRole`, `ProductStatus`, ...) so they structurally match the string
 * values returned by Supabase and validated by Zod DTOs without requiring
 * casts at every call site.
 */

export const UserRoleEnum = {
  Customer: 'customer',
  Admin: 'admin',
  SuperAdmin: 'super_admin',
} as const;
export type UserRole = (typeof UserRoleEnum)[keyof typeof UserRoleEnum];

export const ProductStatusEnum = {
  Draft: 'draft',
  Active: 'active',
  Archived: 'archived',
} as const;
export type ProductStatus = (typeof ProductStatusEnum)[keyof typeof ProductStatusEnum];

export const CartStatusEnum = {
  Active: 'active',
  Converted: 'converted',
  Abandoned: 'abandoned',
} as const;
export type CartStatus = (typeof CartStatusEnum)[keyof typeof CartStatusEnum];

export const OrderStatusEnum = {
  Pending: 'pending',
  Processing: 'processing',
  Shipped: 'shipped',
  Delivered: 'delivered',
  Cancelled: 'cancelled',
  Refunded: 'refunded',
} as const;
export type OrderStatus = (typeof OrderStatusEnum)[keyof typeof OrderStatusEnum];

export const CheckoutSessionStatusEnum = {
  Pending: 'pending',
  Completed: 'completed',
  Failed: 'failed',
  Expired: 'expired',
} as const;
export type CheckoutSessionStatus = (typeof CheckoutSessionStatusEnum)[keyof typeof CheckoutSessionStatusEnum];

export type Uuid = string;
export type IsoDateTime = string;

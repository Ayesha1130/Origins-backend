import { CartStatus, IsoDateTime, Uuid } from './enums';
import { ProductVariantRow, ProductRow } from './catalog.model';

/** Mirrors the `carts` table. */
export interface CartRow {
  id: Uuid;
  user_id: Uuid | null;
  guest_token: string | null;
  status: CartStatus;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
}

/** Mirrors the `cart_items` table. */
export interface CartItemRow {
  id: Uuid;
  cart_id: Uuid;
  variant_id: Uuid;
  quantity: number;
  price_at_add: number;
  created_at: IsoDateTime;
}

/** Variant projection nested under a cart item join, itself nesting its parent product. */
export interface CartItemVariantRef
  extends Pick<ProductVariantRow, 'id' | 'sku' | 'size' | 'color' | 'fit' | 'image_urls' | 'stock_quantity' | 'price_override'> {
  products: Pick<ProductRow, 'id' | 'title' | 'slug' | 'base_price'> | null;
}

export interface CartItemWithVariantRow extends CartItemRow {
  product_variants: CartItemVariantRef | null;
}

export type CartInsert = { user_id: Uuid; status: CartStatus } | { guest_token: string; status: CartStatus };
export type CartItemInsert = Pick<CartItemRow, 'cart_id' | 'variant_id' | 'quantity' | 'price_at_add'>;
export type CartItemUpdate = Partial<Pick<CartItemRow, 'quantity' | 'price_at_add'>>;

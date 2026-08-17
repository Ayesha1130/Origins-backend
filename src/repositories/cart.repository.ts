import { supabase } from '../supabase/client';
import { CartItemInsert, CartItemUpdate, CartItemWithVariantRow, CartRow } from '../models';
import { assertNoError, unwrapList, unwrapNullable, unwrapRequired } from './base.repository';

const CARTS_TABLE = 'carts';
const CART_ITEMS_TABLE = 'cart_items';
export const CART_ITEMS_SELECT =
  '*, product_variants(id, sku, size, color, fit, image_urls, stock_quantity, price_override, products(id, title, slug, base_price))';

export const cartsRepository = {
  async findActiveByUserId(userId: string): Promise<Pick<CartRow, 'id'> | null> {
    const result = await supabase.from(CARTS_TABLE).select('id').eq('user_id', userId).eq('status', 'active').maybeSingle();
    return unwrapNullable(result as any, 'Failed to look up cart');
  },

  async findActiveByGuestToken(guestToken: string): Promise<Pick<CartRow, 'id'> | null> {
    const result = await supabase
      .from(CARTS_TABLE)
      .select('id')
      .eq('guest_token', guestToken)
      .eq('status', 'active')
      .maybeSingle();
    return unwrapNullable(result as any, 'Failed to look up cart');
  },

  async createForUser(userId: string): Promise<Pick<CartRow, 'id'>> {
    const result = await supabase.from(CARTS_TABLE).insert({ user_id: userId, status: 'active' }).select('id').single();
    return unwrapRequired(result as any, 'Failed to create cart');
  },

  async createForGuest(guestToken: string): Promise<Pick<CartRow, 'id'>> {
    const result = await supabase
      .from(CARTS_TABLE)
      .insert({ guest_token: guestToken, status: 'active' })
      .select('id')
      .single();
    return unwrapRequired(result as any, 'Failed to create cart');
  },

  async markAbandoned(cartId: string): Promise<void> {
    const result = await supabase.from(CARTS_TABLE).update({ status: 'abandoned' }).eq('id', cartId);
    assertNoError(result as any, 'Failed to mark cart abandoned');
  },
};

export const cartItemsRepository = {
  async listForCart(cartId: string): Promise<CartItemWithVariantRow[]> {
    const result = await supabase
      .from(CART_ITEMS_TABLE)
      .select(CART_ITEMS_SELECT)
      .eq('cart_id', cartId)
      .order('created_at', { ascending: true });
    return unwrapList(result as any, 'Failed to load cart');
  },

  async listRawForCart(cartId: string): Promise<{ variant_id: string; quantity: number; price_at_add: number }[]> {
    const result = await supabase.from(CART_ITEMS_TABLE).select('variant_id, quantity, price_at_add').eq('cart_id', cartId);
    return unwrapList(result as any, 'Failed to load cart items');
  },

  async listRawForCartAsMap(cartId: string): Promise<Map<string, { id: string; quantity: number }>> {
    const result = await supabase.from(CART_ITEMS_TABLE).select('id, variant_id, quantity').eq('cart_id', cartId);
    const rows = unwrapList<{ id: string; variant_id: string; quantity: number }>(result as any, 'Failed to load cart items');
    return new Map(rows.map((row) => [row.variant_id, { id: row.id, quantity: row.quantity }]));
  },

  async findByCartAndVariant(cartId: string, variantId: string): Promise<{ id: string; quantity: number } | null> {
    const result = await supabase
      .from(CART_ITEMS_TABLE)
      .select('id, quantity')
      .eq('cart_id', cartId)
      .eq('variant_id', variantId)
      .maybeSingle();
    return unwrapNullable(result as any, 'Failed to look up cart item');
  },

  async findByIdInCart(
    itemId: string,
    cartId: string,
  ): Promise<{ id: string; variant_id: string; product_variants: { stock_quantity: number } | null } | null> {
    const result = await supabase
      .from(CART_ITEMS_TABLE)
      .select('id, variant_id, product_variants(stock_quantity)')
      .eq('id', itemId)
      .eq('cart_id', cartId)
      .maybeSingle();
    return unwrapNullable(result as any, 'Failed to look up cart item');
  },

  async create(insert: CartItemInsert): Promise<void> {
    const result = await supabase.from(CART_ITEMS_TABLE).insert(insert);
    assertNoError(result as any, 'Failed to add item to cart');
  },

  async update(id: string, patch: CartItemUpdate): Promise<void> {
    const result = await supabase.from(CART_ITEMS_TABLE).update(patch).eq('id', id);
    assertNoError(result as any, 'Failed to update cart item');
  },

  async delete(id: string, cartId: string): Promise<void> {
    const result = await supabase.from(CART_ITEMS_TABLE).delete().eq('id', id).eq('cart_id', cartId);
    assertNoError(result as any, 'Failed to remove cart item');
  },
};

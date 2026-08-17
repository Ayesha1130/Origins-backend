import { supabase } from '../supabase/client';
import { assertNoError, unwrapList } from './base.repository';

const TABLE = 'wishlists';
export const WISHLIST_SELECT =
  '*, products(id, title, slug, brand, base_price, status, product_variants(image_urls, stock_quantity, price_override))';

export interface WishlistProductVariantRow {
  image_urls: string[] | null;
  stock_quantity: number | null;
  price_override: number | null;
}

export interface WishlistProductRow {
  id: string;
  title: string;
  slug: string;
  brand: string | null;
  base_price: number;
  status: string;
  product_variants: WishlistProductVariantRow[] | null;
}

export interface WishlistWithProductRow {
  id: string;
  user_id: string;
  product_id: string;
  created_at: string;
  products: WishlistProductRow | null;
}

export const wishlistRepository = {
  async listForUser(userId: string): Promise<WishlistWithProductRow[]> {
    const result = await supabase
      .from(TABLE)
      .select(WISHLIST_SELECT)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    return unwrapList<WishlistWithProductRow>(result as any, 'Failed to load wishlist');
  },

  async upsert(userId: string, productId: string): Promise<void> {
    const result = await supabase
      .from(TABLE)
      .upsert({ user_id: userId, product_id: productId }, { onConflict: 'user_id,product_id', ignoreDuplicates: true });
    assertNoError(result as any, 'Failed to add to wishlist');
  },

  async remove(userId: string, productId: string): Promise<void> {
    const result = await supabase.from(TABLE).delete().eq('user_id', userId).eq('product_id', productId);
    assertNoError(result as any, 'Failed to remove from wishlist');
  },
};

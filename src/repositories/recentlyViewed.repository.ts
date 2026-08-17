import { supabase } from '../supabase/client';
import { assertNoError, unwrapList } from './base.repository';

const TABLE = 'recently_viewed';

export interface RecentlyViewedProductVariantRow {
  image_urls: string[] | null;
}

export interface RecentlyViewedProductRow {
  id: string;
  title: string;
  slug: string;
  brand: string | null;
  base_price: number;
  product_variants: RecentlyViewedProductVariantRow[] | null;
}

export interface RecentlyViewedWithProductRow {
  product_id: string;
  viewed_at: string;
  products: RecentlyViewedProductRow | null;
}

export const recentlyViewedRepository = {
  async insert(params: { userId?: string; sessionToken?: string; productId: string }): Promise<void> {
    const result = await supabase.from(TABLE).insert({
      user_id: params.userId ?? null,
      session_token: params.userId ? null : params.sessionToken ?? null,
      product_id: params.productId,
    });
    assertNoError(result as any, 'Failed to record recently viewed product');
  },

  async listIdsForOwner(column: 'user_id' | 'session_token', value: string): Promise<{ id: string }[]> {
    const result = await supabase.from(TABLE).select('id').eq(column, value).order('viewed_at', { ascending: false });
    return unwrapList(result as any, 'Failed to load recently viewed history');
  },

  async deleteByIds(ids: string[]): Promise<void> {
    if (!ids.length) return;
    const result = await supabase.from(TABLE).delete().in('id', ids);
    assertNoError(result as any, 'Failed to trim recently viewed history');
  },

  async listWithProduct(column: 'user_id' | 'session_token', value: string, limit: number): Promise<RecentlyViewedWithProductRow[]> {
    const result = await supabase
      .from(TABLE)
      .select('product_id, viewed_at, products(id, title, slug, brand, base_price, product_variants(image_urls))')
      .eq(column, value)
      .order('viewed_at', { ascending: false })
      .limit(limit);
    return unwrapList<RecentlyViewedWithProductRow>(result as any, 'Failed to load recently viewed products');
  },
};

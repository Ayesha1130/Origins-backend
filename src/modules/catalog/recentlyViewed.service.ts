import { recentlyViewedRepository } from '../../repositories';
import { RecentlyViewedWithProductRow } from '../../repositories/recentlyViewed.repository';
import { MAX_RECENTLY_VIEWED } from '../../common/constants/business.constants';

export const recentlyViewedService = {
  async track(productId: string, opts: { userId?: string; sessionToken?: string }) {
    if (!opts.userId && !opts.sessionToken) return;

    await recentlyViewedRepository.insert({ userId: opts.userId, sessionToken: opts.sessionToken, productId });

    // Trim history so the table doesn't grow unbounded per visitor
    const column = opts.userId ? 'user_id' : 'session_token';
    const value = (opts.userId ?? opts.sessionToken) as string;

    const rows = await recentlyViewedRepository.listIdsForOwner(column, value);

    if (rows.length > MAX_RECENTLY_VIEWED) {
      const idsToDelete = rows.slice(MAX_RECENTLY_VIEWED).map((r) => r.id);
      await recentlyViewedRepository.deleteByIds(idsToDelete);
    }
  },

  async list(opts: { userId?: string; sessionToken?: string }, limit = 10) {
    if (!opts.userId && !opts.sessionToken) return [];

    const column = opts.userId ? 'user_id' : 'session_token';
    const value = (opts.userId ?? opts.sessionToken) as string;

    const data = await recentlyViewedRepository.listWithProduct(column, value, limit);

    return data.map((row: RecentlyViewedWithProductRow) => ({
      productId: row.product_id,
      viewedAt: row.viewed_at,
      product: row.products
        ? {
            id: row.products.id,
            title: row.products.title,
            slug: row.products.slug,
            brand: row.products.brand,
            basePrice: row.products.base_price,
            image: row.products.product_variants?.[0]?.image_urls?.[0] ?? null,
          }
        : null,
    }));
  },
};

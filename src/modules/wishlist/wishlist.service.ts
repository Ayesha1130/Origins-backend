import { AppError } from '../../common/errors/AppError';
import { productsRepository, wishlistRepository } from '../../repositories';
import { WishlistWithProductRow } from '../../repositories/wishlist.repository';

function toWishlistItem(row: WishlistWithProductRow) {
  const product = row.products;
  const variants = product?.product_variants ?? [];
  const totalStock = variants.reduce((s, v) => s + (v.stock_quantity ?? 0), 0);
  const prices = variants.length
    ? variants.map((v) => v.price_override ?? product!.base_price)
    : [product?.base_price ?? 0];

  return {
    id: row.id,
    productId: row.product_id,
    addedAt: row.created_at,
    product: product
      ? {
          id: product.id,
          title: product.title,
          slug: product.slug,
          brand: product.brand,
          priceFrom: Math.min(...prices),
          inStock: totalStock > 0,
          isActive: product.status === 'active',
          image: variants[0]?.image_urls?.[0] ?? null,
        }
      : null,
  };
}

export const wishlistService = {
  async list(userId: string) {
    const rows = await wishlistRepository.listForUser(userId);
    return rows.map(toWishlistItem);
  },

  async add(userId: string, productId: string) {
    const product = await productsRepository.findByIdExists(productId);
    if (!product) throw AppError.notFound('Product not found');

    await wishlistRepository.upsert(userId, productId);

    return this.list(userId);
  },

  async remove(userId: string, productId: string) {
    await wishlistRepository.remove(userId, productId);
    return this.list(userId);
  },
};

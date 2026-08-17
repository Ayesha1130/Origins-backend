import { nanoid } from 'nanoid';
import { AppError } from '../../common/errors/AppError';
import { cartItemsRepository, cartsRepository, productVariantsRepository } from '../../repositories';
import { CartItemWithVariantRow } from '../../models';
import { GUEST_CART_TOKEN_LENGTH } from '../../common/constants/business.constants';

export interface CartIdentity {
  userId?: string;
  guestToken?: string;
}

function toCartItem(row: CartItemWithVariantRow) {
  const variant = row.product_variants;
  const product = variant?.products;
  const effectivePrice = variant?.price_override ?? product?.base_price ?? row.price_at_add;

  return {
    id: row.id,
    variantId: row.variant_id,
    quantity: row.quantity,
    priceAtAdd: row.price_at_add,
    currentPrice: effectivePrice,
    inStock: (variant?.stock_quantity ?? 0) >= row.quantity,
    availableStock: variant?.stock_quantity ?? 0,
    variant: variant
      ? {
          id: variant.id,
          sku: variant.sku,
          size: variant.size,
          color: variant.color,
          fit: variant.fit,
          imageUrl: variant.image_urls?.[0] ?? null,
        }
      : null,
    product: product ? { id: product.id, title: product.title, slug: product.slug } : null,
  };
}

export const cartService = {
  /** Generates a fresh opaque guest cart token (used by the controller to set a cookie). */
  generateGuestToken(): string {
    return nanoid(GUEST_CART_TOKEN_LENGTH);
  },

  async getOrCreateActiveCart(identity: CartIdentity): Promise<string> {
    if (identity.userId) {
      const existing = await cartsRepository.findActiveByUserId(identity.userId);
      if (existing) return existing.id;

      const created = await cartsRepository.createForUser(identity.userId);
      return created.id;
    }

    if (identity.guestToken) {
      const existing = await cartsRepository.findActiveByGuestToken(identity.guestToken);
      if (existing) return existing.id;

      const created = await cartsRepository.createForGuest(identity.guestToken);
      return created.id;
    }

    throw AppError.badRequest('Cannot resolve cart without a user or guest token');
  },

  async getCart(cartId: string) {
    const items = await cartItemsRepository.listForCart(cartId);

    const mapped = items.map(toCartItem);
    const subtotal = mapped.reduce((sum, item) => sum + item.currentPrice * item.quantity, 0);

    return {
      id: cartId,
      items: mapped,
      itemCount: mapped.reduce((sum, item) => sum + item.quantity, 0),
      subtotal: Math.round(subtotal * 100) / 100,
    };
  },

  async addItem(cartId: string, variantId: string, quantity: number) {
    const variant = await productVariantsRepository.findByIdWithProduct(variantId);

    if (!variant) throw AppError.notFound('Product variant not found');
    const product = variant.products;
    if (product?.status !== 'active') throw AppError.badRequest('This product is not currently available');

    const existingItem = await cartItemsRepository.findByCartAndVariant(cartId, variantId);

    const requestedTotalQty = (existingItem?.quantity ?? 0) + quantity;
    if (variant.stock_quantity < requestedTotalQty) {
      throw AppError.unprocessable(
        `Only ${variant.stock_quantity} unit(s) left in stock`,
        'INSUFFICIENT_STOCK',
      );
    }

    const price = variant.price_override ?? product.base_price;

    if (existingItem) {
      await cartItemsRepository.update(existingItem.id, { quantity: requestedTotalQty, price_at_add: price });
    } else {
      await cartItemsRepository.create({ cart_id: cartId, variant_id: variantId, quantity, price_at_add: price });
    }

    return this.getCart(cartId);
  },

  async updateItemQuantity(cartId: string, itemId: string, quantity: number) {
    const item = await cartItemsRepository.findByIdInCart(itemId, cartId);
    if (!item) throw AppError.notFound('Cart item not found');

    const available = item.product_variants?.stock_quantity ?? 0;
    if (quantity > available) {
      throw AppError.unprocessable(`Only ${available} unit(s) left in stock`, 'INSUFFICIENT_STOCK');
    }

    await cartItemsRepository.update(itemId, { quantity });

    return this.getCart(cartId);
  },

  async removeItem(cartId: string, itemId: string) {
    await cartItemsRepository.delete(itemId, cartId);
    return this.getCart(cartId);
  },

  /**
   * Merges a guest cart's items into the user's persistent cart, then discards the guest cart.
   * Fetches the destination cart's items once (instead of one lookup per guest item) to avoid
   * an N+1 read pattern; writes remain per-item since Supabase has no native upsert-with-increment.
   */
  async mergeGuestCartIntoUser(guestToken: string, userId: string) {
    const guestCart = await cartsRepository.findActiveByGuestToken(guestToken);
    if (!guestCart) return;

    const userCartId = await this.getOrCreateActiveCart({ userId });

    const guestItems = await cartItemsRepository.listRawForCart(guestCart.id);
    const existingByVariant = await cartItemsRepository.listRawForCartAsMap(userCartId);

    for (const item of guestItems) {
      const existing = existingByVariant.get(item.variant_id);

      if (existing) {
        await cartItemsRepository.update(existing.id, { quantity: existing.quantity + item.quantity });
      } else {
        await cartItemsRepository.create({
          cart_id: userCartId,
          variant_id: item.variant_id,
          quantity: item.quantity,
          price_at_add: item.price_at_add,
        });
      }
    }

    await cartsRepository.markAbandoned(guestCart.id);
  },
};

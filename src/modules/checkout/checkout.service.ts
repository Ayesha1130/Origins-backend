import { nanoid } from 'nanoid';
import { AppError } from '../../common/errors/AppError';
import { cartService, CartIdentity } from '../cart/cart.service';
import { stripe } from './stripe';
import { env } from '../../config/env';
import { CreateIntentDto } from './checkout.dto';
import { logger } from '../../config/logger';
import { addressesRepository, checkoutRpcRepository, checkoutSessionsRepository, usersRepository } from '../../repositories';
import { FREE_STANDARD_SHIPPING_THRESHOLD, SHIPPING_RATES, TAX_RATE } from '../../common/constants/business.constants';

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

function generateOrderNumber() {
  const date = new Date();
  const stamp = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  return `ORD-${stamp}-${nanoid(8).toUpperCase()}`;
}

export const checkoutService = {
  async createPaymentIntent(identity: CartIdentity, dto: CreateIntentDto) {
    const cartId = await cartService.getOrCreateActiveCart(identity);
    const cart = await cartService.getCart(cartId);

    if (cart.items.length === 0) {
      throw AppError.badRequest('Your cart is empty', 'EMPTY_CART');
    }

    // Re-validate stock server-side (FR-10) — never trust cached client state.
    for (const item of cart.items) {
      if (!item.inStock) {
        throw AppError.unprocessable(
          `"${item.product?.title}" (${item.variant?.size}/${item.variant?.color}) no longer has enough stock`,
          'INSUFFICIENT_STOCK',
        );
      }
    }

    // Resolve shipping address (server-side truth; never trust a client-submitted total)
    let shippingAddressId: string | undefined;
    let addressSnapshot: Record<string, unknown>;
    let contactEmail: string | undefined = dto.guestEmail;

    if (dto.savedAddressId) {
      if (!identity.userId) throw AppError.badRequest('A saved address requires an authenticated account');
      const address = await addressesRepository.findFullByIdForUser(dto.savedAddressId, identity.userId);
      if (!address) throw AppError.notFound('Saved address not found');
      shippingAddressId = address.id;
      addressSnapshot = address as unknown as Record<string, unknown>;

      const user = await usersRepository.findByIdOrThrow(identity.userId);
      contactEmail = contactEmail ?? user.email;
    } else {
      addressSnapshot = dto.guestAddress as Record<string, unknown>;
    }

    if (!contactEmail) {
      throw AppError.badRequest('An email address is required to complete checkout');
    }

    const subtotal = round2(cart.subtotal);
    const shippingCost =
      dto.shippingMethod === 'standard' && subtotal >= FREE_STANDARD_SHIPPING_THRESHOLD
        ? 0
        : SHIPPING_RATES[dto.shippingMethod];
    const tax = round2(subtotal * TAX_RATE);
    const total = round2(subtotal + shippingCost + tax);

    // Create the Stripe Payment Intent with the SERVER-COMPUTED total (in minor units).
    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(total * 100),
      currency: env.CURRENCY,
      receipt_email: contactEmail,
      automatic_payment_methods: { enabled: true },
      metadata: { cart_id: cartId, user_id: identity.userId ?? '' },
    });

    const session = await checkoutSessionsRepository.create({
      cart_id: cartId,
      user_id: identity.userId ?? null,
      stripe_payment_intent_id: paymentIntent.id,
      shipping_address_id: shippingAddressId ?? null,
      shipping_address_snapshot: addressSnapshot,
      shipping_method: dto.shippingMethod,
      contact_email: contactEmail,
      subtotal,
      shipping_cost: shippingCost,
      tax,
      total,
    });

    return {
      clientSecret: paymentIntent.client_secret,
      checkoutSessionId: session.id,
      amounts: { subtotal, shippingCost, tax, total, currency: env.CURRENCY },
    };
  },

  /** Handles the Stripe webhook after signature verification (see checkout.controller.ts). */
  async handlePaymentIntentSucceeded(paymentIntentId: string) {
    const session = await checkoutSessionsRepository.findByPaymentIntentId(paymentIntentId);

    if (!session) {
      logger.warn({ paymentIntentId }, 'Webhook received for unknown checkout session');
      return;
    }

    if (session.status === 'completed') {
      // Already processed — idempotent no-op for retried webhook deliveries.
      return;
    }

    const orderNumber = generateOrderNumber();

    const orderId = await checkoutRpcRepository.completeCheckout({
      p_cart_id: session.cart_id,
      p_user_id: session.user_id,
      p_order_number: orderNumber,
      p_shipping_address_id: session.shipping_address_id,
      p_shipping_address_snapshot: session.shipping_address_snapshot,
      p_shipping_method: session.shipping_method,
      p_shipping_cost: session.shipping_cost,
      p_tax: session.tax,
      p_stripe_payment_intent_id: paymentIntentId,
      p_contact_email: session.contact_email,
      p_loyalty_points_per_unit: env.LOYALTY_POINTS_PER_CURRENCY_UNIT,
    });

    await checkoutSessionsRepository.update(session.id, { status: 'completed', order_id: orderId });

    logger.info({ orderId, paymentIntentId }, 'Order created from checkout session');
  },

  async handlePaymentIntentFailed(paymentIntentId: string) {
    await checkoutSessionsRepository.updateByPaymentIntentId(paymentIntentId, { status: 'failed' });
  },
};

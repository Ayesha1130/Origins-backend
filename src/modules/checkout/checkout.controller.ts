import { Request, Response } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { sendSuccess } from '../../common/utils/response';
import { AppError } from '../../common/errors/AppError';
import { checkoutService } from './checkout.service';
import { stripe } from './stripe';
import { env } from '../../config/env';
import { logger } from '../../config/logger';

export const checkoutController = {
  createIntent: asyncHandler(async (req: Request, res: Response) => {
    const identity = req.user
      ? { userId: req.user.sub }
      : { guestToken: req.cookies?.[env.GUEST_CART_COOKIE_NAME] };

    if (!identity.userId && !identity.guestToken) {
      throw AppError.badRequest('No cart found for this session');
    }

    const result = await checkoutService.createPaymentIntent(identity, req.body);
    sendSuccess(res, result, undefined, 201);
  }),

  // NOTE: this route must receive the RAW request body (see app.ts), since
  // Stripe signature verification requires the exact bytes as sent.
  webhook: asyncHandler(async (req: Request, res: Response) => {
    const signature = req.headers['stripe-signature'];
    if (!signature || typeof signature !== 'string') {
      throw AppError.badRequest('Missing Stripe signature header');
    }

    let event;
    try {
      event = stripe.webhooks.constructEvent(req.body, signature, env.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
      logger.warn({ err }, 'Stripe webhook signature verification failed');
      throw AppError.badRequest('Invalid webhook signature', 'INVALID_SIGNATURE');
    }

    switch (event.type) {
      case 'payment_intent.succeeded': {
        const paymentIntent = event.data.object as { id: string };
        await checkoutService.handlePaymentIntentSucceeded(paymentIntent.id);
        break;
      }
      case 'payment_intent.payment_failed': {
        const paymentIntent = event.data.object as { id: string };
        await checkoutService.handlePaymentIntentFailed(paymentIntent.id);
        break;
      }
      default:
        // Unhandled event types are acknowledged but ignored.
        break;
    }

    // Always 200 quickly so Stripe doesn't retry unnecessarily once we've processed the event.
    res.status(200).json({ received: true });
  }),
};

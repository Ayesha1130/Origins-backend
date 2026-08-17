import { Request, Response } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { sendSuccess } from '../../common/utils/response';
import { cartService } from './cart.service';
import { env } from '../../config/env';

const GUEST_COOKIE_OPTS = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: 'lax' as const,
  path: '/',
  maxAge: 1000 * 60 * 60 * 24 * 30, // 30 days
};

function resolveIdentity(req: Request, res: Response) {
  if (req.user) {
    return { userId: req.user.sub };
  }
  let guestToken = req.cookies?.[env.GUEST_CART_COOKIE_NAME];
  if (!guestToken) {
    guestToken = cartService.generateGuestToken();
    res.cookie(env.GUEST_CART_COOKIE_NAME, guestToken, GUEST_COOKIE_OPTS);
  }
  return { guestToken };
}

export const cartController = {
  getCart: asyncHandler(async (req: Request, res: Response) => {
    const identity = resolveIdentity(req, res);
    const cartId = await cartService.getOrCreateActiveCart(identity);
    const cart = await cartService.getCart(cartId);
    sendSuccess(res, cart);
  }),

  addItem: asyncHandler(async (req: Request, res: Response) => {
    const identity = resolveIdentity(req, res);
    const cartId = await cartService.getOrCreateActiveCart(identity);
    const cart = await cartService.addItem(cartId, req.body.variantId, req.body.quantity);
    sendSuccess(res, cart, undefined, 201);
  }),

  updateItem: asyncHandler(async (req: Request, res: Response) => {
    const identity = resolveIdentity(req, res);
    const cartId = await cartService.getOrCreateActiveCart(identity);
    const cart = await cartService.updateItemQuantity(cartId, req.params.id, req.body.quantity);
    sendSuccess(res, cart);
  }),

  removeItem: asyncHandler(async (req: Request, res: Response) => {
    const identity = resolveIdentity(req, res);
    const cartId = await cartService.getOrCreateActiveCart(identity);
    const cart = await cartService.removeItem(cartId, req.params.id);
    sendSuccess(res, cart);
  }),
};

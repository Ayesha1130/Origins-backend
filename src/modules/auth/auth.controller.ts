import { Request, Response } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { sendSuccess } from '../../common/utils/response';
import { authService } from './auth.service';
import { env } from '../../config/env';
import ms from 'ms';

const REFRESH_COOKIE_OPTS = {
  httpOnly: true,
  secure: env.isProduction,
  sameSite: 'strict' as const,
  path: '/api/auth',
  maxAge: ms(env.JWT_REFRESH_EXPIRES_IN),
};

function setRefreshCookie(res: Response, token: string) {
  res.cookie(env.REFRESH_COOKIE_NAME, token, REFRESH_COOKIE_OPTS);
}

function clearRefreshCookie(res: Response) {
  res.clearCookie(env.REFRESH_COOKIE_NAME, { path: '/api/auth' });
}

export const authController = {
  register: asyncHandler(async (req: Request, res: Response) => {
    const guestToken = req.cookies?.[env.GUEST_CART_COOKIE_NAME];
    const { user, accessToken, refreshToken } = await authService.register(req.body, guestToken);
    setRefreshCookie(res, refreshToken);
    sendSuccess(res, { user, accessToken }, undefined, 201);
  }),

  login: asyncHandler(async (req: Request, res: Response) => {
    const guestToken = req.cookies?.[env.GUEST_CART_COOKIE_NAME];
    const { user, accessToken, refreshToken } = await authService.login(req.body, guestToken);
    setRefreshCookie(res, refreshToken);
    sendSuccess(res, { user, accessToken });
  }),

  refresh: asyncHandler(async (req: Request, res: Response) => {
    const presented = req.cookies?.[env.REFRESH_COOKIE_NAME];
    if (!presented) {
      return sendSuccess(res, null, undefined, 401);
    }
    const { accessToken, refreshToken } = await authService.refresh(presented);
    setRefreshCookie(res, refreshToken);
    sendSuccess(res, { accessToken });
  }),

  logout: asyncHandler(async (req: Request, res: Response) => {
    const presented = req.cookies?.[env.REFRESH_COOKIE_NAME];
    await authService.logout(presented);
    clearRefreshCookie(res);
    sendSuccess(res, { loggedOut: true });
  }),

  requestPasswordReset: asyncHandler(async (req: Request, res: Response) => {
    await authService.requestPasswordReset(req.body.email);
    sendSuccess(res, { message: 'If an account exists for this email, a reset link has been sent.' });
  }),

  resetPassword: asyncHandler(async (req: Request, res: Response) => {
    await authService.resetPassword(req.body.token, req.body.newPassword);
    sendSuccess(res, { message: 'Password has been reset. Please log in with your new password.' });
  }),
};

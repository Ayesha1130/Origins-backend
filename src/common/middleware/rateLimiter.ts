import rateLimit from 'express-rate-limit';
import { env } from '../../config/env';
import { sendError } from '../utils/response';

export const authRateLimiter = rateLimit({
  windowMs: env.AUTH_RATE_LIMIT_WINDOW_MS,
  max: env.AUTH_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => sendError(res, 429, 'Too many attempts, please try again later', 'RATE_LIMITED'),
});

export const checkoutRateLimiter = rateLimit({
  windowMs: env.CHECKOUT_RATE_LIMIT_WINDOW_MS,
  max: env.CHECKOUT_RATE_LIMIT_MAX,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => sendError(res, 429, 'Too many checkout attempts, please slow down', 'RATE_LIMITED'),
});

/** General-purpose looser limiter for public write endpoints (e.g. cart mutations, search). */
export const generalWriteLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, res) => sendError(res, 429, 'Too many requests, please slow down', 'RATE_LIMITED'),
});

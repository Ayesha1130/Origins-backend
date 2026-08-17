import { NextFunction, Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { AccessTokenPayload, verifyAccessToken } from '../utils/jwt';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AccessTokenPayload;
    }
  }
}

function extractToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (header && header.startsWith('Bearer ')) {
    return header.slice('Bearer '.length).trim();
  }
  return null;
}

/** Mandatory auth: rejects with 401 if no valid access token is present. */
export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const token = extractToken(req);
  if (!token) {
    return next(AppError.unauthorized('Authentication required'));
  }
  try {
    req.user = verifyAccessToken(token);
    return next();
  } catch {
    return next(AppError.unauthorized('Invalid or expired access token', 'TOKEN_INVALID'));
  }
}

/**
 * Optional auth: used by endpoints that support both guest and logged-in users
 * (cart, checkout-intent). Attaches req.user if a valid token is present,
 * but never rejects the request.
 */
export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const token = extractToken(req);
  if (token) {
    try {
      req.user = verifyAccessToken(token);
    } catch {
      // Ignore invalid tokens on optional routes — treated as guest.
    }
  }
  next();
}

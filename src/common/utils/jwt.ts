import jwt, { JwtPayload } from 'jsonwebtoken';
import { env } from '../../config/env';

export type UserRole = 'customer' | 'admin' | 'super_admin';

export interface AccessTokenPayload extends JwtPayload {
  sub: string; // user id
  email: string;
  role: UserRole;
}

export function signAccessToken(payload: AccessTokenPayload): string {
  return jwt.sign(payload, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  } as jwt.SignOptions);
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, env.JWT_ACCESS_SECRET) as AccessTokenPayload;
}

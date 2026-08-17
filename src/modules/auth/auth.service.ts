import { randomBytes, createHash } from 'crypto';
import { AppError } from '../../common/errors/AppError';
import { hashPassword, verifyPassword } from '../../common/utils/password';
import { signAccessToken, UserRole } from '../../common/utils/jwt';
import { tokenService } from './token.service';
import { LoginDto, RegisterDto } from './auth.dto';
import { cartService } from '../cart/cart.service';
import { logger } from '../../config/logger';
import { usersRepository, passwordResetTokensRepository } from '../../repositories';
import { UserRow } from '../../models';

export interface PublicUser {
  id: string;
  email: string;
  fullName: string | null;
  role: UserRole;
  loyaltyPoints: number;
  loyaltyTier: string;
}

function toPublicUser(row: UserRow): PublicUser {
  return {
    id: row.id,
    email: row.email,
    fullName: row.full_name,
    role: row.role as unknown as UserRole,
    loyaltyPoints: row.loyalty_points,
    loyaltyTier: row.loyalty_tier,
  };
}

function buildAuthTokens(user: { id: string; email: string; role: UserRole | string }) {
  return signAccessToken({ sub: user.id, email: user.email, role: user.role as UserRole });
}

export const authService = {
  async register(dto: RegisterDto, guestToken?: string) {
    const existing = await usersRepository.existsByEmail(dto.email);
    if (existing) {
      throw AppError.conflict('An account with this email already exists', 'EMAIL_TAKEN');
    }

    const passwordHash = await hashPassword(dto.password);

    const created = await usersRepository.create({
      email: dto.email,
      password_hash: passwordHash,
      full_name: dto.fullName ?? null,
    });

    const accessToken = buildAuthTokens(created);
    const refreshToken = await tokenService.issueRefreshToken(created.id);

    // Merge any guest cart into the new account
    if (guestToken) {
      await cartService.mergeGuestCartIntoUser(guestToken, created.id).catch((err) => {
        logger.warn({ err }, 'Guest cart merge failed during registration');
      });
    }

    return { user: toPublicUser(created), accessToken, refreshToken };
  },

  async login(dto: LoginDto, guestToken?: string) {
    const user = await usersRepository.findByEmail(dto.email);

    if (!user || !user.is_active) {
      throw AppError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const valid = await verifyPassword(dto.password, user.password_hash);
    if (!valid) {
      throw AppError.unauthorized('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const accessToken = buildAuthTokens(user);
    const refreshToken = await tokenService.issueRefreshToken(user.id);

    if (guestToken) {
      await cartService.mergeGuestCartIntoUser(guestToken, user.id).catch((err) => {
        logger.warn({ err }, 'Guest cart merge failed during login');
      });
    }

    return { user: toPublicUser(user), accessToken, refreshToken };
  },

  async refresh(presentedRefreshToken: string) {
    const { userId, newToken } = await tokenService.rotateRefreshToken(presentedRefreshToken);

    const user = await usersRepository.findAuthFieldsById(userId);
    if (!user || !user.is_active) {
      throw AppError.unauthorized('Account no longer active', 'ACCOUNT_INACTIVE');
    }

    const accessToken = buildAuthTokens(user);
    return { accessToken, refreshToken: newToken };
  },

  async logout(presentedRefreshToken?: string) {
    if (presentedRefreshToken) {
      await tokenService.revokeToken(presentedRefreshToken);
    }
  },

  async requestPasswordReset(email: string) {
    const user = await usersRepository.findByEmail(email);
    // Always respond success-shaped regardless of whether the account exists,
    // to avoid leaking which emails are registered.
    if (!user) return;

    const rawToken = randomBytes(32).toString('hex');
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await passwordResetTokensRepository.create({
      user_id: user.id,
      token_hash: tokenHash,
      expires_at: expiresAt.toISOString(),
    });

    // In production this would be dispatched via an email provider (e.g. Postmark/SES).
    // Logged here so the flow is testable end-to-end without an email integration.
    logger.info({ userId: user.id }, 'Password reset requested — token generated (deliver via email provider)');
    return rawToken;
  },

  async resetPassword(rawToken: string, newPassword: string) {
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');

    const record = await passwordResetTokensRepository.findByTokenHash(tokenHash);

    if (!record || record.used || new Date(record.expires_at).getTime() < Date.now()) {
      throw AppError.badRequest('Invalid or expired reset token', 'RESET_TOKEN_INVALID');
    }

    const passwordHash = await hashPassword(newPassword);
    await usersRepository.updatePasswordHash(record.user_id, passwordHash);
    await passwordResetTokensRepository.markUsed(record.id);
    await tokenService.revokeAllForUser(record.user_id);
  },
};

import { createHash, randomBytes } from 'crypto';
import ms from 'ms';
import { env } from '../../config/env';
import { AppError } from '../../common/errors/AppError';
import { refreshTokensRepository } from '../../repositories';

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function generateOpaqueToken(): string {
  return randomBytes(48).toString('hex');
}

export const tokenService = {
  /** Issues a new refresh token for a user and persists its hash. */
  async issueRefreshToken(userId: string): Promise<string> {
    const token = generateOpaqueToken();
    const expiresAt = new Date(Date.now() + ms(env.JWT_REFRESH_EXPIRES_IN));

    await refreshTokensRepository.create({
      user_id: userId,
      token_hash: hashToken(token),
      expires_at: expiresAt.toISOString(),
    });

    return token;
  },

  /**
   * Validates a refresh token, rotates it (revokes old, issues new),
   * and returns the associated user id + the new refresh token.
   */
  async rotateRefreshToken(presentedToken: string): Promise<{ userId: string; newToken: string }> {
    const tokenHash = hashToken(presentedToken);

    const existing = await refreshTokensRepository.findByTokenHash(tokenHash);

    if (!existing) {
      throw AppError.unauthorized('Invalid refresh token', 'REFRESH_TOKEN_INVALID');
    }
    if (existing.revoked) {
      // Reuse of a revoked token is a strong signal of theft: revoke the whole chain.
      await refreshTokensRepository.revokeAllForUser(existing.user_id);
      throw AppError.unauthorized('Refresh token has been revoked', 'REFRESH_TOKEN_REVOKED');
    }
    if (new Date(existing.expires_at).getTime() < Date.now()) {
      throw AppError.unauthorized('Refresh token expired', 'REFRESH_TOKEN_EXPIRED');
    }

    const newToken = generateOpaqueToken();
    const newExpiresAt = new Date(Date.now() + ms(env.JWT_REFRESH_EXPIRES_IN));

    const inserted = await refreshTokensRepository.createReturningId({
      user_id: existing.user_id,
      token_hash: hashToken(newToken),
      expires_at: newExpiresAt.toISOString(),
    });

    await refreshTokensRepository.revokeById(existing.id, inserted.id);

    return { userId: existing.user_id, newToken };
  },

  /** Revokes a single refresh token (logout). */
  async revokeToken(presentedToken: string): Promise<void> {
    await refreshTokensRepository.revokeByTokenHash(hashToken(presentedToken));
  },

  /** Revokes all refresh tokens for a user (e.g. logout-all, password reset). */
  async revokeAllForUser(userId: string): Promise<void> {
    await refreshTokensRepository.revokeAllForUser(userId);
  },
};

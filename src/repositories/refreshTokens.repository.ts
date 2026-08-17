import { supabase } from '../supabase/client';
import { RefreshTokenInsert, RefreshTokenRow } from '../models';
import { assertNoError, unwrapNullable, unwrapRequired } from './base.repository';

const TABLE = 'refresh_tokens';

export const refreshTokensRepository = {
  async create(insert: RefreshTokenInsert): Promise<void> {
    const result = await supabase.from(TABLE).insert(insert);
    assertNoError(result as any, 'Failed to issue refresh token');
  },

  async createReturningId(insert: RefreshTokenInsert): Promise<Pick<RefreshTokenRow, 'id'>> {
    const result = await supabase.from(TABLE).insert(insert).select('id').single();
    return unwrapRequired(result as any, 'Failed to rotate refresh token');
  },

  async findByTokenHash(
    tokenHash: string,
  ): Promise<Pick<RefreshTokenRow, 'id' | 'user_id' | 'revoked' | 'expires_at'> | null> {
    const result = await supabase
      .from(TABLE)
      .select('id, user_id, revoked, expires_at')
      .eq('token_hash', tokenHash)
      .maybeSingle();
    return unwrapNullable(result as any, 'Failed to look up refresh token');
  },

  async revokeById(id: string, replacedBy?: string): Promise<void> {
    const patch: Record<string, unknown> = { revoked: true };
    if (replacedBy) patch.replaced_by = replacedBy;
    const result = await supabase.from(TABLE).update(patch).eq('id', id);
    assertNoError(result as any, 'Failed to revoke refresh token');
  },

  async revokeByTokenHash(tokenHash: string): Promise<void> {
    const result = await supabase.from(TABLE).update({ revoked: true }).eq('token_hash', tokenHash);
    assertNoError(result as any, 'Failed to revoke refresh token');
  },

  async revokeAllForUser(userId: string): Promise<void> {
    const result = await supabase.from(TABLE).update({ revoked: true }).eq('user_id', userId);
    assertNoError(result as any, 'Failed to revoke refresh tokens');
  },
};

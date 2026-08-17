import { supabase } from '../supabase/client';
import { PasswordResetTokenInsert, PasswordResetTokenRow } from '../models';
import { assertNoError, unwrapNullable } from './base.repository';

const TABLE = 'password_reset_tokens';

export const passwordResetTokensRepository = {
  async create(insert: PasswordResetTokenInsert): Promise<void> {
    const result = await supabase.from(TABLE).insert(insert);
    assertNoError(result as any, 'Failed to create password reset token');
  },

  async findByTokenHash(
    tokenHash: string,
  ): Promise<Pick<PasswordResetTokenRow, 'id' | 'user_id' | 'used' | 'expires_at'> | null> {
    const result = await supabase
      .from(TABLE)
      .select('id, user_id, used, expires_at')
      .eq('token_hash', tokenHash)
      .maybeSingle();
    return unwrapNullable(result as any, 'Failed to look up password reset token');
  },

  async markUsed(id: string): Promise<void> {
    const result = await supabase.from(TABLE).update({ used: true }).eq('id', id);
    assertNoError(result as any, 'Failed to mark password reset token as used');
  },
};

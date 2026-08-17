import { supabase } from '../supabase/client';
import { AddressInsert, AddressRow, AddressUpdate } from '../models';
import { assertNoError, unwrapNullable, unwrapRequired, unwrapList } from './base.repository';

const TABLE = 'addresses';

export const addressesRepository = {
  async listForUser(userId: string): Promise<AddressRow[]> {
    const result = await supabase
      .from(TABLE)
      .select('*')
      .eq('user_id', userId)
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: false });
    return unwrapList(result as any, 'Failed to load addresses');
  },

  async findByIdForUser(id: string, userId: string): Promise<Pick<AddressRow, 'id'> | null> {
    const result = await supabase.from(TABLE).select('id').eq('id', id).eq('user_id', userId).maybeSingle();
    return unwrapNullable(result as any, 'Failed to look up address');
  },

  async findFullByIdForUser(id: string, userId: string): Promise<AddressRow | null> {
    const result = await supabase.from(TABLE).select('*').eq('id', id).eq('user_id', userId).maybeSingle();
    return unwrapNullable(result as any, 'Failed to look up address');
  },

  async clearDefaultForUser(userId: string): Promise<void> {
    const result = await supabase.from(TABLE).update({ is_default: false }).eq('user_id', userId);
    assertNoError(result as any, 'Failed to clear default address');
  },

  async create(insert: AddressInsert): Promise<AddressRow> {
    const result = await supabase.from(TABLE).insert(insert).select('*').single();
    return unwrapRequired(result as any, 'Failed to create address');
  },

  async update(id: string, patch: AddressUpdate): Promise<AddressRow> {
    const result = await supabase.from(TABLE).update(patch).eq('id', id).select('*').single();
    return unwrapRequired(result as any, 'Failed to update address');
  },

  async delete(id: string): Promise<void> {
    const result = await supabase.from(TABLE).delete().eq('id', id);
    assertNoError(result as any, 'Failed to delete address');
  },
};

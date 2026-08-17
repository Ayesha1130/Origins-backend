import { supabase } from '../supabase/client';
import { UserInsert, UserRow, UserUpdate } from '../models';
import { unwrapNullable, unwrapRequired, unwrapListWithCount } from './base.repository';

const TABLE = 'users';

export interface AdminCustomerListFilters {
  q?: string;
  page: number;
  perPage: number;
}

export const usersRepository = {
  async findById(id: string): Promise<UserRow | null> {
    const result = await supabase.from(TABLE).select('*').eq('id', id).maybeSingle();
    return unwrapNullable(result as any, 'Failed to load user');
  },

  async findByIdOrThrow(id: string): Promise<UserRow> {
    const result = await supabase.from(TABLE).select('*').eq('id', id).single();
    return unwrapRequired(result as any, 'Failed to load user');
  },

  async findAuthFieldsById(id: string): Promise<Pick<UserRow, 'id' | 'email' | 'role' | 'is_active'> | null> {
    const result = await supabase.from(TABLE).select('id, email, role, is_active').eq('id', id).single();
    return unwrapNullable(result as any, 'Failed to load user');
  },

  async findByEmail(email: string): Promise<UserRow | null> {
    const result = await supabase.from(TABLE).select('*').eq('email', email).maybeSingle();
    return unwrapNullable(result as any, 'Failed to look up user by email');
  },

  async existsByEmail(email: string): Promise<boolean> {
    const result = await supabase.from(TABLE).select('id').eq('email', email).maybeSingle();
    return unwrapNullable(result as any, 'Failed to check email availability') !== null;
  },

  async create(insert: UserInsert): Promise<UserRow> {
    const result = await supabase.from(TABLE).insert(insert).select('*').single();
    return unwrapRequired(result as any, 'Failed to create user');
  },

  async update(id: string, patch: UserUpdate): Promise<UserRow> {
    const result = await supabase.from(TABLE).update(patch).eq('id', id).select('*').single();
    return unwrapRequired(result as any, 'Failed to update user');
  },

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    const result = await supabase.from(TABLE).update({ password_hash: passwordHash }).eq('id', id);
    unwrapNullable(result as any, 'Failed to update password');
  },

  async updateLoyaltyTier(id: string, tier: string): Promise<void> {
    const result = await supabase.from(TABLE).update({ loyalty_tier: tier }).eq('id', id);
    unwrapNullable(result as any, 'Failed to update loyalty tier');
  },

  async setActive(customerId: string, isActive: boolean): Promise<Pick<UserRow, 'id'> | null> {
    const result = await supabase
      .from(TABLE)
      .update({ is_active: isActive })
      .eq('id', customerId)
      .eq('role', 'customer')
      .select('id')
      .maybeSingle();
    return unwrapNullable(result as any, 'Failed to update customer status');
  },

  async listCustomers(filters: AdminCustomerListFilters) {
    let query = supabase
      .from(TABLE)
      .select('id, email, full_name, role, loyalty_points, loyalty_tier, is_active, created_at', {
        count: 'exact',
      })
      .eq('role', 'customer');

    if (filters.q) {
      query = query.or(`email.ilike.%${filters.q}%,full_name.ilike.%${filters.q}%`);
    }

    const result = await query
      .order('created_at', { ascending: false })
      .range((filters.page - 1) * filters.perPage, filters.page * filters.perPage - 1);

    return unwrapListWithCount<Pick<UserRow, 'id' | 'email' | 'full_name' | 'role' | 'loyalty_points' | 'loyalty_tier' | 'is_active' | 'created_at'>>(
      result as any,
      'Failed to load customers',
    );
  },

  async findIdByEmailIlike(emailFragment: string): Promise<Pick<UserRow, 'id'> | null> {
    const result = await supabase.from(TABLE).select('id').ilike('email', `%${emailFragment}%`).limit(1).maybeSingle();
    return unwrapNullable(result as any, 'Failed to look up user by email');
  },
};

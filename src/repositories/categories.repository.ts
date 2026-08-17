import { supabase } from '../supabase/client';
import { CategoryInsert, CategoryRow, CategoryUpdate } from '../models';
import { assertNoError, unwrapList, unwrapNullable, unwrapRequired } from './base.repository';

const TABLE = 'categories';

export const categoriesRepository = {
  async listAll(): Promise<CategoryRow[]> {
    const result = await supabase.from(TABLE).select('*').order('title', { ascending: true });
    return unwrapList(result as any, 'Failed to load categories');
  },

  async findIdsBySlugIn(slugs: string[]): Promise<Pick<CategoryRow, 'id'>[]> {
    const result = await supabase.from(TABLE).select('id').in('slug', slugs);
    return unwrapList(result as any, 'Failed to load categories');
  },

  async create(insert: CategoryInsert): Promise<CategoryRow> {
    const result = await supabase.from(TABLE).insert(insert).select('*').single();
    return unwrapRequired(result as any, 'Failed to create category');
  },

  async update(id: string, patch: CategoryUpdate): Promise<CategoryRow | null> {
    const result = await supabase.from(TABLE).update(patch).eq('id', id).select('*').maybeSingle();
    return unwrapNullable(result as any, 'Failed to update category');
  },

  async delete(id: string): Promise<void> {
    const result = await supabase.from(TABLE).delete().eq('id', id);
    assertNoError(result as any, 'Failed to delete category');
  },
};

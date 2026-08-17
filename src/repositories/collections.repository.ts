import { supabase } from '../supabase/client';
import { CollectionInsert, CollectionRow, CollectionUpdate, CollectionWithSectionsRow } from '../models';
import { assertNoError, unwrapNullable, unwrapRequired, unwrapList } from './base.repository';

const TABLE = 'collections';
const SELECT_WITH_SECTIONS = '*, collection_sections(*)';

export const collectionsRepository = {
  async listActive(): Promise<CollectionWithSectionsRow[]> {
    const result = await supabase
      .from(TABLE)
      .select(SELECT_WITH_SECTIONS)
      .eq('is_active', true)
      .order('sort_order', { ascending: true });
    return unwrapList(result as any, 'Failed to load collections');
  },

  async findActiveBySlug(slug: string): Promise<CollectionWithSectionsRow | null> {
    const result = await supabase
      .from(TABLE)
      .select(SELECT_WITH_SECTIONS)
      .eq('slug', slug)
      .eq('is_active', true)
      .maybeSingle();
    return unwrapNullable(result as any, 'Failed to load collection');
  },

  async findBySlug(slug: string): Promise<Pick<CollectionRow, 'id'> | null> {
    const result = await supabase.from(TABLE).select('id').eq('slug', slug).maybeSingle();
    return unwrapNullable(result as any, 'Failed to load collection');
  },

  async create(insert: CollectionInsert): Promise<CollectionWithSectionsRow> {
    const result = await supabase.from(TABLE).insert(insert).select(SELECT_WITH_SECTIONS).single();
    return unwrapRequired(result as any, 'Failed to create collection');
  },

  async update(id: string, patch: CollectionUpdate): Promise<CollectionWithSectionsRow | null> {
    const result = await supabase.from(TABLE).update(patch).eq('id', id).select(SELECT_WITH_SECTIONS).maybeSingle();
    return unwrapNullable(result as any, 'Failed to update collection');
  },

  async delete(id: string): Promise<void> {
    const result = await supabase.from(TABLE).delete().eq('id', id);
    assertNoError(result as any, 'Failed to delete collection');
  },
};

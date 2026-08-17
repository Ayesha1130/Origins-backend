import { supabase } from '../supabase/client';
import { ProductCollectionRow } from '../models';
import { assertNoError, unwrapList } from './base.repository';

const TABLE = 'product_collections';

export const productCollectionsRepository = {
  async listProductIdsForCollection(collectionId: string): Promise<Pick<ProductCollectionRow, 'product_id'>[]> {
    const result = await supabase.from(TABLE).select('product_id').eq('collection_id', collectionId);
    return unwrapList(result as any, 'Failed to load collection products');
  },

  async linkMany(productId: string, collectionIds: string[]): Promise<void> {
    if (!collectionIds.length) return;
    const result = await supabase
      .from(TABLE)
      .insert(collectionIds.map((collectionId) => ({ product_id: productId, collection_id: collectionId })));
    assertNoError(result as any, 'Failed to link product to collections');
  },

  async unlinkAllForProduct(productId: string): Promise<void> {
    const result = await supabase.from(TABLE).delete().eq('product_id', productId);
    assertNoError(result as any, 'Failed to unlink product collections');
  },
};

import { supabase } from '../supabase/client';
import { ProductRow, ProductVariantInsert, ProductVariantRow, ProductVariantUpdate } from '../models';
import { assertNoError, unwrapNullable, unwrapRequired } from './base.repository';

const TABLE = 'product_variants';

export interface VariantWithProductRef extends ProductVariantRow {
  products: Pick<ProductRow, 'base_price' | 'status'> | null;
}

export const productVariantsRepository = {
  async findByIdWithProduct(id: string): Promise<VariantWithProductRef | null> {
    const result = await supabase
      .from(TABLE)
      .select('id, stock_quantity, price_override, product_id, products(base_price, status)')
      .eq('id', id)
      .maybeSingle();
    return unwrapNullable(result as any, 'Failed to look up product variant');
  },

  async existsBySku(sku: string): Promise<Pick<ProductVariantRow, 'id'> | null> {
    const result = await supabase.from(TABLE).select('id').eq('sku', sku).maybeSingle();
    return unwrapNullable(result as any, 'Failed to check SKU availability');
  },

  async create(insert: ProductVariantInsert): Promise<ProductVariantRow> {
    const result = await supabase.from(TABLE).insert(insert).select('*').single();
    return unwrapRequired(result as any, 'Failed to create variant');
  },

  async update(id: string, patch: ProductVariantUpdate): Promise<ProductVariantRow | null> {
    const result = await supabase.from(TABLE).update(patch).eq('id', id).select('*').maybeSingle();
    return unwrapNullable(result as any, 'Failed to update variant');
  },

  async delete(id: string): Promise<void> {
    const result = await supabase.from(TABLE).delete().eq('id', id);
    assertNoError(result as any, 'Failed to delete variant');
  },
};

import { supabase } from '../supabase/client';
import {
  ProductInsert,
  ProductRow,
  ProductUpdate,
  ProductWithRelationsRow,
} from '../models';
import { unwrapNullable, unwrapRequired, unwrapListWithCount } from './base.repository';

const TABLE = 'products';
export const PRODUCT_SELECT = '*, categories(id, slug, title), product_variants(*)';

export interface ProductListDbFilters {
  productIdIn?: string[];
  brandIn?: string[];
  categoryIdIn?: string[];
  minPrice?: number;
  maxPrice?: number;
  sort: 'featured' | 'price_asc' | 'price_desc' | 'az' | 'za';
}

export const productsRepository = {
  async findBySlugActive(slug: string): Promise<ProductWithRelationsRow | null> {
    const result = await supabase
      .from(TABLE)
      .select(PRODUCT_SELECT)
      .eq('slug', slug)
      .eq('status', 'active')
      .maybeSingle();
    return unwrapNullable(result as any, 'Failed to load product');
  },

  async findBySlug(slug: string): Promise<Pick<ProductRow, 'id' | 'category_id'> | null> {
    const result = await supabase.from(TABLE).select('id, category_id').eq('slug', slug).maybeSingle();
    return unwrapNullable(result as any, 'Failed to load product');
  },

  async findBySlugExists(slug: string): Promise<Pick<ProductRow, 'id'> | null> {
    const result = await supabase.from(TABLE).select('id').eq('slug', slug).maybeSingle();
    return unwrapNullable(result as any, 'Failed to check product slug');
  },

  async findByIdExists(id: string): Promise<Pick<ProductRow, 'id'> | null> {
    const result = await supabase.from(TABLE).select('id').eq('id', id).maybeSingle();
    return unwrapNullable(result as any, 'Failed to look up product');
  },

  async listRelated(categoryId: string | null, excludeId: string, limit: number): Promise<ProductWithRelationsRow[]> {
    let query = supabase
      .from(TABLE)
      .select(PRODUCT_SELECT)
      .eq('status', 'active')
      .neq('id', excludeId)
      .limit(limit);
    if (categoryId) query = query.eq('category_id', categoryId);
    const result = await query;
    return (result as any).data ?? [];
  },

  /**
   * Fetches all active products matching the scalar (DB-level) filters.
   * Variant-level facets (color/size/fit/hideSoldOut) are applied in-memory
   * by the calling service, since they require inspecting nested variants.
   */
  async listActiveFiltered(filters: ProductListDbFilters): Promise<{ items: ProductWithRelationsRow[]; count: number }> {
    let query = supabase.from(TABLE).select(PRODUCT_SELECT, { count: 'exact' }).eq('status', 'active');

    if (filters.productIdIn) query = query.in('id', filters.productIdIn);
    if (filters.brandIn?.length) query = query.in('brand', filters.brandIn);
    if (filters.categoryIdIn) query = query.in('category_id', filters.categoryIdIn);
    if (filters.minPrice !== undefined) query = query.gte('base_price', filters.minPrice);
    if (filters.maxPrice !== undefined) query = query.lte('base_price', filters.maxPrice);

    switch (filters.sort) {
      case 'price_asc':
        query = query.order('base_price', { ascending: true });
        break;
      case 'price_desc':
        query = query.order('base_price', { ascending: false });
        break;
      case 'az':
        query = query.order('title', { ascending: true });
        break;
      case 'za':
        query = query.order('title', { ascending: false });
        break;
      default:
        query = query.order('featured_rank', { ascending: true, nullsFirst: false }).order('created_at', { ascending: false });
    }

    const result = await query;
    return unwrapListWithCount(result as any, 'Failed to load products');
  },

  async searchByTsQuery(
    tsQuery: string,
    from: number,
    to: number,
  ): Promise<{ items: ProductWithRelationsRow[]; count: number; error: boolean }> {
    const result: any = await supabase
      .from(TABLE)
      .select(PRODUCT_SELECT, { count: 'exact' })
      .eq('status', 'active')
      .textSearch('search_vector', tsQuery, { type: 'plain', config: 'english' })
      .range(from, to);
    if (result.error) return { items: [], count: 0, error: true };
    return { items: result.data ?? [], count: result.count ?? 0, error: false };
  },

  async searchByIlikeFallback(
    q: string,
    from: number,
    to: number,
  ): Promise<{ items: ProductWithRelationsRow[]; count: number }> {
    const result = await supabase
      .from(TABLE)
      .select(PRODUCT_SELECT, { count: 'exact' })
      .eq('status', 'active')
      .or(`title.ilike.%${q}%,description.ilike.%${q}%,brand.ilike.%${q}%`)
      .range(from, to);
    return unwrapListWithCount(result as any, 'Search failed');
  },

  async create(insert: ProductInsert): Promise<ProductWithRelationsRow> {
    const result = await supabase.from(TABLE).insert(insert).select(PRODUCT_SELECT).single();
    return unwrapRequired(result as any, 'Failed to create product');
  },

  async update(id: string, patch: ProductUpdate): Promise<ProductWithRelationsRow | null> {
    const result = await supabase.from(TABLE).update(patch).eq('id', id).select(PRODUCT_SELECT).maybeSingle();
    return unwrapNullable(result as any, 'Failed to update product');
  },

  async archive(id: string): Promise<Pick<ProductRow, 'id'> | null> {
    const result = await supabase.from(TABLE).update({ status: 'archived' }).eq('id', id).select('id').maybeSingle();
    return unwrapNullable(result as any, 'Failed to archive product');
  },

  async adminList(page: number, perPage: number, q?: string): Promise<{ items: ProductWithRelationsRow[]; count: number }> {
    let query = supabase.from(TABLE).select(PRODUCT_SELECT, { count: 'exact' });
    if (q) query = query.ilike('title', `%${q}%`);
    const result = await query.order('created_at', { ascending: false }).range((page - 1) * perPage, page * perPage - 1);
    return unwrapListWithCount(result as any, 'Failed to load products');
  },
};

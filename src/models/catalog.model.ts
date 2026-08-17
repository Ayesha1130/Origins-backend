import { IsoDateTime, ProductStatus, Uuid } from './enums';

/** Mirrors the `collections` table. */
export interface CollectionRow {
  id: Uuid;
  slug: string;
  title: string;
  description: string | null;
  hero_image_url: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
}

/** Mirrors the `collection_sections` table. */
export interface CollectionSectionRow {
  id: Uuid;
  collection_id: Uuid;
  title: string;
  description: string | null;
  sort_order: number;
}

/** Mirrors the `categories` table (self-referencing for sub-categories). */
export interface CategoryRow {
  id: Uuid;
  slug: string;
  title: string;
  parent_id: Uuid | null;
  created_at: IsoDateTime;
}

/** Mirrors the `products` table. */
export interface ProductRow {
  id: Uuid;
  title: string;
  slug: string;
  description: string | null;
  brand: string | null;
  fit: string | null;
  base_price: number;
  category_id: Uuid | null;
  status: ProductStatus;
  featured_rank: number | null;
  tags: string[];
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
}

/** Mirrors the `product_variants` table. */
export interface ProductVariantRow {
  id: Uuid;
  product_id: Uuid;
  sku: string;
  size: string | null;
  color: string | null;
  fit: string | null;
  price_override: number | null;
  stock_quantity: number;
  image_urls: string[];
  created_at: IsoDateTime;
  updated_at: IsoDateTime;
}

/** Mirrors the `product_collections` join table. */
export interface ProductCollectionRow {
  product_id: Uuid;
  collection_id: Uuid;
  section_id: Uuid | null;
}

// ---------------------------------------------------------------------------
// Joined shapes returned by common repository selects
// ---------------------------------------------------------------------------

export interface CategoryRefRow {
  id: Uuid;
  slug: string;
  title: string;
}

export interface ProductWithRelationsRow extends ProductRow {
  categories: CategoryRefRow | null;
  product_variants: ProductVariantRow[];
}

export interface CollectionWithSectionsRow extends CollectionRow {
  collection_sections: CollectionSectionRow[];
}

// ---------------------------------------------------------------------------
// Insert / update field sets
// ---------------------------------------------------------------------------

export type ProductInsert = Pick<ProductRow, 'title' | 'slug' | 'base_price' | 'status'> &
  Partial<Pick<ProductRow, 'description' | 'brand' | 'fit' | 'category_id' | 'tags' | 'featured_rank'>>;
export type ProductUpdate = Partial<Omit<ProductRow, 'id' | 'created_at' | 'updated_at'>>;

export type ProductVariantInsert = Pick<ProductVariantRow, 'product_id' | 'sku'> &
  Partial<Pick<ProductVariantRow, 'size' | 'color' | 'fit' | 'price_override' | 'stock_quantity' | 'image_urls'>>;
export type ProductVariantUpdate = Partial<Omit<ProductVariantRow, 'id' | 'product_id' | 'created_at' | 'updated_at'>>;

export type CollectionInsert = Pick<CollectionRow, 'slug' | 'title' | 'is_active' | 'sort_order'> &
  Partial<Pick<CollectionRow, 'description' | 'hero_image_url'>>;
export type CollectionUpdate = Partial<Omit<CollectionRow, 'id' | 'created_at' | 'updated_at'>>;

export type CategoryInsert = Pick<CategoryRow, 'slug' | 'title'> & Partial<Pick<CategoryRow, 'parent_id'>>;
export type CategoryUpdate = Partial<Omit<CategoryRow, 'id' | 'created_at'>>;

export type ProductCollectionInsert = ProductCollectionRow;

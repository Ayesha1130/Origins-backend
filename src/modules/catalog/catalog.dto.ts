import { z } from 'zod';

export const sortEnum = z.enum(['featured', 'price_asc', 'price_desc', 'az', 'za']).default('featured');

const csv = () =>
  z
    .string()
    .optional()
    .transform((v) => (v ? v.split(',').map((s) => s.trim()).filter(Boolean) : undefined));

export const productListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(96).default(24),
  sort: sortEnum,
  category: csv(), // category slugs
  brand: csv(),
  color: csv(),
  size: csv(),
  fit: csv(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  hideSoldOut: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
});
export type ProductListQuery = z.infer<typeof productListQuerySchema>;

export const searchQuerySchema = z.object({
  q: z.string().min(1).max(200),
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(96).default(24),
});
export type SearchQuery = z.infer<typeof searchQuerySchema>;

export const slugParamSchema = z.object({ slug: z.string().min(1) });

// ---- Admin catalog DTOs ----
export const createProductSchema = z.object({
  title: z.string().min(1),
  slug: z.string().min(1).regex(/^[a-z0-9-]+$/, 'slug must be lowercase kebab-case'),
  description: z.string().optional(),
  brand: z.string().optional(),
  fit: z.string().optional(),
  basePrice: z.coerce.number().min(0),
  categoryId: z.string().uuid().optional(),
  status: z.enum(['draft', 'active', 'archived']).default('draft'),
  tags: z.array(z.string()).optional(),
  featuredRank: z.number().int().optional(),
  collectionIds: z.array(z.string().uuid()).optional(),
});
export type CreateProductDto = z.infer<typeof createProductSchema>;

export const updateProductSchema = createProductSchema.partial();
export type UpdateProductDto = z.infer<typeof updateProductSchema>;

export const createVariantSchema = z.object({
  sku: z.string().min(1),
  size: z.string().optional(),
  color: z.string().optional(),
  fit: z.string().optional(),
  priceOverride: z.coerce.number().min(0).optional(),
  stockQuantity: z.coerce.number().int().min(0).default(0),
  imageUrls: z.array(z.string().url()).optional(),
});
export type CreateVariantDto = z.infer<typeof createVariantSchema>;

export const updateVariantSchema = createVariantSchema.partial();
export type UpdateVariantDto = z.infer<typeof updateVariantSchema>;

export const createCollectionSchema = z.object({
  slug: z.string().min(1).regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  description: z.string().optional(),
  heroImageUrl: z.string().url().optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
});
export type CreateCollectionDto = z.infer<typeof createCollectionSchema>;
export const updateCollectionSchema = createCollectionSchema.partial();
export type UpdateCollectionDto = z.infer<typeof updateCollectionSchema>;

export const createCategorySchema = z.object({
  slug: z.string().min(1).regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  parentId: z.string().uuid().optional(),
});
export type CreateCategoryDto = z.infer<typeof createCategorySchema>;
export const updateCategorySchema = createCategorySchema.partial();
export type UpdateCategoryDto = z.infer<typeof updateCategorySchema>;

export const idParamSchema = z.object({ id: z.string().uuid() });

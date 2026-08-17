import { AppError } from '../../common/errors/AppError';
import {
  CreateCategoryDto,
  CreateCollectionDto,
  CreateProductDto,
  CreateVariantDto,
  ProductListQuery,
  SearchQuery,
  UpdateProductDto,
  UpdateVariantDto,
} from './catalog.dto';
import {
  categoriesRepository,
  collectionsRepository,
  productCollectionsRepository,
  productVariantsRepository,
  productsRepository,
} from '../../repositories';
import { CollectionWithSectionsRow, ProductVariantRow, ProductWithRelationsRow } from '../../models';
import { DEFAULT_RELATED_PRODUCTS_LIMIT } from '../../common/constants/business.constants';

// ---------------------------------------------------------------------------
// Mappers
// ---------------------------------------------------------------------------
function toVariant(row: ProductVariantRow) {
  return {
    id: row.id,
    sku: row.sku,
    size: row.size,
    color: row.color,
    fit: row.fit,
    price: row.price_override ?? undefined,
    priceOverride: row.price_override,
    stockQuantity: row.stock_quantity,
    inStock: row.stock_quantity > 0,
    imageUrls: row.image_urls ?? [],
  };
}

function effectivePrice(product: { base_price: number }, variant?: { price_override: number | null }) {
  return variant?.price_override ?? product.base_price;
}

function toProductSummary(row: ProductWithRelationsRow) {
  const variants = (row.product_variants ?? []).map(toVariant);
  const totalStock = variants.reduce((sum, v) => sum + v.stockQuantity, 0);
  const colors = [...new Set(variants.map((v) => v.color).filter(Boolean))];
  const prices = variants.length ? variants.map((v) => v.price ?? row.base_price) : [row.base_price];

  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    brand: row.brand,
    basePrice: row.base_price,
    priceFrom: Math.min(...prices),
    priceTo: Math.max(...prices),
    status: row.status,
    category: row.categories ? { id: row.categories.id, slug: row.categories.slug, title: row.categories.title } : null,
    colors,
    colorCount: colors.length,
    inStock: totalStock > 0,
    primaryImage: variants[0]?.imageUrls?.[0] ?? null,
    variantsPreview: variants.slice(0, 6),
  };
}

function toProductDetail(row: ProductWithRelationsRow) {
  return {
    id: row.id,
    title: row.title,
    slug: row.slug,
    description: row.description,
    brand: row.brand,
    fit: row.fit,
    basePrice: row.base_price,
    status: row.status,
    tags: row.tags ?? [],
    category: row.categories ? { id: row.categories.id, slug: row.categories.slug, title: row.categories.title } : null,
    variants: (row.product_variants ?? []).map(toVariant),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function toCollection(row: CollectionWithSectionsRow) {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    description: row.description,
    heroImageUrl: row.hero_image_url,
    isActive: row.is_active,
    sections: (row.collection_sections ?? [])
      .slice()
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((s) => ({ id: s.id, title: s.title, description: s.description })),
  };
}

function toCategory(row: { id: string; slug: string; title: string; parent_id: string | null }) {
  return { id: row.id, slug: row.slug, title: row.title, parentId: row.parent_id };
}

export const catalogService = {
  // -------------------- Public: Collections --------------------
  async listCollections() {
    const collections = await collectionsRepository.listActive();
    return collections.map(toCollection);
  },

  async getCollectionBySlug(slug: string) {
    const collection = await collectionsRepository.findActiveBySlug(slug);
    if (!collection) throw AppError.notFound('Collection not found');
    return toCollection(collection);
  },

  // -------------------- Public: Categories --------------------
  async listCategories() {
    const categories = await categoriesRepository.listAll();
    return categories.map(toCategory);
  },

  // -------------------- Public: Product listing with filters/sort/pagination --------------------
  async listProducts(query: ProductListQuery, opts: { collectionSlug?: string } = {}) {
    let productIdFilter: string[] | undefined;

    if (opts.collectionSlug) {
      const collection = await collectionsRepository.findBySlug(opts.collectionSlug);
      if (!collection) throw AppError.notFound('Collection not found');

      const links = await productCollectionsRepository.listProductIdsForCollection(collection.id);
      productIdFilter = links.map((l) => l.product_id);
      if (productIdFilter.length === 0) {
        return { items: [], total: 0, page: query.page, perPage: query.perPage, totalPages: 0, facets: emptyFacets() };
      }
    }

    let categoryIdFilter: string[] | undefined;
    if (query.category?.length) {
      const cats = await categoriesRepository.findIdsBySlugIn(query.category);
      const catIds = cats.map((c) => c.id);
      categoryIdFilter = catIds.length ? catIds : ['00000000-0000-0000-0000-000000000000'];
    }

    const { items: rawItems, count } = await productsRepository.listActiveFiltered({
      productIdIn: productIdFilter,
      brandIn: query.brand?.length ? query.brand : undefined,
      categoryIdIn: categoryIdFilter,
      minPrice: query.minPrice,
      maxPrice: query.maxPrice,
      sort: query.sort,
    });

    let items = rawItems;

    // Build facets from the full (pre-facet-filter) result set for this collection/category scope
    const facets = buildFacets(items);

    if (query.color?.length || query.size?.length || query.fit?.length || query.hideSoldOut) {
      items = items.filter((p) => {
        const variants = p.product_variants ?? [];
        const matchingVariants = variants.filter((v) => {
          if (query.color?.length && !query.color.includes(v.color ?? '')) return false;
          if (query.size?.length && !query.size.includes(v.size ?? '')) return false;
          if (query.fit?.length && !query.fit.includes(v.fit ?? '')) return false;
          return true;
        });
        if ((query.color?.length || query.size?.length || query.fit?.length) && matchingVariants.length === 0) {
          return false;
        }
        if (query.hideSoldOut) {
          const relevant = query.color?.length || query.size?.length || query.fit?.length ? matchingVariants : variants;
          const totalStock = relevant.reduce((s, v) => s + v.stock_quantity, 0);
          if (totalStock <= 0) return false;
        }
        return true;
      });
    }

    const total = items.length === count ? count : items.length;
    const page = query.page;
    const perPage = query.perPage;
    const paged = items.slice((page - 1) * perPage, page * perPage);

    return {
      items: paged.map(toProductSummary),
      total,
      page,
      perPage,
      totalPages: Math.max(1, Math.ceil(total / perPage)),
      facets,
    };
  },

  // -------------------- Public: Product detail --------------------
  async getProductBySlug(slug: string) {
    const product = await productsRepository.findBySlugActive(slug);
    if (!product) throw AppError.notFound('Product not found');
    return toProductDetail(product);
  },

  async getRelatedProducts(slug: string, limit = DEFAULT_RELATED_PRODUCTS_LIMIT) {
    const product = await productsRepository.findBySlug(slug);
    if (!product) return [];

    const related = await productsRepository.listRelated(product.category_id, product.id, limit);
    return related.map(toProductSummary);
  },

  // -------------------- Public: Search --------------------
  async search(query: SearchQuery) {
    const tsQuery = query.q.trim().split(/\s+/).join(' & ');
    const from = (query.page - 1) * query.perPage;
    const to = query.page * query.perPage - 1;

    const primary = await productsRepository.searchByTsQuery(tsQuery, from, to);
    if (primary.error) {
      // Fallback to ILIKE search if tsquery parsing fails on unusual input
      const fallback = await productsRepository.searchByIlikeFallback(query.q, from, to);
      return paginatedSearchResult(fallback.items, fallback.count, query);
    }

    return paginatedSearchResult(primary.items, primary.count, query);
  },

  // ==================== Admin: Products ====================
  async createProduct(dto: CreateProductDto) {
    const existing = await productsRepository.findBySlugExists(dto.slug);
    if (existing) throw AppError.conflict('A product with this slug already exists', 'SLUG_TAKEN');

    const created = await productsRepository.create({
      title: dto.title,
      slug: dto.slug,
      description: dto.description,
      brand: dto.brand,
      fit: dto.fit,
      base_price: dto.basePrice,
      category_id: dto.categoryId,
      status: dto.status,
      tags: dto.tags ?? [],
      featured_rank: dto.featuredRank,
    });

    if (dto.collectionIds?.length) {
      await productCollectionsRepository.linkMany(created.id, dto.collectionIds);
    }

    return toProductDetail(created);
  },

  async updateProduct(id: string, dto: UpdateProductDto) {
    const patch: Record<string, unknown> = {};
    if (dto.title !== undefined) patch.title = dto.title;
    if (dto.slug !== undefined) patch.slug = dto.slug;
    if (dto.description !== undefined) patch.description = dto.description;
    if (dto.brand !== undefined) patch.brand = dto.brand;
    if (dto.fit !== undefined) patch.fit = dto.fit;
    if (dto.basePrice !== undefined) patch.base_price = dto.basePrice;
    if (dto.categoryId !== undefined) patch.category_id = dto.categoryId;
    if (dto.status !== undefined) patch.status = dto.status;
    if (dto.tags !== undefined) patch.tags = dto.tags;
    if (dto.featuredRank !== undefined) patch.featured_rank = dto.featuredRank;

    const updated = await productsRepository.update(id, patch);
    if (!updated) throw AppError.notFound('Product not found');

    if (dto.collectionIds !== undefined) {
      await productCollectionsRepository.unlinkAllForProduct(id);
      if (dto.collectionIds.length) {
        await productCollectionsRepository.linkMany(id, dto.collectionIds);
      }
    }

    return toProductDetail(updated);
  },

  async archiveProduct(id: string) {
    const archived = await productsRepository.archive(id);
    if (!archived) throw AppError.notFound('Product not found');
  },

  async adminListProducts(page: number, perPage: number, q?: string) {
    const { items, count } = await productsRepository.adminList(page, perPage, q);
    return {
      items: items.map(toProductDetail),
      total: count,
      page,
      perPage,
      totalPages: Math.max(1, Math.ceil(count / perPage)),
    };
  },

  // ==================== Admin: Variants ====================
  async createVariant(productId: string, dto: CreateVariantDto) {
    const product = await productsRepository.findByIdExists(productId);
    if (!product) throw AppError.notFound('Product not found');

    const existingSku = await productVariantsRepository.existsBySku(dto.sku);
    if (existingSku) throw AppError.conflict('A variant with this SKU already exists', 'SKU_TAKEN');

    const created = await productVariantsRepository.create({
      product_id: productId,
      sku: dto.sku,
      size: dto.size,
      color: dto.color,
      fit: dto.fit,
      price_override: dto.priceOverride,
      stock_quantity: dto.stockQuantity,
      image_urls: dto.imageUrls ?? [],
    });
    return toVariant(created);
  },

  async updateVariant(variantId: string, dto: UpdateVariantDto) {
    const patch: Record<string, unknown> = {};
    if (dto.sku !== undefined) patch.sku = dto.sku;
    if (dto.size !== undefined) patch.size = dto.size;
    if (dto.color !== undefined) patch.color = dto.color;
    if (dto.fit !== undefined) patch.fit = dto.fit;
    if (dto.priceOverride !== undefined) patch.price_override = dto.priceOverride;
    if (dto.stockQuantity !== undefined) patch.stock_quantity = dto.stockQuantity;
    if (dto.imageUrls !== undefined) patch.image_urls = dto.imageUrls;

    const updated = await productVariantsRepository.update(variantId, patch);
    if (!updated) throw AppError.notFound('Variant not found');
    return toVariant(updated);
  },

  async deleteVariant(variantId: string) {
    await productVariantsRepository.delete(variantId);
  },

  // ==================== Admin: Collections ====================
  async createCollection(dto: CreateCollectionDto) {
    const created = await collectionsRepository.create({
      slug: dto.slug,
      title: dto.title,
      description: dto.description,
      hero_image_url: dto.heroImageUrl,
      is_active: dto.isActive,
      sort_order: dto.sortOrder,
    });
    return toCollection(created);
  },

  async updateCollection(id: string, dto: Partial<CreateCollectionDto>) {
    const patch: Record<string, unknown> = {};
    if (dto.slug !== undefined) patch.slug = dto.slug;
    if (dto.title !== undefined) patch.title = dto.title;
    if (dto.description !== undefined) patch.description = dto.description;
    if (dto.heroImageUrl !== undefined) patch.hero_image_url = dto.heroImageUrl;
    if (dto.isActive !== undefined) patch.is_active = dto.isActive;
    if (dto.sortOrder !== undefined) patch.sort_order = dto.sortOrder;

    const updated = await collectionsRepository.update(id, patch);
    if (!updated) throw AppError.notFound('Collection not found');
    return toCollection(updated);
  },

  async deleteCollection(id: string) {
    await collectionsRepository.delete(id);
  },

  // ==================== Admin: Categories ====================
  async createCategory(dto: CreateCategoryDto) {
    const created = await categoriesRepository.create({ slug: dto.slug, title: dto.title, parent_id: dto.parentId });
    return toCategory(created);
  },

  async updateCategory(id: string, dto: Partial<CreateCategoryDto>) {
    const patch: Record<string, unknown> = {};
    if (dto.slug !== undefined) patch.slug = dto.slug;
    if (dto.title !== undefined) patch.title = dto.title;
    if (dto.parentId !== undefined) patch.parent_id = dto.parentId;

    const updated = await categoriesRepository.update(id, patch);
    if (!updated) throw AppError.notFound('Category not found');
    return toCategory(updated);
  },

  async deleteCategory(id: string) {
    await categoriesRepository.delete(id);
  },
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function emptyFacets() {
  return { brands: [], colors: [], sizes: [], fits: [], priceMin: 0, priceMax: 0 };
}

function buildFacets(products: ProductWithRelationsRow[]) {
  const brands = new Set<string>();
  const colors = new Set<string>();
  const sizes = new Set<string>();
  const fits = new Set<string>();
  let priceMin = Infinity;
  let priceMax = 0;

  for (const p of products) {
    if (p.brand) brands.add(p.brand);
    const variants = p.product_variants ?? [];
    for (const v of variants) {
      if (v.color) colors.add(v.color);
      if (v.size) sizes.add(v.size);
      if (v.fit) fits.add(v.fit);
      const price = effectivePrice(p, v);
      priceMin = Math.min(priceMin, price);
      priceMax = Math.max(priceMax, price);
    }
    if (variants.length === 0) {
      priceMin = Math.min(priceMin, p.base_price);
      priceMax = Math.max(priceMax, p.base_price);
    }
  }

  return {
    brands: [...brands].sort(),
    colors: [...colors].sort(),
    sizes: [...sizes].sort(),
    fits: [...fits].sort(),
    priceMin: Number.isFinite(priceMin) ? priceMin : 0,
    priceMax,
  };
}

function paginatedSearchResult(items: ProductWithRelationsRow[], count: number, query: SearchQuery) {
  return {
    items: items.map(toProductSummary),
    total: count,
    page: query.page,
    perPage: query.perPage,
    totalPages: Math.max(1, Math.ceil(count / query.perPage)),
  };
}

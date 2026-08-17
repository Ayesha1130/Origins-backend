import { Request, Response } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { sendSuccess } from '../../common/utils/response';
import { typedQuery } from '../../common/utils/typedRequest';
import { catalogService } from './catalog.service';
import { recentlyViewedService } from './recentlyViewed.service';
import { env } from '../../config/env';
import { ProductListQuery, SearchQuery } from './catalog.dto';

export const catalogController = {
  listCollections: asyncHandler(async (_req: Request, res: Response) => {
    const collections = await catalogService.listCollections();
    sendSuccess(res, collections);
  }),

  getCollection: asyncHandler(async (req: Request, res: Response) => {
    const collection = await catalogService.getCollectionBySlug(req.params.slug);
    sendSuccess(res, collection);
  }),

  listCollectionProducts: asyncHandler(async (req: Request, res: Response) => {
    const result = await catalogService.listProducts(typedQuery<ProductListQuery>(req), {
      collectionSlug: req.params.slug,
    });
    sendSuccess(res, result.items, {
      page: result.page,
      perPage: result.perPage,
      total: result.total,
      totalPages: result.totalPages,
      facets: result.facets,
    });
  }),

  listProducts: asyncHandler(async (req: Request, res: Response) => {
    const result = await catalogService.listProducts(typedQuery<ProductListQuery>(req));
    sendSuccess(res, result.items, {
      page: result.page,
      perPage: result.perPage,
      total: result.total,
      totalPages: result.totalPages,
      facets: result.facets,
    });
  }),

  listCategories: asyncHandler(async (_req: Request, res: Response) => {
    const categories = await catalogService.listCategories();
    sendSuccess(res, categories);
  }),

  getProduct: asyncHandler(async (req: Request, res: Response) => {
    const product = await catalogService.getProductBySlug(req.params.slug);

    // Track recently viewed (best-effort, non-blocking for the response)
    const userId = req.user?.sub;
    const sessionToken = req.cookies?.[env.GUEST_CART_COOKIE_NAME];
    recentlyViewedService.track(product.id, { userId, sessionToken }).catch(() => undefined);

    sendSuccess(res, product);
  }),

  getRelated: asyncHandler(async (req: Request, res: Response) => {
    const related = await catalogService.getRelatedProducts(req.params.slug);
    sendSuccess(res, related);
  }),

  search: asyncHandler(async (req: Request, res: Response) => {
    const result = await catalogService.search(typedQuery<SearchQuery>(req));
    sendSuccess(res, result.items, {
      page: result.page,
      perPage: result.perPage,
      total: result.total,
      totalPages: result.totalPages,
    });
  }),
  getRecentlyViewed: asyncHandler(async (req: Request, res: Response) => {
    const sessionToken = req.cookies?.[env.GUEST_CART_COOKIE_NAME];
    const items = await recentlyViewedService.list({ userId: req.user?.sub, sessionToken });
    sendSuccess(res, items);
  }),
};

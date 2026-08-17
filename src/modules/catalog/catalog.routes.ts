import { Router } from 'express';
import { catalogController } from './catalog.controller';
import { validate } from '../../common/middleware/validate';
import { optionalAuth } from '../../common/middleware/authGuard';
import { productListQuerySchema, searchQuerySchema, slugParamSchema } from './catalog.dto';

const router = Router();

router.get('/collections', catalogController.listCollections);
router.get('/collections/:slug', validate({ params: slugParamSchema }), catalogController.getCollection);
router.get(
  '/collections/:slug/products',
  validate({ params: slugParamSchema, query: productListQuerySchema }),
  catalogController.listCollectionProducts,
);

router.get('/categories', catalogController.listCategories);

router.get('/products', validate({ query: productListQuerySchema }), catalogController.listProducts);
router.get(
  '/products/:slug',
  optionalAuth,
  validate({ params: slugParamSchema }),
  catalogController.getProduct,
);
router.get('/products/:slug/related', validate({ params: slugParamSchema }), catalogController.getRelated);

router.get('/search', validate({ query: searchQuerySchema }), catalogController.search);

router.get('/recently-viewed', optionalAuth, catalogController.getRecentlyViewed);

export default router;

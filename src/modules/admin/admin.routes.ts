import { Router } from 'express';
import { z } from 'zod';
import { adminController } from './admin.controller';
import { requireAuth } from '../../common/middleware/authGuard';
import { requireAdmin } from '../../common/middleware/rolesGuard';
import { validate } from '../../common/middleware/validate';
import { adminProductListQuerySchema, listCustomersQuerySchema } from './admin.dto';
import {
  createCategorySchema,
  createCollectionSchema,
  createProductSchema,
  createVariantSchema,
  idParamSchema,
  updateCategorySchema,
  updateCollectionSchema,
  updateProductSchema,
  updateVariantSchema,
} from '../catalog/catalog.dto';
import { listOrdersQuerySchema, updateOrderStatusSchema } from '../orders/orders.dto';

const router = Router();

router.use(requireAuth, requireAdmin);

// ---------------- Dashboard ----------------
router.get('/dashboard', adminController.getDashboard);

// ---------------- Products ----------------
router.get('/products', validate({ query: adminProductListQuerySchema }), adminController.listProducts);
router.post('/products', validate({ body: createProductSchema }), adminController.createProduct);
router.patch(
  '/products/:id',
  validate({ params: idParamSchema, body: updateProductSchema }),
  adminController.updateProduct,
);
router.delete('/products/:id', validate({ params: idParamSchema }), adminController.archiveProduct);

// ---------------- Variants (nested under products) ----------------
const productIdParam = z.object({ productId: z.string().uuid() });
const variantIdParam = z.object({ variantId: z.string().uuid() });
router.post(
  '/products/:productId/variants',
  validate({ params: productIdParam, body: createVariantSchema }),
  adminController.createVariant,
);
router.patch(
  '/variants/:variantId',
  validate({ params: variantIdParam, body: updateVariantSchema }),
  adminController.updateVariant,
);
router.delete('/variants/:variantId', validate({ params: variantIdParam }), adminController.deleteVariant);

// ---------------- Collections ----------------
router.post('/collections', validate({ body: createCollectionSchema }), adminController.createCollection);
router.patch(
  '/collections/:id',
  validate({ params: idParamSchema, body: updateCollectionSchema }),
  adminController.updateCollection,
);
router.delete('/collections/:id', validate({ params: idParamSchema }), adminController.deleteCollection);

// ---------------- Categories ----------------
router.post('/categories', validate({ body: createCategorySchema }), adminController.createCategory);
router.patch(
  '/categories/:id',
  validate({ params: idParamSchema, body: updateCategorySchema }),
  adminController.updateCategory,
);
router.delete('/categories/:id', validate({ params: idParamSchema }), adminController.deleteCategory);

// ---------------- Orders ----------------
router.get('/orders', validate({ query: listOrdersQuerySchema }), adminController.listOrders);
router.get('/orders/:id', validate({ params: idParamSchema }), adminController.getOrder);
router.patch(
  '/orders/:id/status',
  validate({ params: idParamSchema, body: updateOrderStatusSchema }),
  adminController.updateOrderStatus,
);

// ---------------- Customers ----------------
router.get('/customers', validate({ query: listCustomersQuerySchema }), adminController.listCustomers);
router.get('/customers/:id/orders', validate({ params: idParamSchema }), adminController.getCustomerOrders);
router.patch(
  '/customers/:id/active',
  validate({ params: idParamSchema, body: z.object({ isActive: z.boolean() }) }),
  adminController.setCustomerActive,
);

export default router;

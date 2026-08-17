import { Request, Response } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { sendSuccess } from '../../common/utils/response';
import { typedQuery } from '../../common/utils/typedRequest';
import { catalogService } from '../catalog/catalog.service';
import { ordersService } from '../orders/orders.service';
import { adminService } from './admin.service';
import { AdminProductListQuery, ListCustomersQuery } from './admin.dto';
import { ListOrdersQuery } from '../orders/orders.dto';

export const adminController = {
  // ---------------- Dashboard ----------------
  getDashboard: asyncHandler(async (_req: Request, res: Response) => {
    const metrics = await adminService.getDashboardMetrics();
    sendSuccess(res, metrics);
  }),

  // ---------------- Products ----------------
  listProducts: asyncHandler(async (req: Request, res: Response) => {
    const { page, perPage, q } = typedQuery<AdminProductListQuery>(req);
    const result = await catalogService.adminListProducts(page, perPage, q);
    sendSuccess(res, result.items, {
      page: result.page,
      perPage: result.perPage,
      total: result.total,
      totalPages: result.totalPages,
    });
  }),

  createProduct: asyncHandler(async (req: Request, res: Response) => {
    const product = await catalogService.createProduct(req.body);
    sendSuccess(res, product, undefined, 201);
  }),

  updateProduct: asyncHandler(async (req: Request, res: Response) => {
    const product = await catalogService.updateProduct(req.params.id, req.body);
    sendSuccess(res, product);
  }),

  archiveProduct: asyncHandler(async (req: Request, res: Response) => {
    await catalogService.archiveProduct(req.params.id);
    sendSuccess(res, { archived: true });
  }),

  // ---------------- Variants ----------------
  createVariant: asyncHandler(async (req: Request, res: Response) => {
    const variant = await catalogService.createVariant(req.params.productId, req.body);
    sendSuccess(res, variant, undefined, 201);
  }),

  updateVariant: asyncHandler(async (req: Request, res: Response) => {
    const variant = await catalogService.updateVariant(req.params.variantId, req.body);
    sendSuccess(res, variant);
  }),

  deleteVariant: asyncHandler(async (req: Request, res: Response) => {
    await catalogService.deleteVariant(req.params.variantId);
    sendSuccess(res, { deleted: true });
  }),

  // ---------------- Collections ----------------
  createCollection: asyncHandler(async (req: Request, res: Response) => {
    const collection = await catalogService.createCollection(req.body);
    sendSuccess(res, collection, undefined, 201);
  }),

  updateCollection: asyncHandler(async (req: Request, res: Response) => {
    const collection = await catalogService.updateCollection(req.params.id, req.body);
    sendSuccess(res, collection);
  }),

  deleteCollection: asyncHandler(async (req: Request, res: Response) => {
    await catalogService.deleteCollection(req.params.id);
    sendSuccess(res, { deleted: true });
  }),

  // ---------------- Categories ----------------
  createCategory: asyncHandler(async (req: Request, res: Response) => {
    const category = await catalogService.createCategory(req.body);
    sendSuccess(res, category, undefined, 201);
  }),

  updateCategory: asyncHandler(async (req: Request, res: Response) => {
    const category = await catalogService.updateCategory(req.params.id, req.body);
    sendSuccess(res, category);
  }),

  deleteCategory: asyncHandler(async (req: Request, res: Response) => {
    await catalogService.deleteCategory(req.params.id);
    sendSuccess(res, { deleted: true });
  }),

  // ---------------- Orders ----------------
  listOrders: asyncHandler(async (req: Request, res: Response) => {
    const result = await ordersService.adminListOrders(typedQuery<ListOrdersQuery>(req));
    sendSuccess(res, result.items, {
      page: result.page,
      perPage: result.perPage,
      total: result.total,
      totalPages: result.totalPages,
    });
  }),

  getOrder: asyncHandler(async (req: Request, res: Response) => {
    const order = await ordersService.adminGetOrder(req.params.id);
    sendSuccess(res, order);
  }),

  updateOrderStatus: asyncHandler(async (req: Request, res: Response) => {
    const order = await ordersService.adminUpdateOrderStatus(req.params.id, req.body, req.user!.sub);
    sendSuccess(res, order);
  }),

  // ---------------- Customers ----------------
  listCustomers: asyncHandler(async (req: Request, res: Response) => {
    const result = await adminService.listCustomers(typedQuery<ListCustomersQuery>(req));
    sendSuccess(res, result.items, {
      page: result.page,
      perPage: result.perPage,
      total: result.total,
      totalPages: result.totalPages,
    });
  }),

  getCustomerOrders: asyncHandler(async (req: Request, res: Response) => {
    const orders = await adminService.getCustomerOrders(req.params.id);
    sendSuccess(res, orders);
  }),

  setCustomerActive: asyncHandler(async (req: Request, res: Response) => {
    await adminService.setCustomerActive(req.params.id, req.body.isActive, req.user!.sub);
    sendSuccess(res, { updated: true });
  }),

  // ---------------- Product image upload ----------------
  uploadProductImage: asyncHandler(async (req: Request, res: Response) => {
    const result = await adminService.uploadProductImage(req.body);
    sendSuccess(res, result, undefined, 201);
  }),
};

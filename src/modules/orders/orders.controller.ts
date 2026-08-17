import { Request, Response } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { sendSuccess } from '../../common/utils/response';
import { typedQuery } from '../../common/utils/typedRequest';
import { ordersService } from './orders.service';
import { ListOrdersQuery } from './orders.dto';

export const ordersController = {
  listMyOrders: asyncHandler(async (req: Request, res: Response) => {
    const { page, perPage } = typedQuery<ListOrdersQuery>(req);
    const result = await ordersService.listMyOrders(req.user!.sub, page, perPage);
    sendSuccess(res, result.items, {
      page: result.page,
      perPage: result.perPage,
      total: result.total,
      totalPages: result.totalPages,
    });
  }),

  getMyOrder: asyncHandler(async (req: Request, res: Response) => {
    const order = await ordersService.getMyOrder(req.user!.sub, req.params.id);
    sendSuccess(res, order);
  }),
};

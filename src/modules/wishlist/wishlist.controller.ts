import { Request, Response } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { sendSuccess } from '../../common/utils/response';
import { wishlistService } from './wishlist.service';

export const wishlistController = {
  list: asyncHandler(async (req: Request, res: Response) => {
    const items = await wishlistService.list(req.user!.sub);
    sendSuccess(res, items);
  }),

  add: asyncHandler(async (req: Request, res: Response) => {
    const items = await wishlistService.add(req.user!.sub, req.body.productId);
    sendSuccess(res, items, undefined, 201);
  }),

  remove: asyncHandler(async (req: Request, res: Response) => {
    const items = await wishlistService.remove(req.user!.sub, req.params.productId);
    sendSuccess(res, items);
  }),
};

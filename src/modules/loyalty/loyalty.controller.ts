import { Request, Response } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { sendSuccess } from '../../common/utils/response';
import { loyaltyService } from './loyalty.service';

export const loyaltyController = {
  getSummary: asyncHandler(async (req: Request, res: Response) => {
    const summary = await loyaltyService.getSummary(req.user!.sub);
    sendSuccess(res, summary);
  }),

  getHistory: asyncHandler(async (req: Request, res: Response) => {
    const history = await loyaltyService.getHistory(req.user!.sub);
    sendSuccess(res, history);
  }),
};

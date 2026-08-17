import { Request, Response } from 'express';
import { asyncHandler } from '../../common/utils/asyncHandler';
import { sendSuccess } from '../../common/utils/response';
import { usersService } from './users.service';

export const usersController = {
  getProfile: asyncHandler(async (req: Request, res: Response) => {
    const profile = await usersService.getProfile(req.user!.sub);
    sendSuccess(res, profile);
  }),

  updateProfile: asyncHandler(async (req: Request, res: Response) => {
    const profile = await usersService.updateProfile(req.user!.sub, req.body);
    sendSuccess(res, profile);
  }),

  listAddresses: asyncHandler(async (req: Request, res: Response) => {
    const addresses = await usersService.listAddresses(req.user!.sub);
    sendSuccess(res, addresses);
  }),

  createAddress: asyncHandler(async (req: Request, res: Response) => {
    const address = await usersService.createAddress(req.user!.sub, req.body);
    sendSuccess(res, address, undefined, 201);
  }),

  updateAddress: asyncHandler(async (req: Request, res: Response) => {
    const address = await usersService.updateAddress(req.user!.sub, req.params.id, req.body);
    sendSuccess(res, address);
  }),

  deleteAddress: asyncHandler(async (req: Request, res: Response) => {
    await usersService.deleteAddress(req.user!.sub, req.params.id);
    sendSuccess(res, { deleted: true });
  }),
};

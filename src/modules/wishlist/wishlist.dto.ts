import { z } from 'zod';

export const addWishlistItemSchema = z.object({
  productId: z.string().uuid(),
});
export type AddWishlistItemDto = z.infer<typeof addWishlistItemSchema>;

export const productIdParamSchema = z.object({ productId: z.string().uuid() });

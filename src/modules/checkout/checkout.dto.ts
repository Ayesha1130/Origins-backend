import { z } from 'zod';

const guestAddressSchema = z.object({
  fullName: z.string().min(1),
  phone: z.string().optional(),
  line1: z.string().min(1),
  line2: z.string().optional(),
  city: z.string().min(1),
  state: z.string().optional(),
  postalCode: z.string().min(1),
  country: z.string().min(2).max(2),
});

export const createIntentSchema = z
  .object({
    shippingMethod: z.enum(['standard', 'express']),
    savedAddressId: z.string().uuid().optional(),
    guestAddress: guestAddressSchema.optional(),
    guestEmail: z.string().email().optional(),
  })
  .refine((v) => v.savedAddressId || v.guestAddress, {
    message: 'Either savedAddressId or guestAddress must be provided',
  });
export type CreateIntentDto = z.infer<typeof createIntentSchema>;

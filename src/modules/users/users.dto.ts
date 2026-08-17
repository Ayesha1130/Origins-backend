import { z } from 'zod';

export const updateProfileSchema = z.object({
  fullName: z.string().min(1).max(120).optional(),
});
export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;

export const createAddressSchema = z.object({
  label: z.string().max(60).optional(),
  fullName: z.string().min(1).max(120),
  phone: z.string().max(30).optional(),
  line1: z.string().min(1),
  line2: z.string().optional(),
  city: z.string().min(1),
  state: z.string().optional(),
  postalCode: z.string().min(1),
  country: z.string().min(2).max(2),
  isDefault: z.boolean().optional().default(false),
});
export type CreateAddressDto = z.infer<typeof createAddressSchema>;

export const updateAddressSchema = createAddressSchema.partial();
export type UpdateAddressDto = z.infer<typeof updateAddressSchema>;

export const idParamSchema = z.object({ id: z.string().uuid() });

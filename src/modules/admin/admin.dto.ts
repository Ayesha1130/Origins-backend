import { z } from 'zod';

export const listCustomersQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().optional(),
});
export type ListCustomersQuery = z.infer<typeof listCustomersQuerySchema>;

export const adminProductListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().optional(),
});
export type AdminProductListQuery = z.infer<typeof adminProductListQuerySchema>;

// Base64-encoded file body: ~8MB decoded, so ~10.9M base64 chars (base64
// inflates size by ~4/3). Kept well under the 8mb express.json() limit set
// for this one route in app.ts (see the product-image upload route there).
const MAX_BASE64_IMAGE_CHARS = 11_000_000;

export const uploadProductImageSchema = z.object({
  filename: z.string().min(1).max(255),
  contentType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  dataBase64: z.string().min(1).max(MAX_BASE64_IMAGE_CHARS),
});
export type UploadProductImageDto = z.infer<typeof uploadProductImageSchema>;

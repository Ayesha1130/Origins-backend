import { Response } from 'express';

export interface ApiMeta {
  page?: number;
  perPage?: number;
  total?: number;
  totalPages?: number;
  [key: string]: unknown;
}

/**
 * Consistent envelope for ALL API responses: { data, error, meta }
 * This is required by the PRD so that both the Next.js web app and the
 * future Expo mobile app can rely on one shared response contract.
 */
export function sendSuccess<T>(res: Response, data: T, meta?: ApiMeta, status = 200) {
  return res.status(status).json({ data, error: null, meta: meta ?? null });
}

export function sendError(
  res: Response,
  status: number,
  message: string,
  code?: string,
  details?: unknown,
) {
  return res.status(status).json({
    data: null,
    error: { message, code: code ?? undefined, details: details ?? undefined },
    meta: null,
  });
}

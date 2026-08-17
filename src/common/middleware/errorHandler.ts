import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../errors/AppError';
import { sendError } from '../utils/response';
import { logger } from '../../config/logger';

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction) {
  const requestId = (req as Request & { id?: string }).id;

  if (err instanceof ZodError) {
    logger.warn({ err, requestId }, 'Validation error');
    return sendError(res, 422, 'Validation failed', 'VALIDATION_ERROR', err.flatten());
  }

  if (err instanceof AppError) {
    if (err.status >= 500) {
      logger.error({ err, requestId }, err.message);
    } else {
      logger.warn({ err: err.message, code: err.code, requestId }, 'Handled error');
    }
    return sendError(res, err.status, err.message, err.code, err.details);
  }

  // Unknown / programming errors — never leak internals to the client
  logger.error({ err, requestId }, 'Unhandled error');
  return sendError(res, 500, 'Internal server error', 'INTERNAL');
}

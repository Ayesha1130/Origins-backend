import { Request } from 'express';

/**
 * Returns `req.query` typed as T.
 *
 * The `validate()` middleware (src/common/middleware/validate.ts) parses
 * `req.query` through a Zod schema before the request reaches the
 * controller, so the runtime shape already matches T (numbers coerced,
 * defaults applied, unknown keys stripped). Express's own typings only
 * know `req.query` as `qs.ParsedQs`, so this narrows it back to the
 * validated schema's output type at the single point where that
 * knowledge belongs, instead of each controller reaching for `as any`.
 *
 * Only use this on routes that apply `validate({ query: <schema> })`.
 */
export function typedQuery<T>(req: Request): T {
  return req.query as unknown as T;
}

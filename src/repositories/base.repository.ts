import { PostgrestError } from '@supabase/supabase-js';
import { AppError } from '../common/errors/AppError';
import { logger } from '../config/logger';

export interface SupabaseResult<T> {
  data: T | null;
  error: PostgrestError | null;
}

export interface SupabaseCountResult<T> extends SupabaseResult<T> {
  count: number | null;
}

/**
 * Logs the real Supabase/PostgREST error as distinct top-level fields
 * (code/message/details/hint) rather than nesting it under `err` — the
 * generic AppError re-thrown after this is logged again by errorHandler.ts
 * with the SAME failureMessage text, so the two log lines look like
 * duplicates and it's easy to miss the one that actually has the underlying
 * DB error. TEMPORARY diagnostic improvement — safe to revert once the
 * genuine cause of a given 500 is found; does not change the client-facing
 * response shape (sendError still only receives the generic AppError).
 */
function logSupabaseError(error: PostgrestError, failureMessage: string): void {
  logger.error(
    {
      postgrestCode: error.code,
      postgrestMessage: error.message,
      postgrestDetails: error.details,
      postgrestHint: error.hint,
    },
    `[DB ERROR] ${failureMessage}`,
  );
}

/**
 * Unwraps a Supabase single()/insert()/update() result.
 * Throws AppError.internal on a DB error or on missing data (used when the
 * row is expected to exist as a postcondition of the write, e.g. after insert).
 */
export function unwrapRequired<T>(result: SupabaseResult<T>, failureMessage: string): T {
  if (result.error || result.data === null) {
    if (result.error) {
      logSupabaseError(result.error, failureMessage);
    }
    throw AppError.internal(failureMessage);
  }
  return result.data;
}

/**
 * Unwraps a Supabase maybeSingle()/select() result that is allowed to be
 * empty (null / []). Throws AppError.internal only on an actual DB error.
 */
export function unwrapNullable<T>(result: SupabaseResult<T>, failureMessage: string): T | null {
  if (result.error) {
    logSupabaseError(result.error, failureMessage);
    throw AppError.internal(failureMessage);
  }
  return result.data;
}

/** Unwraps a list result (select without .single()), defaulting null to []. */
export function unwrapList<T>(result: SupabaseResult<T[]>, failureMessage: string): T[] {
  if (result.error) {
    logSupabaseError(result.error, failureMessage);
    throw AppError.internal(failureMessage);
  }
  return result.data ?? [];
}

/** Unwraps a list result together with its `count` (used for pagination). */
export function unwrapListWithCount<T>(
  result: SupabaseCountResult<T[]>,
  failureMessage: string,
): { items: T[]; count: number } {
  if (result.error) {
    logSupabaseError(result.error, failureMessage);
    throw AppError.internal(failureMessage);
  }
  return { items: result.data ?? [], count: result.count ?? 0 };
}

/** Throws AppError.internal if a mutation (delete/update-without-select) failed. */
export function assertNoError(result: { error: PostgrestError | null }, failureMessage: string): void {
  if (result.error) {
    logSupabaseError(result.error, failureMessage);
    throw AppError.internal(failureMessage);
  }
}

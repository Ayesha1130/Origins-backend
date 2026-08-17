import { createClient } from '@supabase/supabase-js';
import { env } from '../config/env';

/**
 * The ONLY Supabase client in the entire system.
 *
 * - Uses the service role key (full DB access, bypasses RLS).
 * - Never imported by, or exposed to, any frontend/mobile code.
 * - RLS remains enabled on all tables in Postgres as defense-in-depth,
 *   but authorization is enforced here, in the Node.js backend
 *   (see common/middleware/authGuard.ts and rolesGuard.ts).
 */
export const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
  db: {
    schema: 'public',
  },
});

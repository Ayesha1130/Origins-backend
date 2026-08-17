import { supabase } from '../supabase/client';
import { AdminAuditLogInsert } from '../models';
import { assertNoError } from './base.repository';

const TABLE = 'admin_audit_log';

export const adminAuditLogRepository = {
  async record(insert: AdminAuditLogInsert): Promise<void> {
    const result = await supabase.from(TABLE).insert(insert);
    assertNoError(result as any, 'Failed to write admin audit log entry');
  },
};

/**
 * Bootstraps an admin (or super_admin) user.
 *
 * Usage:
 *   npx tsx scripts/createAdmin.ts admin@originscollection.com "StrongPass123!" "Ada Admin" super_admin
 */
import { supabase } from '../src/supabase/client';
import { hashPassword } from '../src/common/utils/password';

async function main() {
  const [email, password, fullName, role = 'admin'] = process.argv.slice(2);

  if (!email || !password) {
    // eslint-disable-next-line no-console
    console.error('Usage: npx tsx scripts/createAdmin.ts <email> <password> [fullName] [role=admin|super_admin]');
    process.exit(1);
  }

  const passwordHash = await hashPassword(password);

  const { data: existing } = await supabase.from('users').select('id').eq('email', email).maybeSingle();

  if (existing) {
    const { error } = await supabase
      .from('users')
      .update({ password_hash: passwordHash, role, full_name: fullName ?? null })
      .eq('id', existing.id);
    if (error) throw error;
    // eslint-disable-next-line no-console
    console.log(`Updated existing user ${email} to role "${role}".`);
    return;
  }

  const { error } = await supabase
    .from('users')
    .insert({ email, password_hash: passwordHash, full_name: fullName ?? null, role });
  if (error) throw error;

  // eslint-disable-next-line no-console
  console.log(`Created ${role} user: ${email}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    // eslint-disable-next-line no-console
    console.error(err);
    process.exit(1);
  });

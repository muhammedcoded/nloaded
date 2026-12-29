import { redirect } from 'next/navigation';
import AdminShell from '@/components/backoffice/admin-shell';
import { supabaseServer } from '@/lib/supabase/ssr-server';

export const dynamic = 'force-dynamic';
const ALLOWED_ROLES = new Set(['super_admin', 'admin', 'editor', 'author']);

export default async function BackofficeLayout({ children }: { children: React.ReactNode }) {
  const supabase = await supabaseServer();
  if (!supabase) redirect('/backoffice/login?reason=supabase-not-configured');

  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect('/backoffice/login?reason=session-expired');

  // The profile policy in schema.sql permits each signed-in user to read their own profile.
  // This avoids making the service-role key a requirement for session authentication.
  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('full_name, role')
    .eq('user_id', user.id)
    .maybeSingle();

  if (profileError) redirect('/backoffice/login?reason=profile-check-failed');
  if (!profile || !ALLOWED_ROLES.has(profile.role)) redirect('/backoffice/login?reason=no-access');

  return <AdminShell user={{ email: user.email || '', name: profile.full_name || user.email || 'Admin', role: profile.role }}>{children}</AdminShell>;
}

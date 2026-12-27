import { supabaseServer } from '@/lib/supabase/ssr-server';
import { redirect } from 'next/navigation';
import AdminShell from '@/components/backoffice/admin-shell';

export const dynamic = 'force-dynamic';
export default async function BackofficeLayout({ children }: { children: React.ReactNode }) {
  const supabase = await supabaseServer();
  if (!supabase) redirect('/backoffice/login?reason=supabase-not-configured');
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/backoffice/login');
  const { data: profile } = await supabase.from('profiles').select('full_name,role').eq('user_id', user.id).maybeSingle();
  if (!profile || !['super_admin','admin','editor','author'].includes(profile.role)) redirect('/backoffice/login?reason=no-access');
  return <AdminShell user={{ email: user.email || '', name: profile.full_name || user.email || 'Admin', role: profile.role }}>{children}</AdminShell>;
}

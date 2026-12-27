import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/ssr-server';
import { supabaseAdmin } from '@/lib/supabase/server';

const allowedRoles = ['super_admin', 'admin', 'editor', 'author'];

export async function POST() {
  const sessionClient = await supabaseServer();
  if (!sessionClient) return NextResponse.json({ error: 'Supabase server configuration is missing.' }, { status: 503 });
  const { data: { user }, error: authError } = await sessionClient.auth.getUser();
  if (authError || !user?.email) return NextResponse.json({ error: 'Your login session could not be verified. Please sign in again.' }, { status: 401 });

  const admin = supabaseAdmin();
  if (!admin) return NextResponse.json({ error: 'SUPABASE_SERVICE_ROLE_KEY is missing from the server environment.' }, { status: 503 });

  // Safely provision only the explicitly configured first super-admin email.
  const configuredAdminEmail = process.env.BACKOFFICE_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  if (configuredAdminEmail && user.email.toLowerCase() === configuredAdminEmail) {
    const { error } = await admin.from('profiles').upsert({
      user_id: user.id,
      email: user.email,
      full_name: (user.user_metadata?.full_name as string | undefined) || 'Nloaded Super Admin',
      role: 'super_admin',
    }, { onConflict: 'user_id' });
    if (error) return NextResponse.json({ error: `Could not provision the super-admin profile: ${error.message}` }, { status: 500 });
  }

  const { data: profile, error: profileError } = await admin.from('profiles')
    .select('role,full_name').eq('user_id', user.id).maybeSingle();
  if (profileError) return NextResponse.json({ error: `Could not check your backoffice role: ${profileError.message}` }, { status: 500 });
  if (!profile || !allowedRoles.includes(profile.role)) {
    return NextResponse.json({ error: 'Your Supabase user exists, but no permitted backoffice role is assigned. Run the first-admin SQL setup using this exact email address.' }, { status: 403 });
  }
  return NextResponse.json({ ok: true, role: profile.role, name: profile.full_name || user.email });
}

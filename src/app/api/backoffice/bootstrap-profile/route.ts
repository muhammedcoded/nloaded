import { NextResponse } from 'next/server';
import { supabaseServer } from '@/lib/supabase/ssr-server';
import { supabaseAdmin } from '@/lib/supabase/server';

const allowedRoles = new Set(['super_admin', 'admin', 'editor', 'author']);

export async function POST() {
  const session = await supabaseServer();
  if (!session) return NextResponse.json({ error: 'Supabase URL or anon key is missing on the server.' }, { status: 503 });

  const { data: { user }, error: authError } = await session.auth.getUser();
  if (authError || !user?.email) return NextResponse.json({ error: 'Sign-in completed, but the server could not read your session. Check the Supabase URL and anon key in Railway, then sign in again.' }, { status: 401 });

  let { data: profile, error: profileError } = await session
    .from('profiles').select('user_id, role, full_name').eq('user_id', user.id).maybeSingle();
  if (profileError) return NextResponse.json({ error: `Profile lookup failed: ${profileError.message}. Confirm that the profiles table and its own-profile SELECT policy exist.` }, { status: 500 });

  // Optional safe bootstrap for the explicitly configured first admin only.
  // Never promote an existing profile automatically.
  const designatedEmail = process.env.BACKOFFICE_SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  if (!profile && designatedEmail && user.email.toLowerCase() === designatedEmail) {
    const admin = supabaseAdmin();
    if (!admin) return NextResponse.json({ error: 'The administrator profile is missing and SUPABASE_SERVICE_ROLE_KEY is not configured. Run supabase/admin-setup.sql for this existing Auth user, then sign in again.' }, { status: 503 });
    const { error: insertError } = await admin.from('profiles').insert({
      user_id: user.id,
      email: user.email,
      full_name: String(user.user_metadata?.full_name || 'Nloaded Super Admin'),
      role: 'super_admin',
    });
    if (insertError) return NextResponse.json({ error: `Could not create the administrator profile: ${insertError.message}` }, { status: 500 });
    const refreshed = await session.from('profiles').select('user_id, role, full_name').eq('user_id', user.id).maybeSingle();
    profile = refreshed.data;
    profileError = refreshed.error;
  }

  if (profileError) return NextResponse.json({ error: `Could not verify your role: ${profileError.message}` }, { status: 500 });
  if (!profile || !allowedRoles.has(profile.role)) {
    return NextResponse.json({ error: `Signed in as ${user.email}, but no permitted backoffice role was found. Current role: ${profile?.role ?? 'no profile'}. Check public.profiles.user_id against this Auth user.` }, { status: 403 });
  }
  return NextResponse.json({ ok: true, role: profile.role, name: profile.full_name || user.email });
}

import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const ALLOWED_ROLES = new Set(['super_admin', 'admin', 'editor', 'author']);

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === '/backoffice/login') return NextResponse.next();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseKey) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/backoffice/login';
    loginUrl.searchParams.set('reason', 'supabase-not-configured');
    return NextResponse.redirect(loginUrl);
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl, supabaseKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookiesToSet: Array<{ name: string; value: string; options?: any }>) => {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/backoffice/login';
    return NextResponse.redirect(loginUrl);
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('role')
    .eq('user_id', user.id)
    .maybeSingle();

  if (profileError || !profile || !ALLOWED_ROLES.has(profile.role)) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/backoffice/login';
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = { matcher: ['/backoffice/:path*'] };

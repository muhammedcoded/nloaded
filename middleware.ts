import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

/**
 * Middleware is deliberately responsible only for refreshing/verifying the
 * Supabase session. Role authorization is performed in the protected server
 * layout using the service-role client, avoiding profile RLS recursion or
 * stale role reads in middleware.
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname === '/backoffice/login' || pathname.startsWith('/api/backoffice/')) {
    return NextResponse.next();
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!supabaseUrl || !supabaseAnonKey) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/backoffice/login';
    loginUrl.searchParams.set('reason', 'supabase-not-configured');
    return NextResponse.redirect(loginUrl);
  }

  let response = NextResponse.next({ request });
  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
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
    loginUrl.searchParams.set('reason', 'session-expired');
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = { matcher: ['/backoffice/:path*'] };

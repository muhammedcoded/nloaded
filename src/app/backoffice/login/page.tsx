'use client';

import { FormEvent, Suspense, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabaseBrowser } from '@/lib/supabase/client';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const reason = searchParams.get('reason');
  const reasonMessage = reason === 'admin-server-key-missing'
    ? 'The server is missing SUPABASE_SERVICE_ROLE_KEY. Add it to Railway Variables and redeploy.'
    : reason === 'supabase-not-configured'
      ? 'Supabase is not configured on the server. Check the Supabase URL and anon key in Railway.'
      : reason === 'profile-check-failed'
        ? 'The server could not check your administrator profile. Check the Supabase service-role key and database connection.'
        : reason === 'no-access'
          ? 'Your account is signed in but does not have a permitted backoffice role.'
          : reason === 'session-expired'
            ? 'Your session expired. Please sign in again.'
            : '';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError('');

    try {
      const supabase = supabaseBrowser();
      const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (signInError) throw new Error(signInError.message);

      // The server verifies the newly-created SSR cookie and the profile role.
      const response = await fetch('/api/backoffice/bootstrap-profile', {
        method: 'POST',
        credentials: 'same-origin',
        cache: 'no-store',
        headers: { 'Content-Type': 'application/json' },
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || `Backoffice verification failed (${response.status}).`);

      router.replace('/backoffice');
      router.refresh();
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Unable to sign in. Please try again.';
      setError(message);
      setBusy(false);
    }
  }

  return (
    <main className="login-page">
      <form className="login-card" onSubmit={submit}>
        <img src="/images/nlm-logo.webp" width="125" alt="NLM" />
        <h1>Backoffice Login</h1>
        <p>Sign in to manage Nloaded Media.</p>
        {reasonMessage && <div className="login-error" role="status">{reasonMessage}</div>}
        <label>Email address<input type="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)} required /></label>
        <label>Password<input type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)} required /></label>
        {error && <div className="login-error" role="alert">{error}</div>}
        <button type="submit" disabled={busy}>{busy ? 'Verifying account…' : 'Sign In'}</button>
      </form>
    </main>
  );
}

export default function LoginPage() {
  return <Suspense fallback={<main className="login-page"><div className="login-card">Loading login…</div></main>}><LoginForm /></Suspense>;
}

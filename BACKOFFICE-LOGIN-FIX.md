# Nloaded backoffice login notes

The existing Auth user `aremsdev@gmail.com` already has a `public.profiles` row with the `super_admin` role. Do not create a second Auth user.

The protected backoffice layout now checks the signed-in user's own profile using the authenticated Supabase session. The profile RLS policy must permit a user to select their own row. Run `supabase/migrations/20261229_backoffice_auth_repair.sql` to restore that policy and the supporting backoffice schema.

Railway variables required for admin data operations:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server only)
- `BACKOFFICE_SUPER_ADMIN_EMAIL=aremsdev@gmail.com` (only needed for first-profile bootstrap)

After deployment, visit `/backoffice/login` and sign in with the existing Supabase Auth password. If sign-in still fails, copy the exact login error and inspect Railway deployment logs. Never share the service-role key.

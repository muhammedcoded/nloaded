# Nloaded V2 backoffice review and deployment

## What was reviewed and corrected

- Backoffice layout now checks the signed-in user's own profile through the authenticated Supabase client and its own-profile RLS policy. A service-role key is no longer required just to render the authenticated layout.
- Login bootstrap checks the existing profile first and never overwrites an existing role. The optional `BACKOFFICE_SUPER_ADMIN_EMAIL` bootstrap only inserts a profile when one is missing.
- Admin lists now use stable row identifiers (`id` or `user_id`), synchronize after server refresh, support bulk article trash/restore, and use larger textareas for article/page content.
- Pages now load from `site_pages`; reports use actual published article records rather than invented traffic values.
- Fixed ordering queries for tables that do not have `created_at` (`site_settings`, `homepage_slots`).
- Staff profile editing and account creation are handled separately; a failed profile insert attempts to remove the newly-created Auth user to avoid orphaned accounts.
- Pinned Tailwind's internal Node plugin to the same 4.1.11 release to avoid a floating 4.3.x dependency mismatch that caused the `magic-string` ESM build error.

## Required Railway variables

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server only, never prefix with `NEXT_PUBLIC_`)
- `BACKOFFICE_SUPER_ADMIN_EMAIL=aremsdev@gmail.com` (optional once the existing profile already has `super_admin`)
- `GEMINI_API_KEY`
- `GEMINI_MODEL=gemini-2.5-flash-lite`
- `CRON_SECRET`

## Supabase migration

Run `supabase/migrations/20261229_backoffice_auth_repair.sql` in Supabase SQL Editor. It is safe to rerun. It does not create another Auth user or promote an existing profile.

Your existing `aremsdev@gmail.com` profile should remain `super_admin`. Verify with:

```sql
select u.email, p.user_id, p.role, p.full_name
from auth.users u
left join public.profiles p on p.user_id = u.id
where lower(u.email) = lower('aremsdev@gmail.com');
```

## Local validation

```powershell
npm install
npm run typecheck
npm run build
```

If either command fails, fix the reported error before pushing. The package installation could not be completed in the review environment, so this source package is not represented as having passed a local production build here.

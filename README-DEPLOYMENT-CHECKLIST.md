# Nloaded Media deployment checklist

## Before installing

1. Use Node.js 20.9+ (Node.js 22 LTS is suitable).
2. Keep `node_modules/` out of Git. Commit `package.json` and `package-lock.json` instead.
3. Copy `.env.example` to `.env.local` for local development and fill in real values. Never commit `.env.local`.

## Local install and validation

```bash
npm install
npm run typecheck
npm run build
```

`npm install` generates `package-lock.json`. Commit that file after the install completes. Do not upload `node_modules` or `.next`.

## Railway variables

Required for Supabase-backed production:

- `NEXT_PUBLIC_SITE_URL=https://nloaded.com`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (the Supabase publishable/anon key)
- `SUPABASE_SERVICE_ROLE_KEY` (server-only secret, never prefix with `NEXT_PUBLIC_`)
- `GEMINI_API_KEY`
- `GEMINI_MODEL=gemini-2.5-flash-lite` (change only if that model is not enabled for your Google AI account)
- `CRON_SECRET` (long random secret)

`RESEND_API_KEY` is optional until newsletter delivery is implemented.

## Supabase setup

Run `supabase/schema.sql`, then `supabase/seed.sql`, then create the first Auth user and run `supabase/admin-setup.sql` with that user's email. Keep the service-role key only in Railway variables and local `.env.local`.

## RSS rights

RSS availability does not grant permission to republish full articles or reuse images. Keep `content_rewrite_allowed` and `image_reuse_allowed` false until permission or a suitable licence has been confirmed for each publisher.

## Build note

The Tailwind/PostCSS packages are pinned to the stable 4.1.11 line to avoid the newer dependency combination that produced the `magic-string` ESM/CommonJS build failure in the previous Railway logs. The build still must be run locally after `npm install` before deployment.


## Backoffice first administrator login repair
1. Keep the existing Auth user. Do not create another user if the email is already listed under Authentication > Users.
2. Run `supabase/admin-setup.sql` in Supabase SQL Editor after replacing `REPLACE_WITH_YOUR_EXACT_SUPABASE_LOGIN_EMAIL` with the exact Auth email.
3. Add `BACKOFFICE_SUPER_ADMIN_EMAIL` to Railway Variables with that same email. This allows the server to safely repair/provision the first super-admin profile after a successful password login.
4. Confirm `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are set. The service-role key must remain server-only.
5. Redeploy Railway, then sign in at `/backoffice/login`.

If the login still fails, read the exact message displayed by the login form. It now distinguishes missing server configuration from a missing/incorrect profile role.

# Nloaded backoffice upgrade

## Apply the database migration first

In Supabase Dashboard, open SQL Editor and run `supabase/migrations/20261227_backoffice.sql`.
This adds the article trash timestamp, staff email field, and editable static-pages table.

If this is a brand-new Supabase database, run `supabase/schema.sql` instead. It now includes the new fields and `site_pages` table.

## First Super Admin

Create the first account in Supabase Authentication > Users. Then run `supabase/admin-setup.sql` after replacing the email placeholder with the exact account email. The profile must have the `super_admin` role before login will be accepted.

## Railway variables

Keep `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` configured. The service role key must remain server-side and must never use a `NEXT_PUBLIC_` prefix.

## Staff accounts

Sign in as the Super Admin and open Backoffice > Users & Roles. Create Editors and Authors there. User creation uses Supabase Auth Admin API on the server.

## Deploy

Run `npm install`, `npm run typecheck`, and `npm run build` locally before pushing. Then deploy the commit to Railway.

## Current scope

The upgrade provides persistent backoffice navigation, guarded login, dashboard counts from Supabase, database-backed article/category/feed/media/ad/homepage/log views, article trash and restore, bulk selection, and Super Admin staff creation. Analytics reporting requires a connected analytics provider. Page/menu editing and richer RSS/advertisement workflows still depend on additional UI and schema work and should not be treated as fully implemented merely because their sections appear in navigation.

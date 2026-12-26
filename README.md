# Nloaded Media

Custom Next.js 15 + Supabase media publishing platform starter. The public homepage follows the approved Nloaded desktop direction and uses the supplied NLM mark (cropped to the red symbol only) and supplied favicon.

## Run locally before Supabase

```bash
npm install
npm run dev
```

Open http://localhost:3000. The homepage loads 18 bundled editorial starter articles from `src/data/articles.ts`. These are evergreen sample explainers, not breaking-news claims. The home page has the approved layout: white logo header, top banner ad placeholder, red important-page navigation, closed category drawer, left/right vertical ad placeholders, hero with four incoming stories, eight Top Stories, an inline ad placeholder, 15-item Latest Updates list with excerpt below the title and Read More button, pagination, and footer.

## Railway variables

Copy `.env.example` into Railway Variables (do not commit real secrets):

- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server only)
- `GEMINI_API_KEY` (server only)
- `GEMINI_MODEL` (default `gemini-2.5-flash-lite`)
- `CRON_SECRET` (long random secret)
- `RESEND_API_KEY` (reserved for the later newsletter/daily digest feature)

## Connect Supabase

1. Create a Supabase project.
2. In SQL Editor, run `supabase/schema.sql`.
3. Run `supabase/seed.sql`.
4. In Authentication → Users → Add User, create your first administrator using your own email and a strong password.
5. Edit `supabase/admin-setup.sql`, replace `YOUR_ADMIN_EMAIL_HERE` with the exact email, and run it. This creates the `super_admin` profile role for the Auth user.
6. Add Supabase URL, anon/publishable key and service role key to Railway Variables.
7. Redeploy. The `/backoffice` login checks Supabase Auth and the `profiles.role` record. Without Supabase variables the local dashboard preview remains accessible for evaluation.
8. To import the 18 bundled articles and starter categories/sources into Supabase, run `npm run seed` in an environment where the Supabase URL and service role key are set.

## Gemini rewriting

The server-only implementation is `src/lib/ai/rewrite-article.ts`. It calls Gemini using `GEMINI_API_KEY` and `GEMINI_MODEL`, asks for simple everyday English, a factual headline, subtitle, structured article HTML, SEO metadata and an exactly eight-word excerpt. It validates required fields and excerpt word count before returning. The cron processor publishes only after successful processing.

## RSS fetching and publishing

Starter source registry is in `src/data/rss-sources.ts`; database records are in `public.rss_sources`. Sources are seeded with `content_rewrite_allowed=false` and `image_reuse_allowed=false`. Before automatic republishing, an administrator must confirm the publisher's terms and permission in the source record. This prevents treating a public RSS feed as automatic permission to republish full articles or images. The cron route reads enabled, permission-confirmed sources from Supabase, checks source URLs for duplicates, extracts article text, calls Gemini and publishes successful rewrites. If processing fails, it does not publish the article.

The route is `GET /api/cron/fetch` and requires `Authorization: Bearer $CRON_SECRET`. In Railway, create a Railway Cron service or scheduled job that calls this URL every hour. Example command:

```bash
curl -fsS -H "Authorization: Bearer $CRON_SECRET" "$NEXT_PUBLIC_SITE_URL/api/cron/fetch"
```

Set the cron schedule to `0 * * * *`. Railway cron scheduling is configured in the Railway service settings, not by the Next.js application.

## Images and WebP

`src/lib/image-optimizer.ts` downloads HTTPS images only when the RSS source's `image_reuse_allowed` flag is true, limits source size, resizes to a maximum 1200×675, converts to WebP at quality 80 and uploads to the public `nloaded-media` Supabase Storage bucket. Storage is not unlimited; WebP reduces size but does not remove Supabase storage costs. Do not import images unless the publisher grants reuse rights. The bundled sample article images are remote Unsplash image URLs and can be replaced with licensed/local assets before production.

## Ads

The public layout reserves header, left/right sidebar and below-Top-Stories ad spaces. The admin Ads section describes AdSense and custom placements. The current scaffold displays visual placeholders; live AdSense script injection and full custom-campaign CRUD still need to be completed before production. Do not paste arbitrary third-party scripts without validation and consent/security review.

## Production checklist / limitations

- Verify every RSS feed endpoint and its terms before enabling it. Some publishers may block bots, change feeds or not provide full article text.
- The initial dashboard modules and settings screens are UI scaffolds; article, ad, user, homepage and settings CRUD endpoints need their production implementation and role checks before public launch.
- The seed articles are editorial sample content. Replace them with fact-checked current reporting before representing them as current news.
- Add monitoring, backups, rate limits, image cleanup, privacy/consent controls and email subscription handling before launch.

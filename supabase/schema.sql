-- Nloaded Media initial Supabase schema. Run once in Supabase SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.profiles (
 user_id uuid primary key references auth.users(id) on delete cascade,
 full_name text not null default '', email text, role text not null default 'author' check (role in ('super_admin','admin','editor','author')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.categories (
 id uuid primary key default gen_random_uuid(), name text not null unique, slug text not null unique, icon text, sort_order int not null default 0, created_at timestamptz not null default now()
);
create table if not exists public.articles (
 id uuid primary key default gen_random_uuid(), slug text not null unique, title text not null, subtitle text not null default '', excerpt text not null default '',
 body_html text not null default '', category text not null, author text not null default 'Nloaded Editorial', status text not null default 'published' check(status in ('draft','published','scheduled','archived')),
 published_at timestamptz, image_url text, image_rights_confirmed boolean not null default false, source_name text, source_url text unique,
 seo_title text, seo_description text, is_featured boolean not null default false, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists articles_status_published_idx on public.articles(status,published_at desc);
create index if not exists articles_category_idx on public.articles(category);
create table if not exists public.rss_sources (
 id uuid primary key default gen_random_uuid(), name text not null, url text not null unique, category text not null,
 enabled boolean not null default false, content_rewrite_allowed boolean not null default false, image_reuse_allowed boolean not null default false,
 fetch_interval_minutes int not null default 60, last_fetched_at timestamptz, last_status text, created_at timestamptz not null default now()
);
create table if not exists public.advertisements (
 id uuid primary key default gen_random_uuid(), name text not null, placement text not null, kind text not null check(kind in ('adsense','custom')),
 active boolean not null default false, image_url text, target_url text, ad_code text, starts_at timestamptz, ends_at timestamptz, created_at timestamptz not null default now()
);
create table if not exists public.site_settings (
 key text primary key, value jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now()
);
create table if not exists public.activity_logs (
 id uuid primary key default gen_random_uuid(), actor uuid references auth.users(id), action text not null, details jsonb not null default '{}'::jsonb, created_at timestamptz not null default now()
);
create table if not exists public.media_assets (
 id uuid primary key default gen_random_uuid(), storage_path text not null unique, public_url text not null, mime_type text not null default 'image/webp', size_bytes bigint, source_url text, rights_confirmed boolean not null default false, created_at timestamptz not null default now()
);
create table if not exists public.homepage_slots (
 id uuid primary key default gen_random_uuid(), slot text not null, article_id uuid references public.articles(id) on delete cascade, position int not null default 0, unique(slot,position)
);
create or replace function public.current_user_role() returns text language sql stable security definer set search_path=public as $$ select role from public.profiles where user_id=auth.uid() $$;
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path=public as $$ select coalesce(public.current_user_role() in ('super_admin','admin'),false) $$;
alter table public.profiles enable row level security; alter table public.categories enable row level security; alter table public.articles enable row level security; alter table public.rss_sources enable row level security; alter table public.advertisements enable row level security; alter table public.site_settings enable row level security; alter table public.activity_logs enable row level security; alter table public.media_assets enable row level security; alter table public.homepage_slots enable row level security;
create policy "profiles read own or admin" on public.profiles for select using (auth.uid()=user_id or public.is_admin());
create policy "admins manage profiles" on public.profiles for all using (public.is_admin()) with check (public.is_admin());
create policy "public read categories" on public.categories for select using (true);
create policy "admins manage categories" on public.categories for all using (public.is_admin()) with check (public.is_admin());
create policy "public read published articles" on public.articles for select using (status='published' or public.is_admin() or auth.uid() is not null and public.current_user_role() in ('editor','author'));
create policy "staff manage articles" on public.articles for all using (auth.uid() is not null and public.current_user_role() in ('super_admin','admin','editor','author')) with check (auth.uid() is not null and public.current_user_role() in ('super_admin','admin','editor','author'));
create policy "admins manage rss" on public.rss_sources for all using (public.is_admin()) with check (public.is_admin());
create policy "public read active ads" on public.advertisements for select using (active=true);
create policy "admins manage ads" on public.advertisements for all using (public.is_admin()) with check (public.is_admin());
create policy "public read settings" on public.site_settings for select using (true);
create policy "admins manage settings" on public.site_settings for all using (public.is_admin()) with check (public.is_admin());
create policy "admins manage logs" on public.activity_logs for all using (public.is_admin()) with check (public.is_admin());
create policy "public read media metadata" on public.media_assets for select using (true);
create policy "admins manage media metadata" on public.media_assets for all using (public.is_admin()) with check (public.is_admin());
create policy "public read homepage slots" on public.homepage_slots for select using (true);
create policy "admins manage homepage slots" on public.homepage_slots for all using (public.is_admin()) with check (public.is_admin());
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('nloaded-media','nloaded-media',true,12582912,array['image/webp','image/jpeg','image/png']) on conflict(id) do nothing;

-- Public article comments. New comments remain pending until moderated by an editor.
create table if not exists public.comments (
 id uuid primary key default gen_random_uuid(),
 article_slug text not null references public.articles(slug) on delete cascade,
 name text not null check (char_length(name) between 1 and 70),
 comment text not null check (char_length(comment) between 3 and 2000),
 status text not null default 'pending' check (status in ('pending','approved','rejected')),
 created_at timestamptz not null default now()
);
create index if not exists comments_article_status_idx on public.comments(article_slug,status,created_at desc);
alter table public.comments enable row level security;
create policy "public read approved comments" on public.comments for select using (status = 'approved');
create policy "admins moderate comments" on public.comments for all using (public.is_admin()) with check (public.is_admin());

-- Backoffice lifecycle fields and editable static pages.
alter table public.profiles add column if not exists email text;
alter table public.articles add column if not exists deleted_at timestamptz;
create index if not exists articles_deleted_at_idx on public.articles(deleted_at);
create table if not exists public.site_pages (
 id uuid primary key default gen_random_uuid(), title text not null, slug text not null unique,
 body_html text not null default '', status text not null default 'draft' check(status in ('draft','published')),
 seo_title text, seo_description text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.site_pages enable row level security;
create policy "public read published pages" on public.site_pages for select using(status='published');
create policy "admins manage pages" on public.site_pages for all using(public.is_admin()) with check(public.is_admin());

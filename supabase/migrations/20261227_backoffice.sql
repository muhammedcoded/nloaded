-- Run this migration in Supabase SQL Editor before deploying the upgraded backoffice.
alter table public.profiles add column if not exists email text;
alter table public.articles add column if not exists deleted_at timestamptz;
create index if not exists articles_deleted_at_idx on public.articles(deleted_at);
create table if not exists public.site_pages (
 id uuid primary key default gen_random_uuid(), title text not null, slug text not null unique,
 body_html text not null default '', status text not null default 'draft' check(status in ('draft','published')),
 seo_title text, seo_description text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.site_pages enable row level security;
drop policy if exists "public read published pages" on public.site_pages;
create policy "public read published pages" on public.site_pages for select using(status='published');
drop policy if exists "admins manage pages" on public.site_pages;
create policy "admins manage pages" on public.site_pages for all using(public.is_admin()) with check(public.is_admin());

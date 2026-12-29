-- Nloaded backoffice authentication and content-management repair.
-- Safe to run more than once. Run in Supabase SQL Editor.

create extension if not exists pgcrypto;

alter table public.profiles enable row level security;
alter table public.articles add column if not exists deleted_at timestamptz;
alter table public.profiles add column if not exists email text;

create or replace function public.current_user_role()
returns text language sql stable security definer set search_path = public
as $$ select role from public.profiles where user_id = auth.uid() limit 1 $$;

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select coalesce(public.current_user_role() in ('super_admin','admin'), false) $$;

grant select on public.profiles to authenticated;

drop policy if exists "profiles read own or admin" on public.profiles;
create policy "profiles read own or admin" on public.profiles
for select to authenticated
using (auth.uid() = user_id or public.is_admin());

drop policy if exists "admins manage profiles" on public.profiles;
create policy "admins manage profiles" on public.profiles
for all to authenticated
using (public.is_admin()) with check (public.is_admin());

create index if not exists articles_deleted_at_idx on public.articles(deleted_at);

create table if not exists public.site_pages (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  body_html text not null default '',
  status text not null default 'draft' check (status in ('draft','published')),
  seo_title text,
  seo_description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.site_pages enable row level security;
drop policy if exists "public read published pages" on public.site_pages;
create policy "public read published pages" on public.site_pages
for select using (status = 'published');
drop policy if exists "admins manage pages" on public.site_pages;
create policy "admins manage pages" on public.site_pages
for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Confirm that the existing Auth user is linked to a role-bearing profile.
-- This migration does not create users or promote anyone automatically.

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
drop policy if exists "public read approved comments" on public.comments;
create policy "public read approved comments" on public.comments for select using (status = 'approved');
drop policy if exists "admins moderate comments" on public.comments;
create policy "admins moderate comments" on public.comments for all to authenticated using (public.is_admin()) with check (public.is_admin());

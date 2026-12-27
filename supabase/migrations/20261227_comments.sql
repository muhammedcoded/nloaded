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
create policy "admins moderate comments" on public.comments for all using (public.is_admin()) with check (public.is_admin());

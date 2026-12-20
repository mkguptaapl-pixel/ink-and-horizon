-- ORVANIA PUBLISHING: initial schema for Basic Admin
-- Run this whole file in Supabase SQL Editor.
-- Then create your first Auth user and add that user's UUID to admin_users (instructions in ADMIN-SETUP.md).

create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'admin' check (role in ('admin','editor')),
  created_at timestamptz not null default now()
);

create table if not exists public.authors (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 140),
  bio text check (bio is null or char_length(bio) <= 2000),
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 180),
  author_id uuid references public.authors(id) on delete set null,
  genre text check (genre is null or char_length(genre) <= 80),
  status text not null default 'draft' check (status in ('draft','published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists books_status_idx on public.books(status);
create index if not exists books_author_id_idx on public.books(author_id);

-- Keep privileged helpers outside the exposed Data API schemas.
create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.is_orvania_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
      and role in ('admin', 'editor')
  );
$$;

create or replace function private.is_orvania_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function private.is_orvania_admin() from public, anon, authenticated;
revoke all on function private.is_orvania_owner() from public, anon, authenticated;
grant execute on function private.is_orvania_admin() to authenticated;
grant execute on function private.is_orvania_owner() to authenticated;

alter table public.admin_users enable row level security;
alter table public.authors enable row level security;
alter table public.books enable row level security;

drop policy if exists "Admin can read own admin grant" on public.admin_users;
create policy "Admin can read own admin grant"
on public.admin_users for select to authenticated
using (user_id = (select auth.uid()));

drop policy if exists "Public can read visible authors" on public.authors;
create policy "Public can read visible authors"
on public.authors for select to anon, authenticated
using (is_public = true);

drop policy if exists "Admins can read all authors" on public.authors;
create policy "Admins can read all authors"
on public.authors for select to authenticated
using ((select private.is_orvania_admin()));

drop policy if exists "Admins can insert authors" on public.authors;
create policy "Admins can insert authors"
on public.authors for insert to authenticated
with check ((select private.is_orvania_admin()));

drop policy if exists "Admins can update authors" on public.authors;
create policy "Admins can update authors"
on public.authors for update to authenticated
using ((select private.is_orvania_admin()))
with check ((select private.is_orvania_admin()));

drop policy if exists "Admins can delete authors" on public.authors;
create policy "Admins can delete authors"
on public.authors for delete to authenticated
using ((select private.is_orvania_owner()));

drop policy if exists "Public can read published books" on public.books;
create policy "Public can read published books"
on public.books for select to anon, authenticated
using (status = 'published');

drop policy if exists "Admins can read all books" on public.books;
create policy "Admins can read all books"
on public.books for select to authenticated
using ((select private.is_orvania_admin()));

drop policy if exists "Admins can insert books" on public.books;
create policy "Admins can insert books"
on public.books for insert to authenticated
with check ((select private.is_orvania_admin()));

drop policy if exists "Admins can update books" on public.books;
create policy "Admins can update books"
on public.books for update to authenticated
using ((select private.is_orvania_admin()))
with check ((select private.is_orvania_admin()));

drop policy if exists "Admins can delete books" on public.books;
create policy "Admins can delete books"
on public.books for delete to authenticated
using ((select private.is_orvania_owner()));

revoke all on table public.admin_users, public.authors, public.books from anon, authenticated;
grant select on public.authors, public.books to anon, authenticated;
grant select on public.admin_users to authenticated;
grant insert, update, delete on public.authors, public.books to authenticated;

-- No self-service insert policy exists for admin_users.
-- Grant admin access manually in the SQL Editor after creating an Auth user:
-- insert into public.admin_users (user_id, role)
-- select id, 'admin' from auth.users where email = 'YOUR_ADMIN_EMAIL';

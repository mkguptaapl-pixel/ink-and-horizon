-- ORVANIA Phase 2 / Slice A
-- Additive migration draft. Review and test in a NON-PRODUCTION Supabase project first.
-- This file is not applied automatically and must not be run in production without owner approval.

begin;

create table if not exists public.author_accounts (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users(id) on delete cascade,
  author_id uuid not null unique references public.authors(id) on delete cascade,
  account_status text not null default 'invited'
    check (account_status in ('invited', 'active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists author_accounts_author_id_idx
  on public.author_accounts(author_id);

-- Harden the existing Admin/Editor helper before relying on it from new policies.
-- The empty search_path prevents object-shadowing in this SECURITY DEFINER function.
create or replace function public.is_orvania_admin()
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

revoke all on function public.is_orvania_admin() from public;
grant execute on function public.is_orvania_admin() to anon, authenticated;

create or replace function public.is_orvania_account_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_orvania_account_manager() from public;
grant execute on function public.is_orvania_account_manager() to authenticated;

-- Public catalogue policies need to know whether the caller is an active author
-- without granting anonymous visitors direct SELECT access to author_accounts.
create or replace function public.is_active_orvania_author()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.author_accounts aa
    where aa.auth_user_id = (select auth.uid())
      and aa.account_status = 'active'
  );
$$;

revoke all on function public.is_active_orvania_author() from public;
grant execute on function public.is_active_orvania_author() to anon, authenticated;

alter table public.author_accounts enable row level security;

drop policy if exists "Authors can read own account mapping" on public.author_accounts;
create policy "Authors can read own account mapping"
on public.author_accounts
for select
to authenticated
using (
  auth_user_id = (select auth.uid())
  or public.is_orvania_account_manager()
);

drop policy if exists "Admins can insert author account mappings" on public.author_accounts;
create policy "Admins can insert author account mappings"
on public.author_accounts
for insert
to authenticated
with check (public.is_orvania_account_manager());

drop policy if exists "Admins can update author account mappings" on public.author_accounts;
create policy "Admins can update author account mappings"
on public.author_accounts
for update
to authenticated
using (public.is_orvania_account_manager())
with check (public.is_orvania_account_manager());

drop policy if exists "Admins can delete author account mappings" on public.author_accounts;
create policy "Admins can delete author account mappings"
on public.author_accounts
for delete
to authenticated
using (public.is_orvania_account_manager());

-- Authors may read only the book rows attached to their active mapping.
-- This does not grant authors insert, update, or delete access to books.
-- Active author accounts should not receive every other author's published row
-- through the existing public-catalogue policy. Anonymous visitors and ordinary
-- signed-in readers retain published catalogue access.
drop policy if exists "Public can read published books" on public.books;
create policy "Public can read published books"
on public.books
for select
to anon, authenticated
using (
  (
    status = 'published'
    and not public.is_active_orvania_author()
  )
  or public.is_orvania_admin()
);

drop policy if exists "Authors can read own books" on public.books;
create policy "Authors can read own books"
on public.books
for select
to authenticated
using (
  exists (
    select 1
    from public.author_accounts aa
    where aa.auth_user_id = (select auth.uid())
      and aa.author_id = books.author_id
      and aa.account_status = 'active'
  )
);

-- Do not rely on project-wide default privileges for a private mapping table.
-- Remove inherited/default access first, then grant only the authenticated
-- operations that are still constrained by the row-level security policies.
revoke all on table public.author_accounts from public, anon, authenticated;
grant select, insert, update, delete on public.author_accounts to authenticated;

comment on table public.author_accounts is
  'Private mapping between one Supabase Auth user and one ORVANIA author profile. Mapping reads and writes are restricted to the mapped author and admin account managers under RLS; editors cannot enumerate or provision author accounts.';
comment on column public.author_accounts.account_status is
  'Only active mappings may enter the author workspace. invited and suspended accounts are denied.';

commit;

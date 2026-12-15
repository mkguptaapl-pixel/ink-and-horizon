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

alter table public.author_accounts enable row level security;

drop policy if exists "Authors can read own account mapping" on public.author_accounts;
create policy "Authors can read own account mapping"
on public.author_accounts
for select
to authenticated
using (
  auth_user_id = (select auth.uid())
  or public.is_orvania_admin()
);

drop policy if exists "Admins can insert author account mappings" on public.author_accounts;
create policy "Admins can insert author account mappings"
on public.author_accounts
for insert
to authenticated
with check (public.is_orvania_admin());

drop policy if exists "Admins can update author account mappings" on public.author_accounts;
create policy "Admins can update author account mappings"
on public.author_accounts
for update
to authenticated
using (public.is_orvania_admin())
with check (public.is_orvania_admin());

drop policy if exists "Admins can delete author account mappings" on public.author_accounts;
create policy "Admins can delete author account mappings"
on public.author_accounts
for delete
to authenticated
using (public.is_orvania_admin());

grant select on public.author_accounts to authenticated;
grant insert, update, delete on public.author_accounts to authenticated;

comment on table public.author_accounts is
  'Private mapping between one Supabase Auth user and one ORVANIA author profile. Mapping writes are admin-only under RLS.';
comment on column public.author_accounts.account_status is
  'Only active mappings may enter the author workspace. invited and suspended accounts are denied.';

commit;

-- ORVANIA PUBLISHING: author identity and private workspace access
-- Apply ONLY to the approved disposable Supabase project for validation first.
-- Matches the inspected existing author_accounts shape while also supporting
-- a clean install after the existing ORVANIA baseline schema.
-- Never run against production without a separate approved release review.

begin;

-- Create only when absent. Existing installations keep their current table,
-- primary key, unique constraints, foreign keys, status constraint and data.
create table if not exists public.author_accounts (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users(id) on delete cascade,
  author_id uuid not null unique references public.authors(id) on delete cascade,
  account_status text not null default 'invited'
    check (account_status in ('invited','active','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists author_accounts_author_id_idx
  on public.author_accounts(author_id);

-- Refuse an unknown pre-existing shape rather than silently rewriting it.
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='author_accounts'
      and column_name='id' and data_type='uuid'
  ) or not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='author_accounts'
      and column_name='auth_user_id' and data_type='uuid'
  ) or not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='author_accounts'
      and column_name='author_id' and data_type='uuid'
  ) or not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='author_accounts'
      and column_name='account_status' and data_type='text'
  ) then
    raise exception 'Existing author_accounts schema is not compatible; refusing automatic conversion.';
  end if;
end;
$$;

alter table public.author_accounts enable row level security;
alter table public.authors enable row level security;
alter table public.books enable row level security;

-- Authenticated users need table privileges for RLS-governed operations.
-- Row policies below restrict writes to account managers. No anon privileges.
-- This preserves the inspected project's existing administrator CRUD grants.
grant select, insert, update, delete on table public.author_accounts to authenticated;
revoke all on table public.author_accounts from anon;

-- Reuse the existing ORVANIA admin_users authority model. This is deliberately
-- admin-only (not editor) for author-account mapping administration.
create or replace function public.is_orvania_account_manager()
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

revoke all on function public.is_orvania_account_manager() from public, anon;
grant execute on function public.is_orvania_account_manager() to authenticated;

-- Add missing mapping policies without dropping/replacing existing policies.
do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname='public' and tablename='author_accounts'
      and policyname='Admins can insert author account mappings'
  ) then
    execute 'create policy "Admins can insert author account mappings"
      on public.author_accounts for insert to authenticated
      with check (public.is_orvania_account_manager())';
  end if;

  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname='public' and tablename='author_accounts'
      and policyname='Admins can update author account mappings'
  ) then
    execute 'create policy "Admins can update author account mappings"
      on public.author_accounts for update to authenticated
      using (public.is_orvania_account_manager())
      with check (public.is_orvania_account_manager())';
  end if;

  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname='public' and tablename='author_accounts'
      and policyname='Admins can delete author account mappings'
  ) then
    execute 'create policy "Admins can delete author account mappings"
      on public.author_accounts for delete to authenticated
      using (public.is_orvania_account_manager())';
  end if;

  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname='public' and tablename='author_accounts'
      and policyname='Authors can read own account mapping'
  ) and not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname='public' and tablename='author_accounts'
      and policyname='Authors can read their own account mapping'
  ) then
    execute 'create policy "Authors can read own account mapping"
      on public.author_accounts for select to authenticated
      using (auth_user_id = (select auth.uid())
        or public.is_orvania_account_manager())';
  end if;
end;
$$;

-- A signup creates a private author profile and its account mapping.
-- SECURITY DEFINER lets the trigger create rows without granting authors
-- direct INSERT access to author profiles or account mappings.
create or replace function public.create_orvania_author_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_author_id uuid;
begin
  if coalesce(new.raw_user_meta_data ->> 'account_type', '') <> 'author' then
    return new;
  end if;

  -- Safe retry behavior: do not create a duplicate profile for an existing map.
  if exists (
    select 1 from public.author_accounts aa
    where aa.auth_user_id = new.id
  ) then
    return new;
  end if;

  v_name := pg_catalog.left(
    pg_catalog.btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')),
    140
  );
  if v_name = '' then
    v_name := 'Author';
  end if;

  insert into public.authors (name, bio, is_public)
  values (v_name, null, false)
  returning id into v_author_id;

  insert into public.author_accounts (auth_user_id, author_id, account_status)
  values (new.id, v_author_id, 'active');

  return new;
end;
$$;

revoke all on function public.create_orvania_author_account()
  from public, anon, authenticated;

drop trigger if exists on_orvania_author_signup on auth.users;
create trigger on_orvania_author_signup
after insert on auth.users
for each row execute function public.create_orvania_author_account();

-- Existing public/admin author policies remain untouched. Add only the missing
-- policy that lets an active author read their own private author profile.
do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname='public' and tablename='authors'
      and policyname='Authors can read their own profile'
  ) then
    execute 'create policy "Authors can read their own profile"
      on public.authors for select to authenticated
      using (exists (
        select 1 from public.author_accounts aa
        where aa.auth_user_id = (select auth.uid())
          and aa.author_id = authors.id
          and aa.account_status = ''active''
      ))';
  end if;
end;
$$;

-- Keep the existing "Authors can read own books" policy. It already enforces
-- active ownership in the inspected database. For a clean baseline install,
-- add the equivalent read-only policy if it is not present.
do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname='public' and tablename='books'
      and policyname='Authors can read own books'
  ) and not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname='public' and tablename='books'
      and policyname='Authors can read their own books'
  ) then
    execute 'create policy "Authors can read own books"
      on public.books for select to authenticated
      using (exists (
        select 1 from public.author_accounts aa
        where aa.auth_user_id = (select auth.uid())
          and aa.author_id = books.author_id
          and aa.account_status = ''active''
      ))';
  end if;
end;
$$;

-- Author book access remains read-only. No author INSERT/UPDATE/DELETE policy
-- is added; manuscript submission and publication require a separate workflow.

commit;

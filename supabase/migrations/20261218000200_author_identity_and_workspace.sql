-- ORVANIA PUBLISHING: author identity and private workspace access
-- Apply ONLY to the approved disposable Supabase project for validation first.
-- Compatible with the existing ORVANIA schema: author_accounts already has
-- id as its primary key, unique auth_user_id and author_id, and the
-- invited/active/suspended account_status check.
-- Never run this migration against production without a separate approved review.

begin;

-- Do not recreate or reshape existing tables. Preserve current keys, foreign
-- keys, status constraint, indexes, RLS policies and administrator grants.
do $$
begin
  if to_regclass('public.author_accounts') is null then
    raise exception 'Expected existing public.author_accounts table; inspect and provision the baseline separately before this migration.';
  end if;
  if to_regclass('public.authors') is null or to_regclass('public.books') is null then
    raise exception 'Expected existing public.authors and public.books tables.';
  end if;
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
  ) then
    raise exception 'author_accounts does not match the inspected ORVANIA schema; refusing an automatic table conversion.';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_constraint
    where conrelid='public.author_accounts'::regclass
      and conname='author_accounts_account_status_check'
  ) then
    raise exception 'Expected existing author_accounts_account_status_check constraint.';
  end if;
end;
$$;

alter table public.author_accounts enable row level security;
alter table public.authors enable row level security;
alter table public.books enable row level security;

-- Existing policy "Authors can read own account mapping" already lets an
-- author read only their mapping and lets account managers read mappings.
-- Existing administrator INSERT/UPDATE/DELETE policies and grants are kept.
-- No grants are revoked or replaced by this migration.

-- A signup creates a private author profile and its account mapping.
-- SECURITY DEFINER allows the trigger to create these rows without granting
-- direct author INSERT access to authors or author_accounts.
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

  -- Safe retry behavior: never create a second profile for an existing mapping.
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

-- Trigger functions are invoked by PostgreSQL; clients do not need EXECUTE.
revoke all on function public.create_orvania_author_account()
  from public, anon, authenticated;

drop trigger if exists on_orvania_author_signup on auth.users;
create trigger on_orvania_author_signup
after insert on auth.users
for each row execute function public.create_orvania_author_account();

-- Existing public/admin author policies remain unchanged. Add only the missing
-- self-read policy so an active author can load their own private profile.
drop policy if exists "Authors can read their own profile" on public.authors;
create policy "Authors can read their own profile"
on public.authors for select to authenticated
using (
  exists (
    select 1
    from public.author_accounts aa
    where aa.auth_user_id = (select auth.uid())
      and aa.author_id = authors.id
      and aa.account_status = 'active'
  )
);

-- Preserve the existing "Authors can read own books" policy. It already
-- enforces active author ownership in the inspected database. No author
-- write policy is added: book submission/publishing remains staff-reviewed.

commit;

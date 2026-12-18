-- ORVANIA PUBLISHING: author identity and private workspace access
-- Apply ONLY to the approved disposable Supabase project for validation first.
-- Never run this migration against production without an explicit release review.

begin;

create table if not exists public.author_accounts (
  auth_user_id uuid primary key references auth.users(id) on delete cascade,
  author_id uuid not null unique references public.authors(id) on delete restrict,
  account_status text not null default 'active'
    check (account_status in ('active','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists author_accounts_author_id_idx
  on public.author_accounts(author_id);

alter table public.author_accounts enable row level security;
revoke all on table public.author_accounts from public, anon, authenticated;
grant select on table public.author_accounts to authenticated;

create or replace function public.is_orvania_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $owner$
  select exists (
    select 1 from public.admin_users
    where user_id = (select auth.uid())
      and role = 'admin'
  );
$owner$;

revoke all on function public.is_orvania_owner() from public, anon;
grant execute on function public.is_orvania_owner() to authenticated;

drop policy if exists "Authors can read their own account mapping" on public.author_accounts;
create policy "Authors can read their own account mapping"
on public.author_accounts for select to authenticated
using (auth_user_id = (select auth.uid()) or public.is_orvania_owner());

-- A signup creates a private author profile and its account mapping.
-- User-controlled metadata is bounded and never grants staff privileges.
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
  -- Only the public author-registration flow creates author workspaces.
  -- Admin/editor Auth users remain staff identities unless explicitly registered as authors.
  if coalesce(new.raw_user_meta_data ->> 'account_type', '') <> 'author' then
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

-- An author may read only their own private profile. Existing public/admin
-- policies remain in force; public catalogue visibility is unchanged.
drop policy if exists "Authors can read their own profile" on public.authors;
create policy "Authors can read their own profile"
on public.authors for select to authenticated
using (
  exists (
    select 1 from public.author_accounts aa
    where aa.auth_user_id = (select auth.uid())
      and aa.author_id = authors.id
      and aa.account_status = 'active'
  )
);

-- Authors can read their own books and manage only books linked to their
-- active author profile. Admin/editor policies already present remain in force.
drop policy if exists "Authors can read their own books" on public.books;
create policy "Authors can read their own books"
on public.books for select to authenticated
using (
  exists (
    select 1 from public.author_accounts aa
    where aa.auth_user_id = (select auth.uid())
      and aa.author_id = books.author_id
      and aa.account_status = 'active'
  )
);

drop policy if exists "Authors can create their own books" on public.books;
create policy "Authors can create their own books"
on public.books for insert to authenticated
with check (
  exists (
    select 1 from public.author_accounts aa
    where aa.auth_user_id = (select auth.uid())
      and aa.author_id = books.author_id
      and aa.account_status = 'active'
  )
);

drop policy if exists "Authors can update their own books" on public.books;
create policy "Authors can update their own books"
on public.books for update to authenticated
using (
  exists (
    select 1 from public.author_accounts aa
    where aa.auth_user_id = (select auth.uid())
      and aa.author_id = books.author_id
      and aa.account_status = 'active'
  )
)
with check (
  exists (
    select 1 from public.author_accounts aa
    where aa.auth_user_id = (select auth.uid())
      and aa.author_id = books.author_id
      and aa.account_status = 'active'
  )
);

drop policy if exists "Authors can delete their own books" on public.books;
create policy "Authors can delete their own books"
on public.books for delete to authenticated
using (
  exists (
    select 1 from public.author_accounts aa
    where aa.auth_user_id = (select auth.uid())
      and aa.author_id = books.author_id
      and aa.account_status = 'active'
  )
);

commit;

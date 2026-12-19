-- Move staff authorization helpers out of the exposed public schema.
-- Anonymous catalogue reads remain available through role-specific policies;
-- anon no longer needs EXECUTE on any staff SECURITY DEFINER helper.
-- Apply after the baseline, author-account, manuscript-storage, legacy-lockdown,
-- and Admin-only catalogue DELETE migrations.

begin;

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create or replace function private.is_orvania_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $orvania_admin$
  select exists (
    select 1 from public.admin_users
    where user_id = (select auth.uid())
      and role in ('admin', 'editor')
  );
$orvania_admin$;

create or replace function private.is_orvania_admin_only()
returns boolean
language sql
stable
security definer
set search_path = ''
as $orvania_admin_only$
  select exists (
    select 1 from public.admin_users
    where user_id = (select auth.uid())
      and role = 'admin'
  );
$orvania_admin_only$;

create or replace function private.is_orvania_account_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $orvania_account_manager$
  select exists (
    select 1 from public.admin_users
    where user_id = (select auth.uid())
      and role = 'admin'
  );
$orvania_account_manager$;

revoke all on function private.is_orvania_admin() from public, anon, authenticated;
revoke all on function private.is_orvania_admin_only() from public, anon, authenticated;
revoke all on function private.is_orvania_account_manager() from public, anon, authenticated;
grant execute on function private.is_orvania_admin() to authenticated;
grant execute on function private.is_orvania_admin_only() to authenticated;
grant execute on function private.is_orvania_account_manager() to authenticated;

-- author_accounts: preserve self-read, but staff mapping operations are Admin-only.
drop policy if exists "Authors can read own account mapping" on public.author_accounts;
create policy "Authors can read own account mapping"
on public.author_accounts for select to authenticated
using (auth_user_id = (select auth.uid()) or private.is_orvania_account_manager());

drop policy if exists "Admins can insert author account mappings" on public.author_accounts;
create policy "Admins can insert author account mappings"
on public.author_accounts for insert to authenticated
with check (private.is_orvania_account_manager());

drop policy if exists "Admins can update author account mappings" on public.author_accounts;
create policy "Admins can update author account mappings"
on public.author_accounts for update to authenticated
using (private.is_orvania_account_manager())
with check (private.is_orvania_account_manager());

drop policy if exists "Admins can delete author account mappings" on public.author_accounts;
create policy "Admins can delete author account mappings"
on public.author_accounts for delete to authenticated
using (private.is_orvania_account_manager());

-- Anonymous reads no longer evaluate a staff helper.
drop policy if exists "Public can read visible authors" on public.authors;
create policy "Public can read visible authors"
on public.authors for select to anon
using (is_public = true);

create policy "Authenticated can read visible authors"
on public.authors for select to authenticated
using (is_public = true);

create policy "Admins and editors can read all authors"
on public.authors for select to authenticated
using (private.is_orvania_admin());

drop policy if exists "Admins can insert authors" on public.authors;
create policy "Admins can insert authors"
on public.authors for insert to authenticated
with check (private.is_orvania_admin());

drop policy if exists "Admins can update authors" on public.authors;
create policy "Admins can update authors"
on public.authors for update to authenticated
using (private.is_orvania_admin())
with check (private.is_orvania_admin());

drop policy if exists "Admins can delete authors" on public.authors;
create policy "Admins can delete authors"
on public.authors for delete to authenticated
using (private.is_orvania_admin_only());

drop policy if exists "Only Admin may delete authors" on public.authors;
create policy "Only Admin may delete authors"
on public.authors as restrictive for delete to authenticated
using (private.is_orvania_admin_only());

-- Anonymous reads no longer evaluate a staff helper.
drop policy if exists "Public can read published books" on public.books;
create policy "Public can read published books"
on public.books for select to anon
using (status = 'published');

create policy "Authenticated can read published books"
on public.books for select to authenticated
using (status = 'published');

drop policy if exists "Admins and editors can read all books" on public.books;
create policy "Admins and editors can read all books"
on public.books for select to authenticated
using (private.is_orvania_admin());

drop policy if exists "Admins can insert books" on public.books;
create policy "Admins can insert books"
on public.books for insert to authenticated
with check (private.is_orvania_admin());

drop policy if exists "Admins can update books" on public.books;
create policy "Admins can update books"
on public.books for update to authenticated
using (private.is_orvania_admin())
with check (private.is_orvania_admin());

drop policy if exists "Admins can delete books" on public.books;
create policy "Admins can delete books"
on public.books for delete to authenticated
using (private.is_orvania_admin_only());

drop policy if exists "Only Admin may delete books" on public.books;
create policy "Only Admin may delete books"
on public.books as restrictive for delete to authenticated
using (private.is_orvania_admin_only());

-- Remove the public-schema helper entry points only after every policy has moved.
drop function public.is_orvania_admin();
drop function public.is_orvania_admin_only();
drop function public.is_orvania_account_manager();

comment on schema private is
  'Non-public ORVANIA authorization helpers. Do not add this schema to PostgREST exposed schemas.';

commit;

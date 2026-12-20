-- ORVANIA: harden existing admin helper functions.
-- REVIEW ONLY: do not run against production until the owner approves a maintenance window.
-- Verify that the "private" schema is NOT listed among Supabase Exposed schemas before applying.
-- This script changes function locations, RLS policies and grants; it does not alter table data.

begin;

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

-- Public reads are deliberately separated from privileged reads.
drop policy if exists "Public can read visible authors" on public.authors;
drop policy if exists "Admins can read all authors" on public.authors;
create policy "Public can read visible authors"
on public.authors for select to anon, authenticated
using (is_public = true);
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
drop policy if exists "Admins can read all books" on public.books;
create policy "Public can read published books"
on public.books for select to anon, authenticated
using (status = 'published');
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

-- The old public functions are no longer used by the policies.
-- Revoke direct Data API execution rather than leaving RPC endpoints exposed.
revoke all on function public.is_orvania_admin() from public, anon, authenticated;
revoke all on function public.is_orvania_owner() from public, anon, authenticated;

-- Explicit least-privilege table grants; RLS remains the row-level boundary.
revoke all on table public.admin_users, public.authors, public.books from anon, authenticated;
grant select on public.authors, public.books to anon, authenticated;
grant select on public.admin_users to authenticated;
grant insert, update, delete on public.authors, public.books to authenticated;

commit;

-- After an approved apply, verify:
-- 1. Supabase Security Advisor no longer reports anon/authenticated execution
--    for public.is_orvania_admin() or public.is_orvania_owner().
-- 2. Anonymous users can read only public authors and published books.
-- 3. An authenticated admin/editor can perform only the intended operations.
-- 4. A normal authenticated user cannot read or change private catalogue rows.
-- 5. A user cannot read or alter another user's admin grant.

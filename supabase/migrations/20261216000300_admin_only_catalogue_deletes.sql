-- ORVANIA security correction: only Admin may delete catalogue rows.
-- Apply after the initial supabase-schema.sql has been installed.
-- Safe to re-run; does not alter or delete existing data.

create or replace function public.is_orvania_admin_only()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_orvania_admin_only() from public, anon;
grant execute on function public.is_orvania_admin_only() to authenticated;

drop policy if exists "Admins can delete authors" on public.authors;
create policy "Admins can delete authors"
on public.authors for delete to authenticated
using (public.is_orvania_admin_only());

drop policy if exists "Admins can delete books" on public.books;
create policy "Admins can delete books"
on public.books for delete to authenticated
using (public.is_orvania_admin_only());

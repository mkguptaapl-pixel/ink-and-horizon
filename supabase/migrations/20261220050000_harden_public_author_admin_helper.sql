-- Separate public author visibility from staff-only author visibility.
-- This removes anonymous EXECUTE access to the SECURITY DEFINER admin helper
-- without breaking public author catalogue reads or authenticated staff access.

begin;

drop policy if exists "Public can read visible authors" on public.authors;

create policy "Public can read visible authors"
on public.authors
for select
to anon, authenticated
using (is_public = true);

create policy "Admins can read all authors"
on public.authors
for select
to authenticated
using (public.is_orvania_admin());

revoke execute on function public.is_orvania_admin() from anon;

commit;

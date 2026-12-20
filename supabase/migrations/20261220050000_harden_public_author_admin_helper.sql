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

-- Keep the public book catalogue independent from the staff-only helper.
-- Signed-in staff retain access to private/draft books through a separate policy.
drop policy if exists "Public can read published books" on public.books;

create policy "Public can read published books"
on public.books
for select
to anon, authenticated
using (status = 'published');

create policy "Admins can read all books"
on public.books
for select
to authenticated
using (public.is_orvania_admin());

revoke execute on function public.is_orvania_admin() from anon;

commit;

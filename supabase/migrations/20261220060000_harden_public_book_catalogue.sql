-- Keep the public book catalogue independent from the staff-only admin helper.
-- This is a follow-up migration because the original helper-hardening migration
-- may already have been applied to the ORVANIA-IP-TEST project.

begin;

drop policy if exists "Public can read published books" on public.books;

create policy "Public can read published books"
on public.books
for select
to anon, authenticated
using (status = 'published');

 drop policy if exists "Admins can read all books" on public.books;
create policy "Admins can read all books"
on public.books
for select
to authenticated
using (public.is_orvania_admin());

commit;

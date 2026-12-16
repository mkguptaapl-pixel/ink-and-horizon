-- ORVANIA Admin Enquiry Inbox access.
-- Enquiry contact data is visible only to explicitly granted Admin users.
-- Editors, authors, anon and ordinary authenticated users receive no row access.
-- Status is the only column an Admin browser session may update.

begin;

grant select on table public.public_enquiries to authenticated;
grant update (status) on table public.public_enquiries to authenticated;

drop policy if exists "Only Admin may read public enquiries" on public.public_enquiries;
create policy "Only Admin may read public enquiries"
on public.public_enquiries
for select
to authenticated
using ((select public.is_orvania_admin_only()));

drop policy if exists "Only Admin may update public enquiry status" on public.public_enquiries;
create policy "Only Admin may update public enquiry status"
on public.public_enquiries
for update
to authenticated
using ((select public.is_orvania_admin_only()))
with check ((select public.is_orvania_admin_only()));

-- Restrictive policies prevent a future broad permissive policy from exposing
-- enquiry PII or permitting non-Admin status changes.
drop policy if exists "Enquiries readable by Admin only" on public.public_enquiries;
create policy "Enquiries readable by Admin only"
on public.public_enquiries
as restrictive
for select
to authenticated
using ((select public.is_orvania_admin_only()));

drop policy if exists "Enquiry status updates by Admin only" on public.public_enquiries;
create policy "Enquiry status updates by Admin only"
on public.public_enquiries
as restrictive
for update
to authenticated
using ((select public.is_orvania_admin_only()))
with check ((select public.is_orvania_admin_only()));

comment on policy "Only Admin may read public enquiries" on public.public_enquiries is
  'Author contact details and enquiry content are restricted to explicitly provisioned Admin users; Editors are excluded.';
comment on column public.public_enquiries.status is
  'Workflow status may be changed by Admin users only; all other enquiry fields are immutable to browser sessions.';

commit;

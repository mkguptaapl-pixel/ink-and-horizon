-- ORVANIA: disable all browser-role access to the legacy manuscript bucket.
-- Draft hardening migration. Apply only after reviewing in a disposable Supabase project.
-- This intentionally disables the old direct-upload path while the quarantine-first
-- server-authorized pipeline is built. It does not delete existing objects.
begin;

-- The original draft used ON CONFLICT DO NOTHING, which could leave a pre-existing
-- bucket public. Force the legacy bucket private so public URLs cannot bypass RLS.
update storage.buckets
set public = false
where id = 'orvania-manuscripts';

-- PostgreSQL permissive policies combine with OR. A restrictive policy adds an
-- AND condition, so even an unrelated broad permissive policy cannot grant access
-- to this legacy bucket for anon/authenticated clients.
drop policy if exists "ORVANIA block legacy manuscript client access" on storage.objects;
create policy "ORVANIA block legacy manuscript client access"
on storage.objects
as restrictive
for all
to anon, authenticated
using (bucket_id <> 'orvania-manuscripts')
with check (bucket_id <> 'orvania-manuscripts');

comment on policy "ORVANIA block legacy manuscript client access" on storage.objects is
  'Blocks all anon/authenticated client access to the legacy manuscript bucket; trusted server processing must use a separate reviewed quarantine/clean design.';

commit;

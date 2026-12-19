-- ORVANIA Phase 2: private quarantine and clean Storage buckets (DRAFT ONLY)
-- Apply only in an explicitly disposable project after independent review.
-- This creates private bucket metadata only. It does not authorize uploads,
-- create signed upload capabilities, deploy workers, or permit browser access.

begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  (
    'orvania-manuscript-quarantine',
    'orvania-manuscript-quarantine',
    false,
    52428800,
    array[
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.oasis.opendocument.text',
      'text/plain'
    ]
  ),
  (
    'orvania-manuscripts-clean',
    'orvania-manuscripts-clean',
    false,
    52428800,
    array[
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/vnd.oasis.opendocument.text',
      'text/plain'
    ]
  )
on conflict (id) do update
set
  name = excluded.name,
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Storage policies are permissive by default and combine with OR. This
-- restrictive policy adds a mandatory deny for browser roles even if a broad
-- permissive policy is installed elsewhere on storage.objects.
drop policy if exists "ORVANIA block manuscript quarantine and clean client access"
  on storage.objects;

create policy "ORVANIA block manuscript quarantine and clean client access"
on storage.objects
as restrictive
for all
to anon, authenticated
using (
  bucket_id not in (
    'orvania-manuscript-quarantine',
    'orvania-manuscripts-clean'
  )
)
with check (
  bucket_id not in (
    'orvania-manuscript-quarantine',
    'orvania-manuscripts-clean'
  )
);

comment on policy "ORVANIA block manuscript quarantine and clean client access"
on storage.objects is
  'Denies anon/authenticated access to both quarantine and clean manuscript buckets. Trusted server-side control plane and workers are not implemented by this draft migration.';

comment on table storage.buckets is
  'ORVANIA manuscript quarantine/clean bucket configuration is draft-only; bucket existence does not authorize upload, promotion, or download.';

commit;

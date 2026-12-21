-- ORVANIA private manuscript storage policies — review candidate only.
-- This candidate is applied only inside the disposable CI Supabase stack, where the
-- Storage service is enabled. It is not a production migration. The bucket name and
-- limits remain subject to review, and no trusted upload-finalization service exists.
-- No public bucket, public URL, client overwrite, or client delete is permitted.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'manuscripts-private',
  'manuscripts-private',
  false,
  52428800,
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword',
    'text/plain'
  ]
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Authors can upload reserved manuscript versions"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'manuscripts-private'
  and cardinality(storage.foldername(name)) = 3
  and exists (
    select 1
    from public.manuscript_versions as version
    join public.author_accounts as account
      on account.author_id = version.author_id
    where version.storage_path = storage.objects.name
      and version.project_id::text = (storage.foldername(name))[2]
      and version.id::text = (storage.foldername(name))[3]
      and version.upload_status = 'reserved'
      and account.auth_user_id = (select auth.uid())
      and account.account_status = 'active'
  )
);

create policy "Authors can read only finalized manuscript versions"
on storage.objects for select to authenticated
using (
  bucket_id = 'manuscripts-private'
  and cardinality(storage.foldername(name)) = 3
  and exists (
    select 1
    from public.manuscript_versions as version
    join public.author_accounts as account
      on account.author_id = version.author_id
    where version.storage_path = storage.objects.name
      and version.project_id::text = (storage.foldername(name))[2]
      and version.id::text = (storage.foldername(name))[3]
      and version.upload_status = 'stored'
      and account.auth_user_id = (select auth.uid())
      and account.account_status = 'active'
  )
);

-- Intentionally no UPDATE or DELETE policy: versions are immutable and retained.
-- A trusted server process must verify object existence/size/checksum, then use a
-- server-only privileged connection to change upload_status from reserved to stored.
-- Never expose a service_role/secret key to browser code. No malware scanning is
-- claimed; production upload must add a scanning/quarantine process before acceptance.

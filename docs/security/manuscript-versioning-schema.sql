-- ORVANIA manuscript version metadata — isolated review candidate only.
-- This file is NOT a production migration and has not been applied to Supabase.
-- Storage object policies are separately documented in manuscript-storage-policies.sql.
-- Manuscript bytes remain outside Postgres in a private storage bucket.

create table public.manuscript_versions (
  id uuid primary key,
  project_id uuid not null references public.manuscript_projects(id) on delete restrict,
  author_id uuid not null references public.authors(id) on delete restrict,
  version_number integer not null check (version_number between 1 and 10000),
  original_filename text not null
    check (char_length(original_filename) between 1 and 255),
  content_type text not null
    check (content_type in (
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
      'text/plain'
    )),
  byte_size bigint not null check (byte_size between 1 and 52428800),
  storage_path text not null unique
    check (char_length(storage_path) between 1 and 1024),
  sha256 text
    check (sha256 is null or sha256 ~ '^[0-9a-f]{64}$'),
  upload_status text not null default 'reserved'
    check (upload_status in ('reserved', 'stored', 'rejected')),
  created_at timestamptz not null default now(),
  constraint manuscript_versions_project_version_unique unique (project_id, version_number)
);

comment on table public.manuscript_versions is
  'Append-only metadata for private manuscript revisions. File bytes are stored separately; this table does not prove upload completion.';
comment on column public.manuscript_versions.storage_path is
  'Server-generated private object path: auth-user UUID/project UUID/version UUID/sanitized filename. Never accept a client-supplied path.';
comment on column public.manuscript_versions.sha256 is
  'Optional server-computed SHA-256 digest; clients must not be trusted to attest file integrity.';

create index manuscript_versions_author_project_idx
  on public.manuscript_versions (author_id, project_id, created_at desc);

alter table public.manuscript_versions enable row level security;
revoke all on table public.manuscript_versions from anon, authenticated;
grant select on public.manuscript_versions to authenticated;
grant insert (id, project_id, author_id, version_number, original_filename, content_type, byte_size, storage_path)
  on public.manuscript_versions to authenticated;
grant all on public.manuscript_versions to service_role;

create policy "Authors can read their own manuscript versions"
  on public.manuscript_versions
  for select to authenticated
  using (
    exists (
      select 1 from public.author_accounts as account
      where account.author_id = manuscript_versions.author_id
        and account.auth_user_id = (select auth.uid())
        and account.account_status = 'active'
    )
  );

create policy "Authors can reserve versions for their own draft projects"
  on public.manuscript_versions
  for insert to authenticated
  with check (
    upload_status = 'reserved'
    and split_part(storage_path, '/', 1) = (select auth.uid())::text
    and split_part(storage_path, '/', 2) = project_id::text
    and split_part(storage_path, '/', 3) = id::text
    and exists (
      select 1
      from public.manuscript_projects as project
      join public.author_accounts as account
        on account.author_id = project.author_id
      where project.id = manuscript_versions.project_id
        and project.author_id = manuscript_versions.author_id
        and project.status = 'draft'
        and account.auth_user_id = (select auth.uid())
        and account.account_status = 'active'
    )
  );

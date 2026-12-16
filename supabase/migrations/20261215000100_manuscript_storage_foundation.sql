-- ORVANIA Phase 2 / Slice B-C
-- Draft additive migration: private manuscript project/version metadata and Storage bucket.
-- CRITICAL: NEVER APPLY THIS FILE BY ITSELF. It creates permissive author Storage
-- policies for the legacy bucket. The immediately following legacy-client-lockdown
-- migration is mandatory and must be applied in the same reviewed chain before any
-- browser client can access the project. Keep manuscript upload UI disabled.
-- Apply ONLY to a disposable/non-production Supabase project after reviewing the release checklist.
-- This migration is not applied automatically and does not modify existing author/book records.

begin;

create table if not exists public.manuscript_projects (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.authors(id) on delete restrict,
  title text not null check (char_length(title) between 1 and 180),
  language text not null default 'English' check (char_length(language) between 1 and 60),
  genre text check (genre is null or char_length(genre) <= 80),
  notes text check (notes is null or char_length(notes) <= 2000),
  status text not null default 'draft'
    check (status in ('draft', 'submitted', 'in_review', 'changes_requested', 'complete', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists manuscript_projects_author_updated_idx
  on public.manuscript_projects(author_id, updated_at desc);

create table if not exists public.manuscript_versions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.manuscript_projects(id) on delete restrict,
  version_number integer not null check (version_number > 0),
  storage_path text not null unique,
  original_filename text not null check (char_length(original_filename) between 1 and 255),
  media_type text not null check (media_type in (
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.oasis.opendocument.text',
    'application/rtf',
    'text/plain'
  )),
  byte_size bigint not null check (byte_size between 1 and 52428800),
  sha256 text check (sha256 is null or sha256 ~ '^[0-9a-f]{64}$'),
  uploaded_by uuid not null references auth.users(id) on delete restrict,
  uploaded_at timestamptz not null default now(),
  processing_status text not null default 'uploaded'
    check (processing_status in ('uploaded', 'quarantined', 'scanning', 'ready', 'rejected', 'failed')),
  constraint manuscript_versions_project_version_unique unique(project_id, version_number),
  constraint manuscript_versions_safe_extension check (
    lower(original_filename) ~ '\.(pdf|docx|odt|rtf|txt)$'
  )
);

create index if not exists manuscript_versions_project_uploaded_idx
  on public.manuscript_versions(project_id, uploaded_at desc);

create or replace function public.set_manuscript_project_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $orvania_trigger$
begin
  new.updated_at = now();
  return new;
end;
$orvania_trigger$;

drop trigger if exists manuscript_projects_set_updated_at on public.manuscript_projects;
create trigger manuscript_projects_set_updated_at
before update on public.manuscript_projects
for each row execute function public.set_manuscript_project_updated_at();

alter table public.manuscript_projects enable row level security;
alter table public.manuscript_versions enable row level security;

-- A project is visible only to the active account mapped to its author profile.
drop policy if exists "Authors can read own manuscript projects" on public.manuscript_projects;
create policy "Authors can read own manuscript projects"
on public.manuscript_projects for select to authenticated
using (exists (
  select 1 from public.author_accounts aa
  where aa.auth_user_id = (select auth.uid())
    and aa.author_id = manuscript_projects.author_id
    and aa.account_status = 'active'
));

drop policy if exists "Authors can create own manuscript projects" on public.manuscript_projects;
create policy "Authors can create own manuscript projects"
on public.manuscript_projects for insert to authenticated
with check (exists (
  select 1 from public.author_accounts aa
  where aa.auth_user_id = (select auth.uid())
    and aa.author_id = manuscript_projects.author_id
    and aa.account_status = 'active'
));

drop policy if exists "Authors can update own manuscript project details" on public.manuscript_projects;
create policy "Authors can update own manuscript project details"
on public.manuscript_projects for update to authenticated
using (exists (
  select 1 from public.author_accounts aa
  where aa.auth_user_id = (select auth.uid())
    and aa.author_id = manuscript_projects.author_id
    and aa.account_status = 'active'
))
with check (exists (
  select 1 from public.author_accounts aa
  where aa.auth_user_id = (select auth.uid())
    and aa.author_id = manuscript_projects.author_id
    and aa.account_status = 'active'
));

-- Version rows are append-only for authors. No author update/delete policy is created.
drop policy if exists "Authors can read own manuscript versions" on public.manuscript_versions;
create policy "Authors can read own manuscript versions"
on public.manuscript_versions for select to authenticated
using (exists (
  select 1
  from public.manuscript_projects mp
  join public.author_accounts aa on aa.author_id = mp.author_id
  where mp.id = manuscript_versions.project_id
    and aa.auth_user_id = (select auth.uid())
    and aa.account_status = 'active'
));

drop policy if exists "Authors can add own manuscript versions" on public.manuscript_versions;
create policy "Authors can add own manuscript versions"
on public.manuscript_versions for insert to authenticated
with check (
  uploaded_by = (select auth.uid())
  and storage_path like
    (select auth.uid())::text || '/' || project_id::text || '/' || id::text || '/original.%'
  and exists (
    select 1
    from public.manuscript_projects mp
    join public.author_accounts aa on aa.author_id = mp.author_id
    where mp.id = manuscript_versions.project_id
      and aa.auth_user_id = (select auth.uid())
      and aa.account_status = 'active'
  )
);

-- Do not inherit broad default table privileges. Authors can edit descriptive project
-- fields only; workflow status and version records are controlled by trusted services.
revoke all on table public.manuscript_projects from public, anon, authenticated;
revoke all on table public.manuscript_versions from public, anon, authenticated;
grant select on table public.manuscript_projects to authenticated;
grant insert(author_id, title, language, genre, notes) on table public.manuscript_projects to authenticated;
grant update(title, language, genre, notes) on table public.manuscript_projects to authenticated;
grant select on table public.manuscript_versions to authenticated;
grant insert(id, project_id, version_number, storage_path, original_filename, media_type, byte_size, uploaded_by)
  on table public.manuscript_versions to authenticated;

-- Private bucket. ON CONFLICT DO NOTHING intentionally avoids silently changing
-- an existing bucket's privacy/configuration; verify its settings before testing.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'orvania-manuscripts',
  'orvania-manuscripts',
  false,
  52428800,
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.oasis.opendocument.text',
    'application/rtf',
    'text/plain'
  ]
)
on conflict (id) do nothing;

-- Fail closed in THIS transaction: the later lockdown migration reasserts this
-- policy, but there must be no interval after this migration in which browser
-- roles can use the legacy bucket. Force private even if the bucket pre-existed.
update storage.buckets
set public = false
where id = 'orvania-manuscripts';

drop policy if exists "ORVANIA block legacy manuscript client access" on storage.objects;
create policy "ORVANIA block legacy manuscript client access"
on storage.objects
as restrictive
for all
to anon, authenticated
using (bucket_id <> 'orvania-manuscripts')
with check (bucket_id <> 'orvania-manuscripts');


-- Object path convention: {auth.uid()}/{project_uuid}/{version_uuid}/original.{ext}
-- Reads additionally require a matching version metadata row. Upload is allowed only
-- into a project owned by the active authenticated author. There is no public access.
drop policy if exists "Authors can read own manuscript objects" on storage.objects;
create policy "Authors can read own manuscript objects"
on storage.objects for select to authenticated
using (
  bucket_id = 'orvania-manuscripts'
  and array_length(storage.foldername(name), 1) = 3
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1
    from public.manuscript_projects mp
    join public.author_accounts aa on aa.author_id = mp.author_id
    join public.manuscript_versions mv
      on mv.project_id = mp.id and mv.storage_path = storage.objects.name
    where mp.id::text = (storage.foldername(name))[2]
      and mv.id::text = (storage.foldername(name))[3]
      and aa.auth_user_id = (select auth.uid())
      and aa.account_status = 'active'
  )
);

drop policy if exists "Authors can upload own manuscript objects" on storage.objects;
create policy "Authors can upload own manuscript objects"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'orvania-manuscripts'
  and array_length(storage.foldername(name), 1) = 3
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and (storage.filename(name)) ~ '^original\.(pdf|docx|odt|rtf|txt)$'
  and exists (
    select 1
    from public.manuscript_projects mp
    join public.author_accounts aa on aa.author_id = mp.author_id
    where mp.id::text = (storage.foldername(name))[2]
      and aa.auth_user_id = (select auth.uid())
      and aa.account_status = 'active'
  )
);

comment on table public.manuscript_projects is
  'Private author-owned manuscript projects. Ownership is resolved through active author_accounts mapping and auth.uid().';
comment on table public.manuscript_versions is
  'Append-only manuscript version metadata. Original objects are private and immutable to authors.';
comment on column public.manuscript_versions.processing_status is
  'Metadata status only; uploads must not be parsed until a separate malware scanning/quarantine service marks them ready.';

commit;

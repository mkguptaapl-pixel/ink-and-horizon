-- Isolated PostgreSQL fixture for the manuscript cross-row integrity migration.
-- This schema is disposable test data, not a Supabase production snapshot.
create schema auth;
create table auth.users (id uuid primary key);
create table public.author_accounts (
  id uuid primary key,
  auth_user_id uuid not null unique,
  author_id uuid not null unique
);
create table public.manuscript_projects (
  id uuid primary key,
  author_id uuid not null
);
create table public.manuscript_versions (
  id uuid primary key,
  project_id uuid not null references public.manuscript_projects(id)
);
create table public.manuscript_upload_sessions (
  id uuid primary key,
  project_id uuid not null references public.manuscript_projects(id),
  version_id uuid not null references public.manuscript_versions(id),
  owner_user_id uuid not null references auth.users(id),
  quarantine_object_key text not null unique,
  original_filename text not null,
  declared_media_type text not null,
  expected_byte_size bigint not null,
  session_status text not null default 'created',
  expires_at timestamptz not null,
  finalized_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (version_id)
);
create table public.manuscript_processing_events (
  id uuid primary key,
  project_id uuid not null,
  version_id uuid not null,
  upload_session_id uuid,
  actor_kind text not null,
  actor_ref text,
  event_type text not null,
  from_state text,
  to_state text,
  reason_code text,
  correlation_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create table public.manuscript_artifacts (
  id uuid primary key,
  project_id uuid not null,
  version_id uuid not null,
  artifact_kind text not null,
  storage_bucket text not null,
  storage_object_key text not null unique,
  media_type text not null,
  byte_size bigint not null,
  sha256_hex text not null,
  provenance jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create table public.manuscript_processing_jobs (
  id uuid primary key,
  version_id uuid not null,
  project_id uuid not null,
  job_type text not null,
  job_status text not null default 'queued',
  idempotency_key text not null unique,
  attempt_count integer not null default 0,
  max_attempts integer not null default 5,
  available_at timestamptz not null default now(),
  lease_owner text,
  lease_expires_at timestamptz,
  lease_generation bigint not null default 0,
  last_error_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

insert into auth.users values
('00000000-0000-4000-8000-000000000001'),
('00000000-0000-4000-8000-000000000002');
insert into public.author_accounts values
('10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001'),
('10000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000002');
insert into public.manuscript_projects values
('30000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001'),
('30000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000002');
insert into public.manuscript_versions values
('40000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001'),
('40000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000002'),
('40000000-0000-4000-8000-000000000003','30000000-0000-4000-8000-000000000001'),
('40000000-0000-4000-8000-000000000004','30000000-0000-4000-8000-000000000002');
insert into public.manuscript_upload_sessions
(id,project_id,version_id,owner_user_id,quarantine_object_key,original_filename,declared_media_type,expected_byte_size,expires_at)
values
('50000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001','quarantine/a/one/source.txt','draft.txt','text/plain',10,now()+interval '5 minutes');
insert into public.manuscript_processing_events
(id,project_id,version_id,upload_session_id,actor_kind,event_type)
values
('60000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000001','50000000-0000-4000-8000-000000000001','author','upload_created');
insert into public.manuscript_artifacts
(id,project_id,version_id,artifact_kind,storage_bucket,storage_object_key,media_type,byte_size,sha256_hex)
values
('70000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000001','clean_original','orvania-manuscripts-clean','clean/a/one.txt','text/plain',10,repeat('a',64));
insert into public.manuscript_processing_jobs
(id,version_id,project_id,job_type,idempotency_key)
values
('80000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000001','30000000-0000-4000-8000-000000000001','scan_validate','valid-job');

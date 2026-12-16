-- ORVANIA Phase 2: quarantine-first metadata schema (DRAFT ONLY)
-- This migration is intentionally NOT production-ready and must NOT be applied.
-- It creates metadata tables only. It does not create buckets, Storage policies,
-- API functions, worker credentials, queue consumers, or a ready/download path.
-- Prerequisite: the author-account and manuscript project/version draft migrations
-- have been independently reviewed and applied only to a disposable test project.
--
-- IMPORTANT: RLS is enabled with NO client policies and all client-role table
-- privileges are revoked. This is fail-closed scaffolding, not a working upload
-- implementation. A future control plane needs a reviewed least-privilege design.

begin;

create table if not exists public.manuscript_upload_sessions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.manuscript_projects(id) on delete restrict,
  version_id uuid not null references public.manuscript_versions(id) on delete restrict,
  owner_user_id uuid not null references auth.users(id) on delete restrict,
  quarantine_object_key text not null unique
    check (char_length(quarantine_object_key) between 1 and 512),
  original_filename text not null
    check (char_length(original_filename) between 1 and 255),
  declared_media_type text not null
    check (char_length(declared_media_type) between 1 and 160),
  expected_byte_size bigint not null
    check (expected_byte_size between 1 and 52428800),
  session_status text not null default 'created'
    check (session_status in (
      'created', 'upload_authorized', 'uploaded_untrusted',
      'finalized', 'expired', 'rejected', 'finalize_failed'
    )),
  expires_at timestamptz not null,
  finalized_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint manuscript_upload_sessions_version_unique unique (version_id),
  constraint manuscript_upload_sessions_finalize_consistency check (
    (session_status = 'finalized' and finalized_at is not null)
    or (session_status <> 'finalized' and finalized_at is null)
  )
);

create index if not exists manuscript_upload_sessions_owner_status_idx
  on public.manuscript_upload_sessions(owner_user_id, session_status, created_at desc);
create index if not exists manuscript_upload_sessions_expiry_idx
  on public.manuscript_upload_sessions(expires_at)
  where session_status in ('created', 'upload_authorized', 'uploaded_untrusted');

create table if not exists public.manuscript_processing_events (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.manuscript_projects(id) on delete restrict,
  version_id uuid not null references public.manuscript_versions(id) on delete restrict,
  upload_session_id uuid references public.manuscript_upload_sessions(id) on delete restrict,
  actor_kind text not null
    check (actor_kind in ('author', 'control_plane', 'scanner', 'validator', 'parser', 'operator', 'system')),
  actor_ref text check (actor_ref is null or char_length(actor_ref) <= 160),
  event_type text not null check (char_length(event_type) between 1 and 80),
  from_state text check (from_state is null or char_length(from_state) <= 48),
  to_state text check (to_state is null or char_length(to_state) <= 48),
  reason_code text check (reason_code is null or char_length(reason_code) <= 80),
  correlation_id uuid,
  details jsonb not null default '{}'::jsonb
    check (pg_column_size(details) <= 4096),
  created_at timestamptz not null default now()
);

create index if not exists manuscript_processing_events_version_idx
  on public.manuscript_processing_events(version_id, created_at desc);
create index if not exists manuscript_processing_events_correlation_idx
  on public.manuscript_processing_events(correlation_id)
  where correlation_id is not null;

create table if not exists public.manuscript_artifacts (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.manuscript_projects(id) on delete restrict,
  version_id uuid not null references public.manuscript_versions(id) on delete restrict,
  artifact_kind text not null
    check (artifact_kind in ('clean_original', 'extracted_text', 'scan_report', 'review_report')),
  storage_bucket text not null
    check (storage_bucket in ('orvania-manuscripts-clean')),
  storage_object_key text not null unique
    check (char_length(storage_object_key) between 1 and 512),
  media_type text not null check (char_length(media_type) between 1 and 160),
  byte_size bigint not null check (byte_size between 0 and 52428800),
  sha256_hex text not null check (sha256_hex ~ '^[0-9a-f]{64}$'),
  provenance jsonb not null default '{}'::jsonb
    check (pg_column_size(provenance) <= 4096),
  created_at timestamptz not null default now(),
  unique (version_id, artifact_kind, sha256_hex)
);

create index if not exists manuscript_artifacts_version_idx
  on public.manuscript_artifacts(version_id, created_at desc);

create table if not exists public.manuscript_processing_jobs (
  id uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.manuscript_versions(id) on delete restrict,
  project_id uuid not null references public.manuscript_projects(id) on delete restrict,
  job_type text not null check (job_type in ('scan_validate', 'extract', 'ai_review')),
  job_status text not null default 'queued'
    check (job_status in ('queued', 'leased', 'succeeded', 'retryable', 'dead_letter', 'cancelled')),
  idempotency_key text not null unique
    check (char_length(idempotency_key) between 1 and 200),
  attempt_count integer not null default 0 check (attempt_count between 0 and 20),
  max_attempts integer not null default 5 check (max_attempts between 1 and 20),
  available_at timestamptz not null default now(),
  lease_owner text check (lease_owner is null or char_length(lease_owner) <= 160),
  lease_expires_at timestamptz,
  lease_generation bigint not null default 0 check (lease_generation >= 0),
  last_error_code text check (last_error_code is null or char_length(last_error_code) <= 80),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz,
  constraint manuscript_jobs_lease_consistency check (
    (job_status = 'leased' and lease_owner is not null and lease_expires_at is not null)
    or (job_status <> 'leased' and lease_owner is null and lease_expires_at is null)
  ),
  constraint manuscript_jobs_completion_consistency check (
    (job_status = 'succeeded' and completed_at is not null)
    or (job_status <> 'succeeded' and completed_at is null)
  )
);

create index if not exists manuscript_processing_jobs_claim_idx
  on public.manuscript_processing_jobs(job_status, available_at, created_at)
  where job_status in ('queued', 'retryable');
create index if not exists manuscript_processing_jobs_lease_idx
  on public.manuscript_processing_jobs(lease_expires_at)
  where job_status = 'leased';
create index if not exists manuscript_processing_jobs_version_idx
  on public.manuscript_processing_jobs(version_id, created_at desc);

-- Fail closed for browser roles. No author/editor/admin client access is granted
-- until a reviewed control-plane and worker privilege model exists.
alter table public.manuscript_upload_sessions enable row level security;
alter table public.manuscript_processing_events enable row level security;
alter table public.manuscript_artifacts enable row level security;
alter table public.manuscript_processing_jobs enable row level security;

revoke all on table public.manuscript_upload_sessions from public, anon, authenticated;
revoke all on table public.manuscript_processing_events from public, anon, authenticated;
revoke all on table public.manuscript_artifacts from public, anon, authenticated;
revoke all on table public.manuscript_processing_jobs from public, anon, authenticated;

comment on table public.manuscript_upload_sessions is
  'Draft server-owned upload session metadata. No browser grants or policies; does not itself authorize Storage upload.';
comment on table public.manuscript_processing_events is
  'Draft append-only processing audit ledger. No browser grants or policies; application-level append-only enforcement remains to be implemented.';
comment on table public.manuscript_artifacts is
  'Draft metadata for private clean/derived artifacts. This table does not create or authorize a Storage bucket.';
comment on table public.manuscript_processing_jobs is
  'Draft durable job ledger schema. No claim/heartbeat/complete RPCs or worker grants are implemented.';

commit;

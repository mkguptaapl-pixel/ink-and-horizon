-- ORVANIA Phase 2: PostgreSQL job lease RPC draft (INERT / NO GRANTS)
-- Depends on 20261216_quarantine_first_metadata_draft.sql.
-- Functions are SECURITY DEFINER with fixed empty search_path and fully qualified
-- objects. EXECUTE is revoked from PUBLIC, anon and authenticated. No worker role
-- is granted access. This is deliberately not callable until the worker identity,
-- secret verification/gateway and least-privilege DB role have been independently
-- designed and tested in a disposable project.
--
-- Do NOT apply to production. No worker should call these functions yet.

begin;

create or replace function public.orvania_claim_manuscript_job(
  p_worker_id text,
  p_job_type text,
  p_lease_seconds integer default 90
)
returns table (
  job_id uuid,
  project_id uuid,
  version_id uuid,
  job_type text,
  attempt_count integer,
  lease_generation bigint,
  lease_expires_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_job public.manuscript_processing_jobs%rowtype;
begin
  if p_worker_id is null or char_length(p_worker_id) < 8 or char_length(p_worker_id) > 160
     or p_worker_id !~ '^[A-Za-z0-9._:-]+$' then
    raise exception 'invalid worker identity' using errcode = '22023';
  end if;

  if p_job_type is null or p_job_type not in ('scan_validate', 'extract', 'ai_review') then
    raise exception 'invalid job type' using errcode = '22023';
  end if;

  if p_lease_seconds is null or p_lease_seconds < 15 or p_lease_seconds > 300 then
    raise exception 'invalid lease duration' using errcode = '22023';
  end if;

  select j.* into v_job
  from public.manuscript_processing_jobs as j
  where j.job_type = p_job_type
    and j.attempt_count < j.max_attempts
    and (
      (j.job_status in ('queued', 'retryable') and j.available_at <= pg_catalog.now())
      or
      (j.job_status = 'leased' and j.lease_expires_at < pg_catalog.now())
    )
  order by j.available_at asc, j.created_at asc
  for update skip locked
  limit 1;

  if not found then
    return;
  end if;

  update public.manuscript_processing_jobs as j
  set job_status = 'leased',
      lease_owner = p_worker_id,
      lease_expires_at = pg_catalog.now() + pg_catalog.make_interval(secs => p_lease_seconds),
      lease_generation = j.lease_generation + 1,
      attempt_count = j.attempt_count + 1,
      updated_at = pg_catalog.now(),
      completed_at = null
  where j.id = v_job.id
  returning j.* into v_job;

  insert into public.manuscript_processing_events (
    project_id, version_id, actor_kind, actor_ref, event_type,
    from_state, to_state, reason_code, details
  ) values (
    v_job.project_id, v_job.version_id, 'system', p_worker_id,
    'job_leased', v_job.job_status, 'leased', 'worker_claim',
    pg_catalog.jsonb_build_object(
      'job_id', v_job.id,
      'job_type', v_job.job_type,
      'attempt', v_job.attempt_count,
      'lease_generation', v_job.lease_generation
    )
  );

  return query select v_job.id, v_job.project_id, v_job.version_id,
    v_job.job_type, v_job.attempt_count, v_job.lease_generation, v_job.lease_expires_at;
end;
$function$;

create or replace function public.orvania_renew_manuscript_job_lease(
  p_job_id uuid,
  p_worker_id text,
  p_lease_generation bigint,
  p_lease_seconds integer default 90
)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_expiry timestamptz;
begin
  if p_worker_id is null or char_length(p_worker_id) < 8 or char_length(p_worker_id) > 160
     or p_worker_id !~ '^[A-Za-z0-9._:-]+$'
     or p_lease_seconds is null or p_lease_seconds < 15 or p_lease_seconds > 300 then
    raise exception 'invalid lease request' using errcode = '22023';
  end if;

  update public.manuscript_processing_jobs as j
  set lease_expires_at = pg_catalog.now() + pg_catalog.make_interval(secs => p_lease_seconds),
      updated_at = pg_catalog.now()
  where j.id = p_job_id
    and j.job_status = 'leased'
    and j.lease_owner = p_worker_id
    and j.lease_generation = p_lease_generation
    and j.lease_expires_at > pg_catalog.now()
  returning j.lease_expires_at into v_expiry;

  if v_expiry is null then
    raise exception 'lease not owned or expired' using errcode = '55000';
  end if;

  return v_expiry;
end;
$function$;

create or replace function public.orvania_complete_manuscript_job(
  p_job_id uuid,
  p_worker_id text,
  p_lease_generation bigint
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_job public.manuscript_processing_jobs%rowtype;
begin
  update public.manuscript_processing_jobs as j
  set job_status = 'succeeded',
      lease_owner = null,
      lease_expires_at = null,
      completed_at = pg_catalog.now(),
      updated_at = pg_catalog.now()
  where j.id = p_job_id
    and j.job_status = 'leased'
    and j.lease_owner = p_worker_id
    and j.lease_generation = p_lease_generation
    and j.lease_expires_at > pg_catalog.now()
  returning j.* into v_job;

  if not found then
    raise exception 'lease not owned, expired or stale' using errcode = '55000';
  end if;

  insert into public.manuscript_processing_events (
    project_id, version_id, actor_kind, actor_ref, event_type,
    from_state, to_state, reason_code, details
  ) values (
    v_job.project_id, v_job.version_id, 'system', p_worker_id,
    'job_succeeded', 'leased', 'succeeded', 'worker_complete',
    pg_catalog.jsonb_build_object(
      'job_id', v_job.id,
      'attempt', v_job.attempt_count,
      'lease_generation', v_job.lease_generation
    )
  );

  return true;
end;
$function$;

create or replace function public.orvania_fail_manuscript_job(
  p_job_id uuid,
  p_worker_id text,
  p_lease_generation bigint,
  p_error_code text,
  p_retry_delay_seconds integer default 60
)
returns text
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_job public.manuscript_processing_jobs%rowtype;
  v_next_status text;
begin
  if p_error_code is null or char_length(p_error_code) < 1 or char_length(p_error_code) > 80
     or p_error_code !~ '^[a-z0-9_:-]+$' then
    raise exception 'invalid error code' using errcode = '22023';
  end if;
  if p_retry_delay_seconds is null or p_retry_delay_seconds < 1 or p_retry_delay_seconds > 86400 then
    raise exception 'invalid retry delay' using errcode = '22023';
  end if;

  select j.* into v_job
  from public.manuscript_processing_jobs as j
  where j.id = p_job_id
    and j.job_status = 'leased'
    and j.lease_owner = p_worker_id
    and j.lease_generation = p_lease_generation
    and j.lease_expires_at > pg_catalog.now()
  for update;

  if not found then
    raise exception 'lease not owned, expired or stale' using errcode = '55000';
  end if;

  v_next_status := case
    when v_job.attempt_count >= v_job.max_attempts then 'dead_letter'
    else 'retryable'
  end;

  update public.manuscript_processing_jobs as j
  set job_status = v_next_status,
      lease_owner = null,
      lease_expires_at = null,
      available_at = case when v_next_status = 'retryable'
        then pg_catalog.now() + pg_catalog.make_interval(secs => p_retry_delay_seconds)
        else j.available_at end,
      last_error_code = p_error_code,
      updated_at = pg_catalog.now(),
      completed_at = null
  where j.id = p_job_id;

  insert into public.manuscript_processing_events (
    project_id, version_id, actor_kind, actor_ref, event_type,
    from_state, to_state, reason_code, details
  ) values (
    v_job.project_id, v_job.version_id, 'system', p_worker_id,
    case when v_next_status = 'dead_letter' then 'job_dead_lettered' else 'job_retry_scheduled' end,
    'leased', v_next_status, p_error_code,
    pg_catalog.jsonb_build_object(
      'job_id', v_job.id,
      'attempt', v_job.attempt_count,
      'max_attempts', v_job.max_attempts,
      'lease_generation', v_job.lease_generation
    )
  );

  return v_next_status;
end;
$function$;

-- No execution path is enabled. In particular, do not grant service_role here.
revoke all on function public.orvania_claim_manuscript_job(text, text, integer) from public, anon, authenticated;
revoke all on function public.orvania_renew_manuscript_job_lease(uuid, text, bigint, integer) from public, anon, authenticated;
revoke all on function public.orvania_complete_manuscript_job(uuid, text, bigint) from public, anon, authenticated;
revoke all on function public.orvania_fail_manuscript_job(uuid, text, bigint, text, integer) from public, anon, authenticated;

comment on function public.orvania_claim_manuscript_job(text, text, integer) is
  'INERT draft. Atomic SKIP LOCKED claim; not executable by browser roles; worker authentication and grants not implemented.';
comment on function public.orvania_renew_manuscript_job_lease(uuid, text, bigint, integer) is
  'INERT draft. Lease renewal requires matching worker identity and fencing generation.';
comment on function public.orvania_complete_manuscript_job(uuid, text, bigint) is
  'INERT draft. Stale/expired worker completion is rejected by lease fencing.';
comment on function public.orvania_fail_manuscript_job(uuid, text, bigint, text, integer) is
  'INERT draft. Bounded retry scheduling and dead-letter transition; no worker grants are configured.';

commit;

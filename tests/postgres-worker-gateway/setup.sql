-- Disposable CI-only worker identity and lease integration harness.
-- Never apply this file to a production Supabase project.
\set ON_ERROR_STOP on

create schema if not exists orvania_worker_test;
revoke all on schema orvania_worker_test from public;

do $roles$
begin
  if not exists (select 1 from pg_catalog.pg_roles where rolname = 'orvania_test_scanner_a') then
    create role orvania_test_scanner_a login password 'orvania-test-only';
  end if;
  if not exists (select 1 from pg_catalog.pg_roles where rolname = 'orvania_test_scanner_b') then
    create role orvania_test_scanner_b login password 'orvania-test-only';
  end if;
  if not exists (select 1 from pg_catalog.pg_roles where rolname = 'orvania_test_parser') then
    create role orvania_test_parser login password 'orvania-test-only';
  end if;
end
$roles$;

alter role orvania_test_scanner_a nosuperuser nocreatedb nocreaterole noinherit;
alter role orvania_test_scanner_b nosuperuser nocreatedb nocreaterole noinherit;
alter role orvania_test_parser nosuperuser nocreatedb nocreaterole noinherit;

create table if not exists orvania_worker_test.worker_principals (
  login_role name primary key,
  active boolean not null default true,
  capabilities text[] not null
);

create table if not exists orvania_worker_test.jobs (
  id uuid primary key,
  job_type text not null check (job_type in ('scan_validate', 'extract', 'ai_review')),
  status text not null check (status in ('queued', 'leased', 'succeeded', 'dead_letter')),
  attempt_count integer not null default 0,
  max_attempts integer not null default 3,
  lease_owner name,
  lease_expires_at timestamptz,
  lease_generation bigint not null default 0,
  available_at timestamptz not null default clock_timestamp(),
  check (attempt_count >= 0 and attempt_count <= max_attempts),
  check (lease_generation >= 0)
);

create table if not exists orvania_worker_test.events (
  event_id bigint generated always as identity primary key,
  job_id uuid not null references orvania_worker_test.jobs(id),
  event_type text not null,
  actor name not null,
  lease_generation bigint not null,
  created_at timestamptz not null default clock_timestamp()
);

insert into orvania_worker_test.worker_principals(login_role, active, capabilities)
values
 ('orvania_test_scanner_a', true, array['scan_validate']),
 ('orvania_test_scanner_b', true, array['scan_validate']),
 ('orvania_test_parser', true, array['extract'])
on conflict (login_role) do update
set active = excluded.active, capabilities = excluded.capabilities;

create or replace function orvania_worker_test.claim_next(p_job_type text, p_lease_seconds integer default 60)
returns table(job_id uuid, job_type text, attempt_count integer, lease_generation bigint, lease_expires_at timestamptz)
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_login name := session_user;
  v_capabilities text[];
  v_job orvania_worker_test.jobs%rowtype;
begin
  select wp.capabilities into v_capabilities
  from orvania_worker_test.worker_principals wp
  where wp.login_role = v_login and wp.active;

  if v_capabilities is null then
    raise exception 'worker identity inactive or unknown' using errcode = '42501';
  end if;
  if p_job_type is null or not (p_job_type = any(v_capabilities)) then
    raise exception 'worker lacks job capability' using errcode = '42501';
  end if;
  if p_lease_seconds is null or p_lease_seconds < 15 or p_lease_seconds > 300 then
    raise exception 'invalid lease duration' using errcode = '22023';
  end if;

  select j.* into v_job
  from orvania_worker_test.jobs j
  where j.job_type = p_job_type
    and j.attempt_count < j.max_attempts
    and j.available_at <= pg_catalog.clock_timestamp()
    and (j.status = 'queued' or (j.status = 'leased' and j.lease_expires_at < pg_catalog.clock_timestamp()))
  order by j.available_at, j.id
  for update skip locked
  limit 1;

  if not found then return; end if;

  update orvania_worker_test.jobs j
  set status = 'leased',
      attempt_count = j.attempt_count + 1,
      lease_owner = v_login,
      lease_generation = j.lease_generation + 1,
      lease_expires_at = pg_catalog.clock_timestamp() + pg_catalog.make_interval(secs => p_lease_seconds)
  where j.id = v_job.id
  returning j.* into v_job;

  insert into orvania_worker_test.events(job_id, event_type, actor, lease_generation)
  values (v_job.id, 'claimed', v_login, v_job.lease_generation);

  return query select v_job.id, v_job.job_type, v_job.attempt_count,
    v_job.lease_generation, v_job.lease_expires_at;
end;
$fn$;

create or replace function orvania_worker_test.renew_lease(p_job_id uuid, p_generation bigint, p_lease_seconds integer default 60)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_expiry timestamptz;
begin
  if not exists (
    select 1 from orvania_worker_test.worker_principals wp
    where wp.login_role = session_user and wp.active
  ) then
    raise exception 'worker identity inactive or unknown' using errcode = '42501';
  end if;
  if p_lease_seconds is null or p_lease_seconds < 15 or p_lease_seconds > 300 then
    raise exception 'invalid lease duration' using errcode = '22023';
  end if;
  update orvania_worker_test.jobs j
  set lease_expires_at = pg_catalog.clock_timestamp() + pg_catalog.make_interval(secs => p_lease_seconds)
  where j.id = p_job_id and j.status = 'leased'
    and j.lease_owner = session_user and j.lease_generation = p_generation
    and j.lease_expires_at > pg_catalog.clock_timestamp();
  if not found then raise exception 'stale or unowned lease' using errcode = '55000'; end if;
  select j.lease_expires_at into v_expiry from orvania_worker_test.jobs j where j.id = p_job_id;
  return v_expiry;
end;
$fn$;

create or replace function orvania_worker_test.complete_job(p_job_id uuid, p_generation bigint)
returns boolean
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_job orvania_worker_test.jobs%rowtype;
begin
  if not exists (
    select 1 from orvania_worker_test.worker_principals wp
    where wp.login_role = session_user and wp.active
  ) then
    raise exception 'worker identity inactive or unknown' using errcode = '42501';
  end if;
  update orvania_worker_test.jobs j
  set status = 'succeeded', lease_owner = null, lease_expires_at = null
  where j.id = p_job_id and j.status = 'leased'
    and j.lease_owner = session_user and j.lease_generation = p_generation
    and j.lease_expires_at > pg_catalog.clock_timestamp()
  returning j.* into v_job;
  if not found then raise exception 'stale or unowned lease' using errcode = '55000'; end if;
  insert into orvania_worker_test.events(job_id, event_type, actor, lease_generation)
  values (v_job.id, 'completed', session_user, p_generation);
  return true;
end;
$fn$;

revoke all on all tables in schema orvania_worker_test from public;
revoke all on all functions in schema orvania_worker_test from public;
grant usage on schema orvania_worker_test to orvania_test_scanner_a, orvania_test_scanner_b, orvania_test_parser;
grant execute on function orvania_worker_test.claim_next(text, integer) to orvania_test_scanner_a, orvania_test_scanner_b, orvania_test_parser;
grant execute on function orvania_worker_test.renew_lease(uuid, bigint, integer) to orvania_test_scanner_a, orvania_test_scanner_b, orvania_test_parser;
grant execute on function orvania_worker_test.complete_job(uuid, bigint) to orvania_test_scanner_a, orvania_test_scanner_b, orvania_test_parser;

insert into orvania_worker_test.jobs(id, job_type, status, max_attempts)
values ('10000000-0000-4000-8000-000000000001', 'scan_validate', 'queued', 3)
on conflict (id) do update set status='queued', attempt_count=0, lease_owner=null, lease_expires_at=null, lease_generation=0;

-- ORVANIA: immutable action approval envelopes and fail-closed server-owned action catalog.
-- Applied by CI only to disposable PostgreSQL until separately reviewed and approved.

begin;

alter table public.agent_office_approval_requests
  add column if not exists request_kind text not null default 'workflow'
  check (request_kind in ('workflow','action'));

create table if not exists public.agent_office_action_catalog (
  action_key text primary key check (
    action_key ~ '^[a-z0-9][a-z0-9._:-]{1,119}$'
  ),
  tool_key text not null check (
    tool_key ~ '^[a-z0-9][a-z0-9._:-]{1,119}$'
  ),
  resource_type text not null check (
    resource_type ~ '^[a-z0-9][a-z0-9._:-]{0,79}$'
  ),
  allow_null_resource_id boolean not null default false,
  required_permission_level smallint not null check (required_permission_level between 0 and 5),
  schema_version integer not null default 1 check (schema_version > 0),
  catalog_version integer not null default 1 check (catalog_version > 0),
  runtime_freshness_seconds integer not null default 300
    check (runtime_freshness_seconds between 30 and 3600),
  payload_schema jsonb not null default '{}'::jsonb
    check (pg_catalog.jsonb_typeof(payload_schema)='object'),
  enabled boolean not null default false,
  created_at timestamptz not null default pg_catalog.now()
);

comment on table public.agent_office_action_catalog is
  'Migration-controlled action allowlist. Ships empty; browser roles cannot read or mutate it.';
comment on column public.agent_office_action_catalog.required_permission_level is
  'Server-selected minimum permission. Never caller-controlled.';
comment on column public.agent_office_action_catalog.runtime_freshness_seconds is
  'Maximum accepted age of Agent runtime liveness for this action.';

create table if not exists public.agent_office_action_approval_envelopes (
  approval_request_id uuid primary key
    references public.agent_office_approval_requests(id) on delete restrict,
  schema_version integer not null check (schema_version > 0),
  catalog_version integer not null check (catalog_version > 0),
  action_key text not null
    references public.agent_office_action_catalog(action_key) on delete restrict,
  agent_id uuid not null,
  department_id uuid not null,
  task_id uuid not null,
  tool_grant_id uuid not null
    references public.agent_office_tool_grants(id) on delete restrict,
  tool_key text not null check (
    tool_key ~ '^[a-z0-9][a-z0-9._:-]{1,119}$'
  ),
  resource_type text not null check (char_length(resource_type) between 1 and 80),
  resource_id text,
  grant_scope text not null check (char_length(grant_scope) between 1 and 240),
  required_permission_level smallint not null
    check (required_permission_level between 0 and 5),
  payload_sha256 text not null check (
    char_length(payload_sha256)=64 and payload_sha256 !~ '[^a-f0-9]'
  ),
  envelope_sha256 text not null check (
    char_length(envelope_sha256)=64 and envelope_sha256 !~ '[^a-f0-9]'
  ),
  canonical_payload text not null
    check (octet_length(canonical_payload) between 2 and 16384),
  canonical_envelope text not null
    check (octet_length(canonical_envelope) between 2 and 32768),
  created_at timestamptz not null default pg_catalog.now(),
  foreign key(agent_id,department_id)
    references public.agent_office_agents(id,department_id) on delete restrict,
  foreign key(task_id,department_id)
    references public.agent_office_tasks(id,department_id) on delete restrict
);

comment on table public.agent_office_action_approval_envelopes is
  'Immutable, digest-bound action review material. Visible only to Owners; created by a trusted server-side path.';
comment on column public.agent_office_action_approval_envelopes.tool_grant_id is
  'Exact grant row bound at request time; replacement grants do not satisfy this envelope.';
comment on column public.agent_office_action_approval_envelopes.canonical_payload is
  'Exact RFC 8785 canonical UTF-8 payload text whose SHA-256 is payload_sha256.';
comment on column public.agent_office_action_approval_envelopes.canonical_envelope is
  'Exact RFC 8785 canonical UTF-8 envelope text whose SHA-256 is envelope_sha256.';

create index if not exists agent_office_action_envelope_agent_idx
  on public.agent_office_action_approval_envelopes(agent_id,created_at desc);
create index if not exists agent_office_action_envelope_grant_idx
  on public.agent_office_action_approval_envelopes(tool_grant_id);

alter table public.agent_office_action_catalog enable row level security;
alter table public.agent_office_action_approval_envelopes enable row level security;

create policy "Agent Office Owner reads action approval envelopes"
on public.agent_office_action_approval_envelopes for select to authenticated
using (public.agent_office_is_owner());

revoke all on public.agent_office_action_catalog from public,anon,authenticated,service_role;
grant select on public.agent_office_action_catalog to service_role;

revoke all on public.agent_office_action_approval_envelopes
  from public,anon,authenticated,service_role;
grant select on public.agent_office_action_approval_envelopes to authenticated,service_role;
grant insert on public.agent_office_action_approval_envelopes to service_role;

create or replace function public.agent_office_guard_approval_request_kind()
returns trigger
language plpgsql
set search_path = ''
as $fn$
begin
  if new.request_kind is distinct from old.request_kind then
    raise exception 'Approval request kind is immutable'
      using errcode='55000';
  end if;
  return new;
end;
$fn$;

drop trigger if exists before_agent_office_approval_request_kind_immutable
  on public.agent_office_approval_requests;
create trigger before_agent_office_approval_request_kind_immutable
before update of request_kind on public.agent_office_approval_requests
for each row execute function public.agent_office_guard_approval_request_kind();

create or replace function public.agent_office_guard_action_envelope_immutable()
returns trigger
language plpgsql
set search_path = ''
as $fn$
begin
  raise exception 'Action approval envelopes are immutable'
    using errcode='55000';
end;
$fn$;

drop trigger if exists before_agent_office_action_envelope_immutable
  on public.agent_office_action_approval_envelopes;
create trigger before_agent_office_action_envelope_immutable
before update or delete on public.agent_office_action_approval_envelopes
for each row execute function public.agent_office_guard_action_envelope_immutable();

create or replace function public.agent_office_guard_action_approval_decision()
returns trigger
language plpgsql
set search_path = ''
as $fn$
begin
  if old.request_kind='action' and new.status is distinct from old.status then
    raise exception 'Action approvals require the dedicated envelope-aware decision workflow'
      using errcode='55000';
  end if;
  return new;
end;
$fn$;

drop trigger if exists before_agent_office_action_approval_decision_guard
  on public.agent_office_approval_requests;
create trigger before_agent_office_action_approval_decision_guard
before update of status on public.agent_office_approval_requests
for each row execute function public.agent_office_guard_action_approval_decision();

create or replace function public.agent_office_require_action_approval_envelope()
returns trigger
language plpgsql
set search_path = ''
as $fn$
declare
  v_envelope public.agent_office_action_approval_envelopes%rowtype;
begin
  if new.request_kind <> 'action' then
    return new;
  end if;

  select e.* into v_envelope
  from public.agent_office_action_approval_envelopes e
  where e.approval_request_id=new.id;
  if not found
     or v_envelope.agent_id is distinct from new.agent_id
     or v_envelope.department_id is distinct from new.department_id
     or v_envelope.task_id is distinct from new.task_id
     or v_envelope.action_key is distinct from new.requested_action
     or v_envelope.resource_type is distinct from new.resource_type
     or v_envelope.resource_id is distinct from new.resource_id
     or v_envelope.payload_sha256 is distinct from new.payload_sha256 then
    raise exception 'Action approval request must have a matching immutable envelope'
      using errcode='23514';
  end if;
  return new;
end;
$fn$;

create or replace function public.agent_office_validate_action_approval_envelope()
returns trigger
language plpgsql
set search_path = ''
as $fn$
declare
  v_request public.agent_office_approval_requests%rowtype;
  v_catalog public.agent_office_action_catalog%rowtype;
  v_grant public.agent_office_tool_grants%rowtype;
  v_agent public.agent_office_agents%rowtype;
  v_task public.agent_office_tasks%rowtype;
begin
  select r.* into v_request
  from public.agent_office_approval_requests r
  where r.id=new.approval_request_id;
  if not found or v_request.request_kind<>'action'
     or v_request.status<>'pending'
     or v_request.decided_by is not null or v_request.decided_at is not null then
    raise exception 'Action envelope must reference a pending action-kind approval request'
      using errcode='23514';
  end if;

  select a.* into v_agent
  from public.agent_office_agents a
  where a.id=new.agent_id;
  if not found or v_agent.department_id is distinct from new.department_id
     or v_agent.status in ('suspended','disabled','failed') then
    raise exception 'Action envelope Agent is missing, cross-department or terminal'
      using errcode='23514';
  end if;

  select t.* into v_task
  from public.agent_office_tasks t
  where t.id=new.task_id;
  if not found or v_task.agent_id is distinct from new.agent_id
     or v_task.department_id is distinct from new.department_id
     or not v_task.approval_required
     or v_task.status not in ('queued','assigned','blocked')
     or exists(select 1 from public.agent_office_executions e
       where e.task_id=new.task_id and e.status in ('queued','running')) then
    raise exception 'Action envelope task is not assigned to the Agent, is not approval-eligible, or has an active execution'
      using errcode='23514';
  end if;

  select c.* into v_catalog
  from public.agent_office_action_catalog c
  where c.action_key=new.action_key;
  if not found or not v_catalog.enabled
     or v_catalog.catalog_version is distinct from new.catalog_version
     or v_catalog.schema_version is distinct from new.schema_version
     or v_catalog.tool_key is distinct from new.tool_key
     or v_catalog.resource_type is distinct from new.resource_type
     or v_catalog.required_permission_level is distinct from new.required_permission_level
     or (new.resource_id is null and not v_catalog.allow_null_resource_id) then
    raise exception 'Action envelope does not match an enabled server-owned catalog entry'
      using errcode='23514';
  end if;

  select g.* into v_grant
  from public.agent_office_tool_grants g
  where g.id=new.tool_grant_id;
  if not found
     or v_grant.agent_id is distinct from new.agent_id
     or v_grant.tool_key is distinct from new.tool_key
     or v_grant.resource_scope is distinct from new.grant_scope
     or v_grant.permission_level < new.required_permission_level
     or v_grant.revoked_at is not null
     or (v_grant.expires_at is not null and v_grant.expires_at<=pg_catalog.now()) then
    raise exception 'Action envelope does not match an active exact-scope tool grant'
      using errcode='23514';
  end if;

  if v_request.agent_id is distinct from new.agent_id
     or v_request.department_id is distinct from new.department_id
     or v_request.task_id is distinct from new.task_id
     or v_request.requested_action is distinct from new.action_key
     or v_request.resource_type is distinct from new.resource_type
     or v_request.resource_id is distinct from new.resource_id
     or v_request.payload_sha256 is distinct from new.payload_sha256 then
    raise exception 'Action envelope fields do not match their approval request'
      using errcode='23514';
  end if;

  return new;
end;
$fn$;

create constraint trigger agent_office_action_request_requires_envelope
after insert or update on public.agent_office_approval_requests
deferrable initially deferred
for each row execute function public.agent_office_require_action_approval_envelope();

create constraint trigger agent_office_action_envelope_pair_valid
after insert or update on public.agent_office_action_approval_envelopes
deferrable initially deferred
for each row execute function public.agent_office_validate_action_approval_envelope();

commit;

-- ORVANIA Agent Runtime: Owner-issued credentials and append-only event ingestion.
-- This migration adds a machine-to-machine heartbeat/task telemetry path only.
-- It does not execute external tools or connect any live worker.

begin;

create table if not exists public.agent_office_runtime_credentials (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agent_office_agents(id) on delete restrict,
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  token_prefix text not null check (token_prefix ~ '^orv_rt_[a-f0-9]{8}$'),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default pg_catalog.now(),
  expires_at timestamptz not null,
  revoked_at timestamptz,
  last_used_at timestamptz,
  check (expires_at > created_at)
);

create unique index if not exists agent_office_one_active_runtime_credential
  on public.agent_office_runtime_credentials(agent_id)
  where revoked_at is null;

create index if not exists agent_office_runtime_credentials_expiry_idx
  on public.agent_office_runtime_credentials(expires_at,revoked_at);

create table if not exists public.agent_office_runtime_events (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agent_office_agents(id) on delete restrict,
  event_id uuid not null,
  event_type text not null check (event_type in ('heartbeat','task_started','task_succeeded','task_failed')),
  task_id uuid references public.agent_office_tasks(id) on delete restrict,
  execution_id uuid references public.agent_office_executions(id) on delete restrict,
  summary text not null default '' check (char_length(summary) <= 500),
  error_code text not null default '' check (error_code = '' or error_code ~ '^[A-Z0-9_.-]{1,80}$'),
  occurred_at timestamptz not null default pg_catalog.now(),
  received_at timestamptz not null default pg_catalog.now(),
  unique(agent_id,event_id),
  check ((event_type='heartbeat' and task_id is null) or
         (event_type<>'heartbeat' and task_id is not null))
);

create index if not exists agent_office_runtime_events_agent_received_idx
  on public.agent_office_runtime_events(agent_id,received_at desc);
create index if not exists agent_office_runtime_events_task_received_idx
  on public.agent_office_runtime_events(task_id,received_at desc);

alter table public.agent_office_runtime_credentials enable row level security;
alter table public.agent_office_runtime_events enable row level security;
revoke all on public.agent_office_runtime_credentials,public.agent_office_runtime_events
  from public,anon,authenticated;
grant select on public.agent_office_runtime_events to authenticated;

create policy "Agent Office scoped runtime event read"
on public.agent_office_runtime_events for select to authenticated
using (public.agent_office_has_access(
  (select a.department_id from public.agent_office_agents a where a.id=agent_id),1
));

create or replace function public.agent_office_issue_runtime_credential(
  p_agent_id uuid,
  p_expires_at timestamptz
)
returns table(credential_id uuid,token text,token_prefix text,expires_at timestamptz)
language plpgsql security definer
set search_path = ''
as $fn$
declare
  v_token text;
  v_prefix text;
  v_id uuid;
  v_agent_id uuid;
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner authority required' using errcode='42501';
  end if;
  if p_expires_at is null
     or p_expires_at <= pg_catalog.now()+interval '1 hour'
     or p_expires_at > pg_catalog.now()+interval '30 days' then
    raise exception 'Runtime credential expiry must be between one hour and 30 days' using errcode='22023';
  end if;
  select a.id into v_agent_id from public.agent_office_agents a
    where a.id=p_agent_id and a.status not in ('suspended','disabled','failed')
    for update;
  if not found then
    raise exception 'Agent is unavailable for runtime credential issuance' using errcode='42501';
  end if;

  update public.agent_office_runtime_credentials c
    set revoked_at=pg_catalog.now()
    where c.agent_id=v_agent_id and c.revoked_at is null and c.expires_at<=pg_catalog.now();

  v_token:='orv_rt_'||pg_catalog.encode(public.gen_random_bytes(32),'hex');
  v_prefix:='orv_rt_'||pg_catalog.substr(v_token,8,8);
  insert into public.agent_office_runtime_credentials(
    agent_id,token_hash,token_prefix,created_by,expires_at
  ) values (
    v_agent_id,
    pg_catalog.encode(public.digest(pg_catalog.convert_to(v_token,'UTF8'),'sha256'),'hex'),
    v_prefix,(select auth.uid()),p_expires_at
  ) returning id into v_id;

  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary
  )
  select a.department_id,(select auth.uid()),a.id,'runtime_credential.issued',
    'runtime_credential',v_id::text,'success','Owner issued a one-time runtime credential.'
  from public.agent_office_agents a where a.id=v_agent_id;

  return query select v_id,v_token,v_prefix,p_expires_at;
end;
$fn$;

revoke all on function public.agent_office_issue_runtime_credential(uuid,timestamptz)
  from public,anon;
grant execute on function public.agent_office_issue_runtime_credential(uuid,timestamptz)
  to authenticated;

create or replace function public.agent_office_list_runtime_credentials()
returns table(
  credential_id uuid,agent_id uuid,agent_name text,token_prefix text,
  created_at timestamptz,expires_at timestamptz,revoked_at timestamptz,last_used_at timestamptz
)
language plpgsql security definer
set search_path = ''
as $fn$
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner authority required' using errcode='42501';
  end if;
  return query
    select c.id,c.agent_id,a.display_name,c.token_prefix,c.created_at,c.expires_at,c.revoked_at,c.last_used_at
    from public.agent_office_runtime_credentials c
    join public.agent_office_agents a on a.id=c.agent_id
    order by c.created_at desc
    limit 200;
end;
$fn$;
revoke all on function public.agent_office_list_runtime_credentials() from public,anon;
grant execute on function public.agent_office_list_runtime_credentials() to authenticated;

create or replace function public.agent_office_revoke_runtime_credential(p_credential_id uuid)
returns boolean
language plpgsql security definer
set search_path = ''
as $fn$
declare v_agent_id uuid; v_department_id uuid;
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner authority required' using errcode='42501';
  end if;
  update public.agent_office_runtime_credentials c
    set revoked_at=pg_catalog.now()
    where c.id=p_credential_id and c.revoked_at is null
    returning c.agent_id into v_agent_id;
  if not found then return false; end if;
  select a.department_id into v_department_id from public.agent_office_agents a where a.id=v_agent_id;
  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary
  ) values (
    v_department_id,(select auth.uid()),v_agent_id,'runtime_credential.revoked',
    'runtime_credential',p_credential_id::text,'success','Owner revoked a runtime credential.'
  );
  return true;
end;
$fn$;
revoke all on function public.agent_office_revoke_runtime_credential(uuid) from public,anon;
grant execute on function public.agent_office_revoke_runtime_credential(uuid) to authenticated;

-- Permit the server-authenticated runtime ingestion function to update liveness
-- and operational busy/idle state only. It cannot change identity, verification or permissions.
create or replace function public.agent_office_guard_agent_update()
returns trigger
language plpgsql security definer
set search_path = ''
as $fn$
declare v_runtime_service boolean:=
  coalesce(
    nullif(pg_catalog.current_setting('request.jwt.claim.role',true),''),
    nullif((nullif(pg_catalog.current_setting('request.jwt.claims',true),'')::jsonb ->> 'role'),''),
    ''
  )='service_role';
begin
  if not public.agent_office_is_owner()
     and old.status in ('suspended','disabled','failed')
     and new.status not in ('suspended','disabled','failed') then
    raise exception 'Only the Agent Office Owner may reactivate a suspended, disabled or failed agent'
      using errcode='42501';
  end if;

  -- Preserve the governance terminal-state boundary when this runtime migration
  -- replaces the Agent update trigger: L5 cannot suspend/disable/fail an Agent.
  -- Only the trusted service role may mark a runtime failure; Owner may do all three.
  if not public.agent_office_is_owner()
     and new.status is distinct from old.status
     and (
       new.status in ('suspended','disabled')
       or (new.status='failed' and not v_runtime_service)
     ) then
    raise exception 'Only the Agent Office Owner may suspend or disable an Agent; runtime failure is service-managed'
      using errcode='42501';
  end if;

  if not public.agent_office_is_owner() and (
       new.agent_key is distinct from old.agent_key
       or new.profile_path is distinct from old.profile_path
       or new.department_id is distinct from old.department_id
       or new.created_by is distinct from old.created_by
       or new.created_at is distinct from old.created_at
       or new.verification_status is distinct from old.verification_status
       or new.permission_level is distinct from old.permission_level
       or new.runtime_identity is distinct from old.runtime_identity
       or new.last_verified_at is distinct from old.last_verified_at
       or new.verification_evidence_ref is distinct from old.verification_evidence_ref
       or (not v_runtime_service and (
         new.last_activity_at is distinct from old.last_activity_at
         or new.runtime_status is distinct from old.runtime_status
       ))
     ) then
    raise exception 'Only the Agent Office Owner may change identity, verification, permission or runtime attestation fields'
      using errcode='42501';
  end if;

  new.updated_at:=pg_catalog.now();
  if new.status is distinct from old.status then
    if new.status in ('suspended','disabled','failed') then
      update public.agent_office_tool_grants
        set revoked_at=pg_catalog.now()
        where agent_id=new.id and revoked_at is null;
      update public.agent_office_runtime_credentials
        set revoked_at=pg_catalog.now()
        where agent_id=new.id and revoked_at is null;
    end if;
    insert into public.agent_office_audit_events(
      department_id,actor_user_id,action,target_type,target_id,outcome,summary
    ) values (
      new.department_id,(select auth.uid()),'agent.'||new.status,'agent',new.id::text,'success',
      case when new.status in ('suspended','disabled','failed')
        then 'Agent status changed; active tool grants were revoked.'
        else 'Agent operational status changed within its department.'
      end
    );
  end if;
  return new;
end;
$fn$;
revoke all on function public.agent_office_guard_agent_update() from public,anon,authenticated;

create or replace function public.agent_office_ingest_runtime_event(
  p_token_hash text,
  p_event_id uuid,
  p_event_type text,
  p_task_id uuid default null,
  p_summary text default '',
  p_error_code text default ''
)
returns jsonb
language plpgsql security definer
set search_path = ''
as $fn$
declare
  v_credential public.agent_office_runtime_credentials%rowtype;
  v_agent public.agent_office_agents%rowtype;
  v_agent_id uuid;
  v_task public.agent_office_tasks%rowtype;
  v_execution_id uuid;
  v_existing_event public.agent_office_runtime_events%rowtype;
  v_summary text:=pg_catalog.left(pg_catalog.btrim(coalesce(p_summary,'')),500);
  v_error text:=pg_catalog.left(pg_catalog.btrim(coalesce(p_error_code,'')),80);
begin
  if coalesce(pg_catalog.current_setting('request.jwt.claim.role',true),'')<>'service_role' then
    raise exception 'Runtime service role required' using errcode='42501';
  end if;
  if p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}$'
     or p_event_id is null
     or p_event_type is null
     or p_event_type not in ('heartbeat','task_started','task_succeeded','task_failed')
     or (p_event_type='heartbeat' and p_task_id is not null)
     or (p_event_type<>'heartbeat' and p_task_id is null)
     or (v_error<>'' and p_event_type<>'task_failed')
     or (v_error<>'' and v_error !~ '^[A-Z0-9_.-]{1,80}$') then
    raise exception 'Runtime event is invalid' using errcode='22023';
  end if;

  -- Lock the Agent before its credential. Suspension uses the same lock order
  -- before revoking credentials, avoiding a credential/Agent deadlock.
  select c.agent_id into v_agent_id
  from public.agent_office_runtime_credentials c
  where c.token_hash=p_token_hash and c.revoked_at is null and c.expires_at>pg_catalog.now();
  if not found then
    raise exception 'Runtime credential is invalid, expired or revoked' using errcode='42501';
  end if;

  select a.* into v_agent from public.agent_office_agents a where a.id=v_agent_id for update;
  if not found or v_agent.status in ('suspended','disabled','failed') then
    raise exception 'Agent is not permitted to report runtime events' using errcode='42501';
  end if;

  select c.* into v_credential
  from public.agent_office_runtime_credentials c
  where c.token_hash=p_token_hash and c.agent_id=v_agent_id
    and c.revoked_at is null and c.expires_at>pg_catalog.now()
  for update;
  if not found then
    raise exception 'Runtime credential is invalid, expired or revoked' using errcode='42501';
  end if;

  select e.* into v_existing_event
  from public.agent_office_runtime_events e
  where e.agent_id=v_agent.id and e.event_id=p_event_id;
  if found then
    if v_existing_event.event_type is distinct from p_event_type
       or v_existing_event.task_id is distinct from p_task_id
       or v_existing_event.summary is distinct from v_summary
       or v_existing_event.error_code is distinct from v_error then
      raise exception 'Runtime event ID was already used with a different payload'
        using errcode='22023';
    end if;
    return pg_catalog.jsonb_build_object('accepted',true,'duplicate',true);
  end if;

  if p_event_type='heartbeat' then
    update public.agent_office_agents
      set runtime_status='healthy',last_activity_at=pg_catalog.now(),updated_at=pg_catalog.now()
      where id=v_agent.id;
  else
    select t.* into v_task from public.agent_office_tasks t
      where t.id=p_task_id and t.agent_id=v_agent.id for update;
    if not found then
      raise exception 'Task is not assigned to this runtime Agent' using errcode='42501';
    end if;
    if v_agent.verification_status<>'verified' or v_agent.runtime_status<>'healthy' then
      raise exception 'Agent runtime has not been Owner-verified' using errcode='42501';
    end if;

    if p_event_type='task_started' then
      if v_task.status not in ('queued','assigned')
        or (v_task.approval_required and not exists(
          select 1 from public.agent_office_approval_requests r
          where r.task_id=v_task.id and r.agent_id=v_agent.id and r.status='approved'
        )) then
        raise exception 'Task is not approved and ready for runtime execution' using errcode='42501';
      end if;
      insert into public.agent_office_executions(
        task_id,agent_id,department_id,runtime_identity,status,started_at,result_summary
      ) values (
        v_task.id,v_agent.id,v_agent.department_id,v_agent.runtime_identity,
        'running',pg_catalog.now(),v_summary
      ) returning id into v_execution_id;
      update public.agent_office_tasks set status='running',updated_at=pg_catalog.now()
        where id=v_task.id;
      update public.agent_office_agents set status='busy',updated_at=pg_catalog.now()
        where id=v_agent.id;
    else
      select e.id into v_execution_id from public.agent_office_executions e
        where e.task_id=v_task.id and e.agent_id=v_agent.id and e.status='running'
        order by e.started_at desc limit 1 for update;
      if not found then
        raise exception 'No active execution exists for this task' using errcode='42501';
      end if;
      update public.agent_office_executions
        set status=case when p_event_type='task_succeeded' then 'succeeded' else 'failed' end,
            finished_at=pg_catalog.now(),result_summary=v_summary,
            error_code=case when p_event_type='task_failed' then nullif(v_error,'') else null end
        where id=v_execution_id;
      update public.agent_office_tasks
        set status=case when p_event_type='task_succeeded' then 'completed' else 'failed' end,
            updated_at=pg_catalog.now()
        where id=v_task.id;
      update public.agent_office_agents set status='idle',updated_at=pg_catalog.now()
        where id=v_agent.id and status='busy';
    end if;
  end if;

  insert into public.agent_office_runtime_events(
    agent_id,event_id,event_type,task_id,execution_id,summary,error_code
  ) values (
    v_agent.id,p_event_id,p_event_type,p_task_id,v_execution_id,v_summary,v_error
  );
  update public.agent_office_runtime_credentials
    set last_used_at=pg_catalog.now() where id=v_credential.id;

  return pg_catalog.jsonb_build_object(
    'accepted',true,'duplicate',false,'execution_id',v_execution_id
  );
end;
$fn$;
revoke all on function public.agent_office_ingest_runtime_event(text,uuid,text,uuid,text,text)
  from public,anon,authenticated;
grant execute on function public.agent_office_ingest_runtime_event(text,uuid,text,uuid,text,text)
  to service_role;

commit;

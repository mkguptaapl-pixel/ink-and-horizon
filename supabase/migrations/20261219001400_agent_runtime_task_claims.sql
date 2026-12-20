-- ORVANIA signed runtime task claim and bounded execution leases.
-- Only a verified, fresh runtime can claim its own queued tasks. This migration
-- does not execute model calls or external tools.

begin;

alter table public.agent_office_tasks
  add column if not exists runtime_claimed_at timestamptz,
  add column if not exists runtime_lease_expires_at timestamptz,
  add column if not exists runtime_claim_attempts integer not null default 0;

create or replace function public.agent_office_guard_task_write()
returns trigger
language plpgsql security invoker
set search_path = ''
as $fn$
begin
  if tg_op='INSERT' then
    if not public.agent_office_is_owner()
      and coalesce(pg_catalog.current_setting('request.jwt.claim.role',true),'')<>'service_role'
      and (new.runtime_claimed_at is not null
        or new.runtime_lease_expires_at is not null
        or new.runtime_claim_attempts<>0) then
      raise exception 'Only the Owner or signed runtime service may set runtime task lease fields'
        using errcode='42501';
    end if;
    new.created_by := (select auth.uid());
    new.created_at := pg_catalog.now();
    new.updated_at := pg_catalog.now();
    if new.agent_id is not null then new.assigned_by := (select auth.uid()); end if;
  else
    if not public.agent_office_is_owner()
      and coalesce(pg_catalog.current_setting('request.jwt.claim.role',true),'')<>'service_role'
      and (new.runtime_claimed_at is distinct from old.runtime_claimed_at
        or new.runtime_lease_expires_at is distinct from old.runtime_lease_expires_at
        or new.runtime_claim_attempts is distinct from old.runtime_claim_attempts) then
      raise exception 'Only the Owner or signed runtime service may change runtime task lease fields'
        using errcode='42501';
    end if;
    if new.department_id is distinct from old.department_id
       or new.created_by is distinct from old.created_by
       or new.created_at is distinct from old.created_at then
      raise exception 'Task creator and department identity are immutable'
        using errcode='42501';
    end if;
    if new.agent_id is distinct from old.agent_id then
      new.assigned_by := (select auth.uid());
    else
      new.assigned_by := old.assigned_by;
    end if;
    new.updated_at := pg_catalog.now();
  end if;
  return new;
end;
$fn$;
revoke all on function public.agent_office_guard_task_write() from public,anon,authenticated;

grant execute on function public.agent_office_is_owner() to service_role;

-- The trusted server-side runtime gateway reads task and audit state after
-- invoking the security-definer claim/lease RPCs. Browser roles receive no grant.
grant select on public.agent_office_tasks,public.agent_office_audit_events to service_role;

alter table public.agent_office_tasks
  drop constraint if exists agent_office_tasks_runtime_claim_attempts_check;
alter table public.agent_office_tasks
  add constraint agent_office_tasks_runtime_claim_attempts_check
  check (runtime_claim_attempts>=0);

create index if not exists agent_office_tasks_runtime_claim_idx
  on public.agent_office_tasks(agent_id,status,runtime_lease_expires_at,created_at)
  where agent_id is not null and status in ('queued','assigned');

create or replace function public.agent_office_claim_runtime_task(p_token_hash text)
returns jsonb
language plpgsql security definer
set search_path = ''
as $fn$
declare
  v_agent_id uuid;
  v_credential_id uuid;
  v_agent public.agent_office_agents%rowtype;
  v_task public.agent_office_tasks%rowtype;
begin
  if coalesce(pg_catalog.current_setting('request.jwt.claim.role',true),'')<>'service_role' then
    raise exception 'Runtime service role required to claim tasks' using errcode='42501';
  end if;
  if p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'Runtime credential hash is invalid' using errcode='22023';
  end if;

  select c.agent_id into v_agent_id
  from public.agent_office_runtime_credentials c
  where c.token_hash=p_token_hash and c.revoked_at is null and c.expires_at>pg_catalog.now();
  if not found then
    raise exception 'Runtime credential is invalid, expired or revoked' using errcode='42501';
  end if;

  -- Match the runtime ingestion lock order: Agent first, then credential.
  select a.* into v_agent
  from public.agent_office_agents a
  where a.id=v_agent_id
  for update;
  if not found or v_agent.status in ('suspended','disabled','failed')
    or v_agent.verification_status<>'verified'
    or v_agent.runtime_status<>'healthy'
    or v_agent.last_activity_at is null
    or v_agent.last_activity_at<=pg_catalog.now()-interval '2 minutes' then
    raise exception 'Agent must be Owner-verified with a fresh healthy heartbeat before claiming tasks'
      using errcode='42501';
  end if;

  select c.id into v_credential_id
  from public.agent_office_runtime_credentials c
  where c.token_hash=p_token_hash and c.agent_id=v_agent_id
    and c.revoked_at is null and c.expires_at>pg_catalog.now()
  for update;
  if not found then
    raise exception 'Runtime credential is invalid, expired or revoked' using errcode='42501';
  end if;

  if v_agent.status='busy'
    or exists(
      select 1 from public.agent_office_executions e
      where e.agent_id=v_agent_id and e.status='running'
    )
    or exists(
      select 1 from public.agent_office_tasks t
      where t.agent_id=v_agent_id and t.status='assigned'
        and t.runtime_lease_expires_at>pg_catalog.now()
    ) then
    return null;
  end if;

  select t.* into v_task
  from public.agent_office_tasks t
  where t.agent_id=v_agent_id
    and (
      t.status='queued'
      or (t.status='assigned' and
        (t.runtime_lease_expires_at is null or t.runtime_lease_expires_at<=pg_catalog.now()))
    )
    and not exists(
      select 1 from public.agent_office_executions e
      where e.task_id=t.id and e.agent_id=v_agent_id and e.status='running'
    )
    and (
      not t.approval_required
      or exists(
        select 1 from public.agent_office_approval_requests r
        where r.task_id=t.id and r.agent_id=v_agent_id and r.status='approved'
      )
    )
  order by case t.priority when 'critical' then 0 when 'high' then 1
    when 'normal' then 2 else 3 end, t.created_at asc
  limit 1
  for update skip locked;

  if not found then return null; end if;

  update public.agent_office_tasks
  set status='assigned',
      runtime_claimed_at=pg_catalog.now(),
      runtime_lease_expires_at=pg_catalog.now()+interval '2 minutes',
      runtime_claim_attempts=runtime_claim_attempts+1,
      updated_at=pg_catalog.now()
  where id=v_task.id
  returning * into v_task;

  update public.agent_office_runtime_credentials
    set last_used_at=pg_catalog.now()
    where id=v_credential_id;

  insert into public.agent_office_audit_events(
    department_id,actor_agent_id,action,target_type,target_id,outcome,summary,metadata
  ) values (
    v_task.department_id,v_agent.id,'runtime.task_claimed','task',v_task.id::text,'success',
    'Verified runtime atomically claimed an assigned task under a short execution lease.',
    pg_catalog.jsonb_build_object(
      'lease_expires_at',v_task.runtime_lease_expires_at,
      'claim_attempt',v_task.runtime_claim_attempts
    )
  );

  return pg_catalog.jsonb_build_object(
    'task_id',v_task.id,
    'department_id',v_task.department_id,
    'agent_id',v_task.agent_id,
    'title',v_task.title,
    'description',v_task.description,
    'priority',v_task.priority,
    'approval_required',v_task.approval_required,
    'created_at',v_task.created_at,
    'lease_expires_at',v_task.runtime_lease_expires_at,
    'claim_attempt',v_task.runtime_claim_attempts
  );
end;
$fn$;

create or replace function public.agent_office_renew_runtime_task_lease(
  p_token_hash text,
  p_task_id uuid
)
returns boolean
language plpgsql security definer
set search_path = ''
as $fn$
declare
  v_agent_id uuid;
  v_credential_id uuid;
  v_agent public.agent_office_agents%rowtype;
begin
  if coalesce(pg_catalog.current_setting('request.jwt.claim.role',true),'')<>'service_role' then
    raise exception 'Runtime service role required to renew task leases' using errcode='42501';
  end if;
  if p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}$' or p_task_id is null then
    raise exception 'Runtime lease renewal fields are invalid' using errcode='22023';
  end if;

  select c.agent_id into v_agent_id
  from public.agent_office_runtime_credentials c
  where c.token_hash=p_token_hash and c.revoked_at is null and c.expires_at>pg_catalog.now();
  if not found then
    raise exception 'Runtime credential is invalid, expired or revoked' using errcode='42501';
  end if;

  select a.* into v_agent
  from public.agent_office_agents a
  where a.id=v_agent_id
  for update;
  if not found or v_agent.status in ('suspended','disabled','failed')
    or v_agent.verification_status<>'verified'
    or v_agent.runtime_status<>'healthy'
    or v_agent.last_activity_at is null
    or v_agent.last_activity_at<=pg_catalog.now()-interval '2 minutes' then
    raise exception 'Agent must be Owner-verified with a fresh healthy heartbeat to renew a runtime task lease'
      using errcode='42501';
  end if;

  select c.id into v_credential_id
  from public.agent_office_runtime_credentials c
  where c.token_hash=p_token_hash and c.agent_id=v_agent_id
    and c.revoked_at is null and c.expires_at>pg_catalog.now()
  for update;
  if not found then
    raise exception 'Runtime credential is invalid, expired or revoked' using errcode='42501';
  end if;

  update public.agent_office_tasks t
  set runtime_lease_expires_at=pg_catalog.clock_timestamp()+interval '5 minutes',
      updated_at=pg_catalog.clock_timestamp()
  where t.id=p_task_id and t.agent_id=v_agent_id and t.status='running'
    and t.runtime_lease_expires_at>pg_catalog.clock_timestamp()
    and exists(
      select 1 from public.agent_office_executions e
      where e.task_id=t.id and e.agent_id=v_agent_id and e.status='running'
    );
  if not found then return false; end if;

  update public.agent_office_agents
    set last_activity_at=pg_catalog.now(),runtime_status='healthy'
    where id=v_agent_id;
  update public.agent_office_runtime_credentials
    set last_used_at=pg_catalog.now()
    where id=v_credential_id;
  return true;
end;
$fn$;

revoke all on function public.agent_office_claim_runtime_task(text) from public,anon,authenticated;
grant execute on function public.agent_office_claim_runtime_task(text) to service_role;
revoke all on function public.agent_office_renew_runtime_task_lease(text,uuid) from public,anon,authenticated;
grant execute on function public.agent_office_renew_runtime_task_lease(text,uuid) to service_role;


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
  v_existing boolean;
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

  select exists(select 1 from public.agent_office_runtime_events e
    where e.agent_id=v_agent.id and e.event_id=p_event_id) into v_existing;
  if v_existing then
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
      if v_task.status<>'assigned'
        or v_task.runtime_lease_expires_at is null
        or v_task.runtime_lease_expires_at<=pg_catalog.now()
        or (v_task.approval_required and not exists(
          select 1 from public.agent_office_approval_requests r
          where r.task_id=v_task.id and r.agent_id=v_agent.id and r.status='approved'
        )) then
        raise exception 'Task has no valid runtime claim lease or required Owner approval' using errcode='42501';
      end if;
      insert into public.agent_office_executions(
        task_id,agent_id,department_id,runtime_identity,status,started_at,result_summary
      ) values (
        v_task.id,v_agent.id,v_agent.department_id,v_agent.runtime_identity,
        'running',pg_catalog.now(),v_summary
      ) returning id into v_execution_id;
      update public.agent_office_tasks
        set status='running',runtime_lease_expires_at=pg_catalog.now()+interval '5 minutes',
            updated_at=pg_catalog.now()
        where id=v_task.id;
      update public.agent_office_agents set status='busy',updated_at=pg_catalog.now()
        where id=v_agent.id;
    else
      if v_task.status<>'running' or v_task.runtime_lease_expires_at is null
        or v_task.runtime_lease_expires_at<=pg_catalog.now() then
        raise exception 'Runtime task lease expired before completion' using errcode='42501';
      end if;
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
            runtime_claimed_at=null,runtime_lease_expires_at=null,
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



commit;

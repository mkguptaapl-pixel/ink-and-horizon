-- ORVANIA: Owner-only, envelope-aware action approval decision.
-- Generic workflow decisions explicitly refuse action-kind approvals.

begin;

create or replace function public.agent_office_decide_approval(
  p_approval_id uuid,
  p_decision text,
  p_note text default ''
)
returns boolean
language plpgsql security definer
set search_path = ''
as $fn$
declare
  v_initial public.agent_office_approval_requests%rowtype;
  v_approval public.agent_office_approval_requests%rowtype;
  v_agent public.agent_office_agents%rowtype;
  v_task public.agent_office_tasks%rowtype;
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner approval required' using errcode='42501';
  end if;
  if p_approval_id is null or p_decision is null or p_decision not in ('approved','rejected') then
    raise exception 'Approval decision request is invalid' using errcode='22023';
  end if;

  -- Unlocked discovery only. All authoritative reads are repeated after locks.
  select r.* into v_initial from public.agent_office_approval_requests r
  where r.id=p_approval_id;
  if not found then return false; end if;

  -- Global order: Agent -> grants -> credentials -> Task -> Execution -> Approval.
  select a.* into v_agent from public.agent_office_agents a
  where a.id=v_initial.agent_id for update;
  if not found or v_agent.department_id is distinct from v_initial.department_id then
    return false;
  end if;
  perform g.id from public.agent_office_tool_grants g
    where g.agent_id=v_agent.id order by g.id for update;
  perform c.id from public.agent_office_runtime_credentials c
    where c.agent_id=v_agent.id order by c.id for update;

  if v_initial.task_id is not null then
    select t.* into v_task from public.agent_office_tasks t
    where t.id=v_initial.task_id for update;
    if not found or v_task.agent_id is distinct from v_agent.id
       or v_task.department_id is distinct from v_agent.department_id
       or v_task.status not in ('queued','assigned','blocked') then
      return false;
    end if;
    perform e.id from public.agent_office_executions e
      where e.task_id=v_task.id order by e.id for update;
    if exists(select 1 from public.agent_office_executions e
        where e.task_id=v_task.id and e.status in ('queued','running')) then
      return false;
    end if;
  end if;

  select r.* into v_approval from public.agent_office_approval_requests r
  where r.id=p_approval_id for update;
  if not found or v_approval.status<>'pending'
     or v_approval.request_kind='action'
     or v_approval.agent_id is distinct from v_initial.agent_id
     or v_approval.department_id is distinct from v_initial.department_id
     or v_approval.task_id is distinct from v_initial.task_id
     or v_approval.payload_sha256 is distinct from v_initial.payload_sha256 then
    return false;
  end if;

  update public.agent_office_approval_requests
    set status=p_decision,decided_by=(select auth.uid()),
        decision_note=pg_catalog.left(pg_catalog.btrim(coalesce(p_note,'')),1000),
        decided_at=pg_catalog.now()
    where id=p_approval_id and status='pending';

  if not found then return false; end if;
  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary,metadata
  ) values (
    v_approval.department_id,(select auth.uid()),null,'approval.'||p_decision,
    'approval_request',p_approval_id::text,'success',
    'Owner recorded a workflow approval decision after Agent-first governance revalidation.',
    pg_catalog.jsonb_build_object('payload_sha256',v_approval.payload_sha256,
      'task_id',v_approval.task_id,'decision',p_decision)
  );
  return true;
end;
$fn$;

drop trigger if exists before_agent_office_action_approval_decision_guard
  on public.agent_office_approval_requests;
drop function if exists public.agent_office_guard_action_approval_decision();

create or replace function public.agent_office_decide_action_approval(
  p_approval_id uuid,
  p_decision text,
  p_note text default ''
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_user_id uuid;
  v_owner_id uuid;
  v_initial public.agent_office_approval_requests%rowtype;
  v_approval public.agent_office_approval_requests%rowtype;
  v_agent public.agent_office_agents%rowtype;
  v_task public.agent_office_tasks%rowtype;
  v_envelope public.agent_office_action_approval_envelopes%rowtype;
  v_catalog public.agent_office_action_catalog%rowtype;
  v_grant public.agent_office_tool_grants%rowtype;
  v_payload_json jsonb;
  v_envelope_json jsonb;
begin
  v_user_id:=(select auth.uid());
  if v_user_id is null then
    raise exception 'Authenticated Owner identity required' using errcode='42501';
  end if;
  select o.user_id into v_owner_id
  from public.agent_office_owners o
  where o.user_id=v_user_id
  for share;
  if not found then
    raise exception 'Agent Office Owner authority required' using errcode='42501';
  end if;
  if p_approval_id is null or p_decision is null or p_decision not in ('approved','rejected')
     or pg_catalog.char_length(coalesce(p_note,''))>4000 then
    raise exception 'Action approval decision request is invalid' using errcode='22023';
  end if;

  -- Unlocked discovery only; authoritative locks follow the global order.
  select r.* into v_initial
  from public.agent_office_approval_requests r
  where r.id=p_approval_id;
  if not found or v_initial.request_kind<>'action' or v_initial.task_id is null then
    return false;
  end if;

  -- Global order: Owner authority -> Agent -> grants -> credentials -> Task
  -- -> executions -> Approval -> immutable Envelope.
  select a.* into v_agent
  from public.agent_office_agents a
  where a.id=v_initial.agent_id
  for update;
  if not found or v_agent.department_id is distinct from v_initial.department_id then
    return false;
  end if;

  perform g.id from public.agent_office_tool_grants g
  where g.agent_id=v_agent.id order by g.id for update;
  perform c.id from public.agent_office_runtime_credentials c
  where c.agent_id=v_agent.id order by c.id for update;

  select t.* into v_task
  from public.agent_office_tasks t
  where t.id=v_initial.task_id
  for update;
  if not found or v_task.agent_id is distinct from v_agent.id
     or v_task.department_id is distinct from v_agent.department_id then
    return false;
  end if;

  perform e.id from public.agent_office_executions e
  where e.task_id=v_task.id order by e.id for update;

  select r.* into v_approval
  from public.agent_office_approval_requests r
  where r.id=p_approval_id
  for update;
  if not found or v_approval.request_kind<>'action'
     or v_approval.status<>'pending'
     or v_approval.agent_id is distinct from v_initial.agent_id
     or v_approval.department_id is distinct from v_initial.department_id
     or v_approval.task_id is distinct from v_initial.task_id
     or v_approval.requested_action is distinct from v_initial.requested_action
     or v_approval.resource_type is distinct from v_initial.resource_type
     or v_approval.resource_id is distinct from v_initial.resource_id
     or v_approval.payload_sha256 is distinct from v_initial.payload_sha256 then
    return false;
  end if;

  select e.* into v_envelope
  from public.agent_office_action_approval_envelopes e
  where e.approval_request_id=p_approval_id
  for update;
  if not found
     or v_envelope.agent_id is distinct from v_approval.agent_id
     or v_envelope.department_id is distinct from v_approval.department_id
     or v_envelope.task_id is distinct from v_approval.task_id
     or v_envelope.action_key is distinct from v_approval.requested_action
     or v_envelope.resource_type is distinct from v_approval.resource_type
     or v_envelope.resource_id is distinct from v_approval.resource_id
     or v_envelope.payload_sha256 is distinct from v_approval.payload_sha256 then
    return false;
  end if;

  if pg_catalog.encode(public.digest(pg_catalog.convert_to(v_envelope.canonical_payload,'UTF8'),'sha256'),'hex')
       is distinct from v_envelope.payload_sha256
     or pg_catalog.encode(public.digest(pg_catalog.convert_to(v_envelope.canonical_envelope,'UTF8'),'sha256'),'hex')
       is distinct from v_envelope.envelope_sha256 then
    return false;
  end if;

  begin
    v_payload_json:=v_envelope.canonical_payload::jsonb;
    v_envelope_json:=v_envelope.canonical_envelope::jsonb;
  exception when others then
    return false;
  end;

  if pg_catalog.jsonb_typeof(v_payload_json)<>'object'
     or pg_catalog.jsonb_typeof(v_envelope_json)<>'object'
     or (select pg_catalog.count(*) from pg_catalog.jsonb_object_keys(v_envelope_json))<>12
     or v_envelope_json->'agent_id' is distinct from pg_catalog.to_jsonb(v_envelope.agent_id::text)
     or v_envelope_json->'catalog_version' is distinct from pg_catalog.to_jsonb(v_envelope.catalog_version)
     or v_envelope_json->'department_id' is distinct from pg_catalog.to_jsonb(v_envelope.department_id::text)
     or v_envelope_json->'grant_scope' is distinct from pg_catalog.to_jsonb(v_envelope.grant_scope)
     or v_envelope_json->'payload_sha256' is distinct from pg_catalog.to_jsonb(v_envelope.payload_sha256)
     or v_envelope_json->'required_permission_level' is distinct from pg_catalog.to_jsonb(v_envelope.required_permission_level)
     or v_envelope_json->'requested_action' is distinct from pg_catalog.to_jsonb(v_envelope.action_key)
     or v_envelope_json->'resource_type' is distinct from pg_catalog.to_jsonb(v_envelope.resource_type)
     or v_envelope_json->'schema_version' is distinct from pg_catalog.to_jsonb(v_envelope.schema_version)
     or v_envelope_json->'task_id' is distinct from pg_catalog.to_jsonb(v_envelope.task_id::text)
     or v_envelope_json->'tool_key' is distinct from pg_catalog.to_jsonb(v_envelope.tool_key)
     or (v_envelope.resource_id is null and v_envelope_json->'resource_id' is distinct from 'null'::jsonb)
     or (v_envelope.resource_id is not null and v_envelope_json->'resource_id' is distinct from pg_catalog.to_jsonb(v_envelope.resource_id)) then
    return false;
  end if;

  if p_decision='approved' then
    select c.* into v_catalog
    from public.agent_office_action_catalog c
    where c.action_key=v_envelope.action_key;
    if not found or not v_catalog.enabled
       or v_catalog.catalog_version is distinct from v_envelope.catalog_version
       or v_catalog.schema_version is distinct from v_envelope.schema_version
       or v_catalog.tool_key is distinct from v_envelope.tool_key
       or v_catalog.resource_type is distinct from v_envelope.resource_type
       or v_catalog.required_permission_level is distinct from v_envelope.required_permission_level
       or (v_envelope.resource_id is null and not v_catalog.allow_null_resource_id) then
      return false;
    end if;

    if v_agent.status in ('suspended','disabled','failed')
       or v_agent.verification_status<>'verified'
       or v_agent.runtime_status<>'healthy'
       or v_agent.permission_level<v_envelope.required_permission_level
       or v_agent.last_activity_at is null
       or v_agent.last_activity_at < pg_catalog.now()
         - pg_catalog.make_interval(secs=>v_catalog.runtime_freshness_seconds) then
      return false;
    end if;

    if not exists(select 1 from public.agent_office_runtime_credentials c
        where c.agent_id=v_agent.id and c.revoked_at is null and c.expires_at>pg_catalog.now()) then
      return false;
    end if;

    select g.* into v_grant
    from public.agent_office_tool_grants g
    where g.id=v_envelope.tool_grant_id;
    if not found
       or v_grant.agent_id is distinct from v_agent.id
       or v_grant.tool_key is distinct from v_envelope.tool_key
       or v_grant.resource_scope is distinct from v_envelope.grant_scope
       or v_grant.permission_level<v_envelope.required_permission_level
       or v_grant.revoked_at is not null
       or (v_grant.expires_at is not null and v_grant.expires_at<=pg_catalog.now()) then
      return false;
    end if;

    if not v_task.approval_required
       or v_task.status not in ('queued','assigned','blocked')
       or exists(select 1 from public.agent_office_executions e
         where e.task_id=v_task.id and e.status in ('queued','running')) then
      return false;
    end if;
  end if;

  update public.agent_office_approval_requests
  set status=p_decision,
      decided_by=v_user_id,
      decision_note=pg_catalog.left(pg_catalog.btrim(coalesce(p_note,'')),1000),
      decided_at=pg_catalog.now()
  where id=p_approval_id and status='pending';
  if not found then return false; end if;

  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,
    outcome,summary,metadata
  ) values (
    v_approval.department_id,v_user_id,null,'approval.action_'||p_decision,
    'approval_request',p_approval_id::text,'success',
    'Owner recorded an envelope-aware action approval decision after exact grant, catalog, Agent and task revalidation.',
    pg_catalog.jsonb_build_object(
      'action_key',v_envelope.action_key,'tool_key',v_envelope.tool_key,
      'tool_grant_id',v_envelope.tool_grant_id,'grant_scope',v_envelope.grant_scope,
      'required_permission_level',v_envelope.required_permission_level,
      'task_id',v_envelope.task_id,'payload_sha256',v_envelope.payload_sha256,
      'envelope_sha256',v_envelope.envelope_sha256,'decision',p_decision
    )
  );
  return true;
end;
$fn$;

revoke all on function public.agent_office_decide_action_approval(uuid,text,text)
  from public,anon;
grant execute on function public.agent_office_decide_action_approval(uuid,text,text)
  to authenticated;

comment on function public.agent_office_decide_action_approval(uuid,text,text) is
  'Owner-only action decision. Approval revalidates the exact immutable envelope, catalog, grant, Agent runtime and task. Rejection remains possible when authorization has become stale.';

commit;

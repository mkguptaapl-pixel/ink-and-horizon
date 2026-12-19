-- ORVANIA: trusted server-side action approval request creation.
-- The RPC is service_role-only. Browser-facing callers must never receive a service/secret key.
-- CI applies this migration only to disposable PostgreSQL.

begin;

create or replace function public.agent_office_request_action_approval(
  p_requested_by uuid,
  p_agent_id uuid,
  p_task_id uuid,
  p_action_key text,
  p_resource_id text,
  p_grant_scope text,
  p_request_summary text,
  p_payload_sha256 text,
  p_envelope_sha256 text,
  p_canonical_payload text,
  p_canonical_envelope text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $fn$
declare
  v_initial_department uuid;
  v_department_id uuid;
  v_owner_user uuid;
  v_is_owner boolean := false;
  v_user_permission smallint;
  v_catalog public.agent_office_action_catalog%rowtype;
  v_agent public.agent_office_agents%rowtype;
  v_grant public.agent_office_tool_grants%rowtype;
  v_credential public.agent_office_runtime_credentials%rowtype;
  v_task public.agent_office_tasks%rowtype;
  v_payload_json jsonb;
  v_envelope_json jsonb;
  v_approval_id uuid;
begin
  if p_requested_by is null or p_agent_id is null or p_task_id is null
     or p_action_key is null or p_action_key !~ '^[a-z0-9][a-z0-9._:-]{1,119}$'
     or p_grant_scope is null or pg_catalog.char_length(p_grant_scope) not between 1 and 240
     or p_grant_scope ~ '[*?]'
     or (p_resource_id is not null and pg_catalog.char_length(p_resource_id) not between 1 and 1024)
     or p_request_summary is null or pg_catalog.char_length(pg_catalog.btrim(p_request_summary)) not between 2 and 1000
     or p_payload_sha256 is null or p_payload_sha256 !~ '^[a-f0-9]{64}$'
     or p_envelope_sha256 is null or p_envelope_sha256 !~ '^[a-f0-9]{64}$'
     or p_canonical_payload is null or pg_catalog.octet_length(p_canonical_payload) not between 2 and 16384
     or p_canonical_envelope is null or pg_catalog.octet_length(p_canonical_envelope) not between 2 and 32768 then
    raise exception 'Action approval request parameters are invalid'
      using errcode='22023';
  end if;

  -- Unlocked Agent discovery supplies the department for the authority-row lock.
  select a.department_id into v_initial_department
  from public.agent_office_agents a
  where a.id=p_agent_id;
  if not found then
    raise exception 'Requested Agent does not exist' using errcode='42501';
  end if;

  -- Authority row is locked before Agent. No other governance path locks
  -- Agent and then takes a membership/Owner row lock.
  select o.user_id into v_owner_user
  from public.agent_office_owners o
  where o.user_id=p_requested_by
  for share;
  v_is_owner:=found;

  if not v_is_owner then
    select m.permission_level into v_user_permission
    from public.agent_office_memberships m
    where m.user_id=p_requested_by
      and m.department_id=v_initial_department
      and m.is_active
    for share;
    if not found or v_user_permission<3 then
      raise exception 'Active department L3 or Owner authority is required'
        using errcode='42501';
    end if;
  end if;

  select c.* into v_catalog
  from public.agent_office_action_catalog c
  where c.action_key=p_action_key;
  if not found or not v_catalog.enabled then
    raise exception 'Action is not enabled in the server-owned action catalog'
      using errcode='42501';
  end if;
  if p_resource_id is null and not v_catalog.allow_null_resource_id then
    raise exception 'This action requires a resource ID'
      using errcode='22023';
  end if;

  -- Lock order: authority row -> Agent -> all grants -> all credentials -> Task
  -- -> all executions for that Task -> new Approval -> immutable Envelope.
  select a.* into v_agent
  from public.agent_office_agents a
  where a.id=p_agent_id
  for update;
  if not found or v_agent.department_id is distinct from v_initial_department
     or v_agent.status in ('suspended','disabled','failed')
     or v_agent.verification_status<>'verified'
     or v_agent.runtime_status<>'healthy'
     or v_agent.permission_level<v_catalog.required_permission_level
     or v_agent.last_activity_at is null
     or v_agent.last_activity_at < pg_catalog.now()
       - pg_catalog.make_interval(secs=>v_catalog.runtime_freshness_seconds) then
    raise exception 'Agent is not verified, healthy, sufficiently privileged or recently active'
      using errcode='42501';
  end if;
  v_department_id:=v_agent.department_id;

  perform g.id from public.agent_office_tool_grants g
  where g.agent_id=p_agent_id
  order by g.id
  for update;

  perform c.id from public.agent_office_runtime_credentials c
  where c.agent_id=p_agent_id
  order by c.id
  for update;
  select c.* into v_credential
  from public.agent_office_runtime_credentials c
  where c.agent_id=p_agent_id
    and c.revoked_at is null
    and c.expires_at>pg_catalog.now()
  order by c.created_at desc,c.id
  limit 1;
  if not found then
    raise exception 'Agent has no active runtime credential'
      using errcode='42501';
  end if;

  select g.* into v_grant
  from public.agent_office_tool_grants g
  where g.agent_id=p_agent_id
    and g.tool_key=v_catalog.tool_key
    and g.resource_scope=p_grant_scope
    and g.revoked_at is null
    and (g.expires_at is null or g.expires_at>pg_catalog.now())
  order by g.id
  limit 1
  for update;
  if not found or v_grant.permission_level<v_catalog.required_permission_level then
    raise exception 'No active exact-scope tool grant satisfies the catalog permission'
      using errcode='42501';
  end if;

  select t.* into v_task
  from public.agent_office_tasks t
  where t.id=p_task_id
  for update;
  if not found or v_task.agent_id is distinct from p_agent_id
     or v_task.department_id is distinct from v_department_id
     or not v_task.approval_required
     or v_task.status not in ('queued','assigned','blocked') then
    raise exception 'Task is not approval-eligible or is not assigned to this Agent'
      using errcode='42501';
  end if;

  perform e.id from public.agent_office_executions e
  where e.task_id=p_task_id
  order by e.id
  for update;
  if exists(select 1 from public.agent_office_executions e
      where e.task_id=p_task_id and e.status in ('queued','running')) then
    raise exception 'Task has an active execution'
      using errcode='55000';
  end if;

  if pg_catalog.encode(public.digest(pg_catalog.convert_to(p_canonical_payload,'UTF8'),'sha256'),'hex')
       is distinct from p_payload_sha256
     or pg_catalog.encode(public.digest(pg_catalog.convert_to(p_canonical_envelope,'UTF8'),'sha256'),'hex')
       is distinct from p_envelope_sha256 then
    raise exception 'Canonical payload or envelope SHA-256 does not match the supplied bytes'
      using errcode='22023';
  end if;

  begin
    v_payload_json:=p_canonical_payload::jsonb;
    v_envelope_json:=p_canonical_envelope::jsonb;
  exception when others then
    raise exception 'Canonical payload and envelope must be valid JSON'
      using errcode='22023';
  end;

  if pg_catalog.jsonb_typeof(v_payload_json)<>'object'
     or pg_catalog.jsonb_typeof(v_envelope_json)<>'object'
     or (select pg_catalog.count(*) from pg_catalog.jsonb_object_keys(v_envelope_json))<>12
     or v_envelope_json->'agent_id' is distinct from pg_catalog.to_jsonb(p_agent_id::text)
     or v_envelope_json->'catalog_version' is distinct from pg_catalog.to_jsonb(v_catalog.catalog_version)
     or v_envelope_json->'department_id' is distinct from pg_catalog.to_jsonb(v_department_id::text)
     or v_envelope_json->'grant_scope' is distinct from pg_catalog.to_jsonb(p_grant_scope)
     or v_envelope_json->'payload_sha256' is distinct from pg_catalog.to_jsonb(p_payload_sha256)
     or v_envelope_json->'required_permission_level' is distinct from pg_catalog.to_jsonb(v_catalog.required_permission_level)
     or v_envelope_json->'requested_action' is distinct from pg_catalog.to_jsonb(p_action_key)
     or v_envelope_json->'resource_type' is distinct from pg_catalog.to_jsonb(v_catalog.resource_type)
     or v_envelope_json->'schema_version' is distinct from pg_catalog.to_jsonb(v_catalog.schema_version)
     or v_envelope_json->'task_id' is distinct from pg_catalog.to_jsonb(p_task_id::text)
     or v_envelope_json->'tool_key' is distinct from pg_catalog.to_jsonb(v_catalog.tool_key)
     or (p_resource_id is null and v_envelope_json->'resource_id' is distinct from 'null'::jsonb)
     or (p_resource_id is not null and v_envelope_json->'resource_id' is distinct from pg_catalog.to_jsonb(p_resource_id)) then
    raise exception 'Canonical envelope fields do not match server-derived action, Agent, task, catalog and grant values'
      using errcode='22023';
  end if;

  insert into public.agent_office_approval_requests(
    agent_id,department_id,task_id,requested_action,resource_type,resource_id,
    request_summary,payload_sha256,requested_by,request_kind
  ) values (
    p_agent_id,v_department_id,p_task_id,p_action_key,v_catalog.resource_type,p_resource_id,
    pg_catalog.btrim(p_request_summary),p_payload_sha256,p_requested_by,'action'
  ) returning id into v_approval_id;

  insert into public.agent_office_action_approval_envelopes(
    approval_request_id,schema_version,catalog_version,action_key,
    agent_id,department_id,task_id,tool_grant_id,tool_key,
    resource_type,resource_id,grant_scope,required_permission_level,
    payload_sha256,envelope_sha256,canonical_payload,canonical_envelope
  ) values (
    v_approval_id,v_catalog.schema_version,v_catalog.catalog_version,p_action_key,
    p_agent_id,v_department_id,p_task_id,v_grant.id,v_catalog.tool_key,
    v_catalog.resource_type,p_resource_id,p_grant_scope,v_catalog.required_permission_level,
    p_payload_sha256,p_envelope_sha256,p_canonical_payload,p_canonical_envelope
  );

  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,
    outcome,summary,metadata
  ) values (
    v_department_id,p_requested_by,null,'approval.action_requested',
    'approval_request',v_approval_id::text,'success',
    'Trusted server path created an immutable action approval request.',
    pg_catalog.jsonb_build_object(
      'action_key',p_action_key,'tool_key',v_catalog.tool_key,
      'grant_scope',p_grant_scope,'resource_id',p_resource_id,
      'required_permission_level',v_catalog.required_permission_level,
      'tool_grant_id',v_grant.id,'task_id',p_task_id,
      'payload_sha256',p_payload_sha256,'envelope_sha256',p_envelope_sha256
    )
  );

  return v_approval_id;
end;
$fn$;

revoke all on function public.agent_office_request_action_approval(
  uuid,uuid,uuid,text,text,text,text,text,text,text,text
) from public,anon,authenticated;
grant execute on function public.agent_office_request_action_approval(
  uuid,uuid,uuid,text,text,text,text,text,text,text,text
) to service_role;

comment on function public.agent_office_request_action_approval(
  uuid,uuid,uuid,text,text,text,text,text,text,text,text
) is
  'Server-only action approval creation. Caller identity must be derived from verified Auth by the Edge Function; service_role-only EXECUTE is mandatory.';

commit;

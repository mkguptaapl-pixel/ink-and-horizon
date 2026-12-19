-- ORVANIA Agent Tool Authorization preflight.
-- This is an authorization decision only; it never executes an external connector action.

begin;

create or replace function public.agent_office_authorize_tool_call(
  p_token_hash text,
  p_tool_key text,
  p_resource_type text,
  p_resource_id text,
  p_requested_action text,
  p_payload_sha256 text,
  p_task_id uuid,
  p_approval_request_id uuid
)
returns jsonb
language plpgsql security definer
set search_path = ''
as $fn$
declare
  v_agent_id uuid;
  v_department_id uuid;
  v_agent_permission_level smallint;
  v_reason text:='authorized';
  v_allowed boolean:=false;
  v_scope text;
begin
  if coalesce(
       nullif(pg_catalog.current_setting('request.jwt.claim.role',true),''),
       nullif((nullif(pg_catalog.current_setting('request.jwt.claims',true),'')::jsonb ->> 'role'),''),
       ''
     )<>'service_role' then
    raise exception 'Runtime service role required' using errcode='42501';
  end if;

  if p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}$'
     or p_tool_key is null or p_tool_key !~ '^[a-z0-9][a-z0-9._:-]{1,119}$'
     or p_resource_type is null or p_resource_type !~ '^[a-z][a-z0-9_-]{1,79}$'
     or p_resource_id is null or pg_catalog.char_length(p_resource_id) not between 1 and 200
     or p_requested_action is null or p_requested_action !~ '^[a-z][a-z0-9._:-]{1,119}$'
     or p_payload_sha256 is null or p_payload_sha256 !~ '^[a-f0-9]{64}$'
     or p_task_id is null or p_approval_request_id is null then
    raise exception 'Tool authorization request is invalid' using errcode='22023';
  end if;

  v_scope:=p_resource_type||':'||p_resource_id;

  select c.agent_id into v_agent_id
  from public.agent_office_runtime_credentials c
  where c.token_hash=p_token_hash and c.revoked_at is null
    and c.expires_at>pg_catalog.now();
  if not found then
    v_reason:='credential_invalid';
  else
    select a.department_id, a.permission_level into v_department_id, v_agent_permission_level
    from public.agent_office_agents a
    where a.id=v_agent_id and a.status='busy'
      and a.verification_status='verified' and a.runtime_status='healthy'
      and a.status not in ('suspended','disabled','failed');
    if not found then
      v_reason:='agent_not_eligible';
    elsif v_agent_permission_level < 3 then
      v_reason:='agent_permission_level_below_l3';
    elsif not exists(
      select 1 from public.agent_office_tasks t
      where t.id=p_task_id and t.agent_id=v_agent_id
        and t.department_id=v_department_id and t.status='running'
        and t.approval_required=true
    ) then
      v_reason:='task_not_running_or_not_approved_required';
    elsif not exists(
      select 1 from public.agent_office_tool_grants g
      where g.agent_id=v_agent_id and g.tool_key=p_tool_key
        and g.resource_scope=v_scope and g.permission_level>=3
        and g.revoked_at is null
        and (g.expires_at is null or g.expires_at>pg_catalog.now())
    ) then
      v_reason:='active_l3_tool_grant_missing';
    elsif not exists(
      select 1 from public.agent_office_approval_requests r
      where r.id=p_approval_request_id and r.agent_id=v_agent_id
        and r.department_id=v_department_id and r.task_id=p_task_id
        and r.requested_action=p_requested_action
        and r.resource_type=p_resource_type and r.resource_id=p_resource_id
        and r.payload_sha256=p_payload_sha256 and r.status='approved'
        and r.decided_at is not null and r.decided_by is not null
    ) then
      v_reason:='matching_owner_approval_missing';
    else
      v_allowed:=true;
    end if;
  end if;

  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,
    outcome,summary,metadata
  ) values (
    v_department_id,null,v_agent_id,'tool.authorization_checked','tool_action',
    p_tool_key||':'||p_requested_action,
    case when v_allowed then 'success' else 'denied' end,
    case when v_allowed
      then 'Runtime preflight authorized an exact, Owner-approved tool/resource/task tuple; no external action was executed.'
      else 'Runtime preflight denied a tool/resource/task authorization request.'
    end,
    pg_catalog.jsonb_build_object(
      'reason',v_reason,'resource_scope',v_scope,
      'task_id',p_task_id,'approval_request_id',p_approval_request_id
    )
  );

  return pg_catalog.jsonb_build_object('allowed',v_allowed,'reason',v_reason);
end;
$fn$;

revoke all on function public.agent_office_authorize_tool_call(text,text,text,text,text,text,uuid,uuid)
  from public,anon,authenticated;
grant execute on function public.agent_office_authorize_tool_call(text,text,text,text,text,text,uuid,uuid)
  to service_role;

commit;

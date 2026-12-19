-- Trusted server-side action approval request RPC security tests.
-- Ephemeral PostgreSQL CI only. Synthetic users and actions; never run on hosted projects.

grant select on public.agent_office_agents, public.agent_office_tool_grants,
  public.agent_office_runtime_credentials, public.agent_office_action_catalog
  to service_role;
grant select,insert on public.agent_office_tasks, public.agent_office_approval_requests
  to service_role;
grant usage on schema auth to service_role;
grant execute on function auth.uid() to service_role;

do $rpc_acl$
begin
  if has_table_privilege('authenticated','public.agent_office_approval_requests','INSERT')
     or has_table_privilege('authenticated','public.agent_office_approval_requests','UPDATE')
     or has_table_privilege('authenticated','public.agent_office_approval_requests','DELETE')
     or has_table_privilege('anon','public.agent_office_approval_requests','INSERT')
     or has_table_privilege('anon','public.agent_office_approval_requests','UPDATE')
     or has_table_privilege('anon','public.agent_office_approval_requests','DELETE') then
    raise exception 'Browser roles must not write or directly decide approval requests';
  end if;
  if not has_function_privilege('service_role',
      'public.agent_office_request_action_approval(uuid,uuid,uuid,text,text,text,text,text,text,text,text)','EXECUTE')
     or has_function_privilege('authenticated',
      'public.agent_office_request_action_approval(uuid,uuid,uuid,text,text,text,text,text,text,text,text)','EXECUTE')
     or has_function_privilege('anon',
      'public.agent_office_request_action_approval(uuid,uuid,uuid,text,text,text,text,text,text,text,text)','EXECUTE') then
    raise exception 'Action approval request RPC must be executable only by service_role';
  end if;
  if not has_function_privilege('authenticated',
      'public.agent_office_decide_action_approval(uuid,text,text)','EXECUTE')
     or has_function_privilege('anon',
      'public.agent_office_decide_action_approval(uuid,text,text)','EXECUTE') then
    raise exception 'Envelope-aware action decision RPC must be authenticated-Owner only';
  end if;
end;
$rpc_acl$;

-- Prepare a verified, healthy synthetic Agent and one active runtime credential.
create temporary table action_rpc_credential_ref(credential_id uuid, token text);
grant select,insert on action_rpc_credential_ref to authenticated,service_role;
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
update public.agent_office_agents
set verification_status='verified',
    runtime_identity='synthetic-runtime:ORV-TECH-002',
    runtime_status='healthy',
    permission_level=3,
    last_activity_at=pg_catalog.now(),
    last_verified_at=pg_catalog.now(),
    verification_evidence_ref='evidence://synthetic-action-request-review'
where agent_key='ORV-TECH-002';
insert into action_rpc_credential_ref(credential_id,token)
select credential_id,token
from public.agent_office_issue_runtime_credential(
  (select id from public.agent_office_agents where agent_key='ORV-TECH-002'),
  pg_catalog.now()+interval '1 day'
);
commit;

-- The L5-created exact grant and enabled catalog row were prepared by the schema-security test.
do $fixtures$
declare v_agent uuid;
begin
  select id into v_agent from public.agent_office_agents where agent_key='ORV-TECH-002';
  if not exists(select 1 from public.agent_office_action_catalog
      where action_key='test.action' and enabled and tool_key='approval.test'
        and required_permission_level=3 and catalog_version=1 and schema_version=1) then
    raise exception 'Synthetic enabled action catalog fixture is missing';
  end if;
  if not exists(select 1 from public.agent_office_tool_grants
      where agent_id=v_agent and tool_key='approval.test'
        and resource_scope='department:technology' and permission_level>=3
        and revoked_at is null and (expires_at is null or expires_at>pg_catalog.now())) then
    raise exception 'Synthetic exact active tool grant fixture is missing';
  end if;
  if not exists(select 1 from action_rpc_credential_ref) then
    raise exception 'Synthetic runtime credential fixture is missing';
  end if;
end;
$fixtures$;

create temporary table action_rpc_task_ref(task_id uuid);
grant select,insert on action_rpc_task_ref to authenticated,service_role;
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
with created_task as (
  insert into public.agent_office_tasks(
    department_id,agent_id,title,approval_required,created_by,assigned_by
  )
  select a.department_id,a.id,'Synthetic service-only action request RPC',true,auth.uid(),auth.uid()
  from public.agent_office_agents a where a.agent_key='ORV-TECH-002'
  returning id
)
insert into action_rpc_task_ref(task_id) select id from created_task;
commit;

create temporary table action_rpc_approval_ref(approval_id uuid);
grant select,insert on action_rpc_approval_ref to authenticated,service_role;

-- The server-only RPC derives tool, resource type, permission, catalog version and grant ID.
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
do $request$
declare
  v_agent uuid;
  v_department uuid;
  v_task uuid;
  v_payload text := '{"operation":"read"}';
  v_payload_sha text;
  v_envelope text;
  v_envelope_sha text;
  v_approval uuid;
begin
  select id,department_id into v_agent,v_department
  from public.agent_office_agents where agent_key='ORV-TECH-002';
  select task_id into v_task from action_rpc_task_ref;

  v_payload_sha:=pg_catalog.encode(public.digest(pg_catalog.convert_to(v_payload,'UTF8'),'sha256'),'hex');
  v_envelope:='{"agent_id":"' || v_agent::text ||
    '","catalog_version":1,"department_id":"' || v_department::text ||
    '","grant_scope":"department:technology","payload_sha256":"' || v_payload_sha ||
    '","required_permission_level":3,"requested_action":"test.action","resource_id":"technology",' ||
    '"resource_type":"department","schema_version":1,"task_id":"' || v_task::text ||
    '","tool_key":"approval.test"}';
  v_envelope_sha:=pg_catalog.encode(public.digest(pg_catalog.convert_to(v_envelope,'UTF8'),'sha256'),'hex');

  v_approval:=public.agent_office_request_action_approval(
    '77777777-7777-4777-8777-777777777777',
    v_agent,v_task,'test.action','technology','department:technology',
    'Synthetic trusted server action request',
    v_payload_sha,v_envelope_sha,v_payload,v_envelope
  );
  insert into action_rpc_approval_ref values(v_approval);
end;
$request$;
commit;

do $persisted$
declare v_approval uuid;
begin
  select approval_id into v_approval from action_rpc_approval_ref;
  if not exists(select 1 from public.agent_office_approval_requests
      where id=v_approval and request_kind='action' and status='pending'
        and requested_by='77777777-7777-4777-8777-777777777777'
        and requested_action='test.action' and payload_sha256 is not null) then
    raise exception 'Trusted request RPC did not create a pending action approval for the verified requester';
  end if;
  if not exists(select 1 from public.agent_office_action_approval_envelopes
      where approval_request_id=v_approval
        and action_key='test.action' and tool_key='approval.test'
        and resource_type='department' and resource_id='technology'
        and grant_scope='department:technology'
        and required_permission_level=3
        and payload_sha256=(select payload_sha256 from public.agent_office_approval_requests where id=v_approval)
        and envelope_sha256=pg_catalog.encode(public.digest(pg_catalog.convert_to(canonical_envelope,'UTF8'),'sha256'),'hex')) then
    raise exception 'Trusted request RPC did not persist the exact immutable action envelope and digest';
  end if;
  if not exists(select 1 from public.agent_office_audit_events
      where action='approval.action_requested' and target_id=v_approval::text
        and actor_user_id='77777777-7777-4777-8777-777777777777') then
    raise exception 'Action request RPC did not audit the verified human requester';
  end if;
end;
$persisted$;

-- An L1 user and a mismatched grant scope cannot create action requests.
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $negative$
declare
  v_agent uuid; v_task uuid; v_payload text:='{"operation":"read"}';
  v_payload_sha text; v_envelope text; v_envelope_sha text;
begin
  select id into v_agent from public.agent_office_agents where agent_key='ORV-TECH-002';
  select task_id into v_task from action_rpc_task_ref;
  v_payload_sha:=pg_catalog.encode(public.digest(pg_catalog.convert_to(v_payload,'UTF8'),'sha256'),'hex');
  v_envelope:='{"agent_id":"' || v_agent::text ||
    '","catalog_version":1,"department_id":"' ||
    (select department_id::text from public.agent_office_agents where id=v_agent) ||
    '","grant_scope":"department:technology","payload_sha256":"' || v_payload_sha ||
    '","required_permission_level":3,"requested_action":"test.action","resource_id":"technology",' ||
    '"resource_type":"department","schema_version":1,"task_id":"' || v_task::text ||
    '","tool_key":"approval.test"}';
  v_envelope_sha:=pg_catalog.encode(public.digest(pg_catalog.convert_to(v_envelope,'UTF8'),'sha256'),'hex');

  begin
    perform public.agent_office_request_action_approval(
      '99999999-9999-4999-8999-999999999999',
      v_agent,v_task,'test.action','technology','department:technology',
      'L1 user must be rejected',v_payload_sha,v_envelope_sha,v_payload,v_envelope
    );
    raise exception 'L1 user unexpectedly created an action request';
  exception when insufficient_privilege then null;
  end;

  begin
    perform public.agent_office_request_action_approval(
      '77777777-7777-4777-8777-777777777777',
      v_agent,v_task,'test.action','technology','department:other',
      'Mismatched scope must be rejected',v_payload_sha,v_envelope_sha,v_payload,v_envelope
    );
    raise exception 'Mismatched exact grant scope unexpectedly created an action request';
  exception when insufficient_privilege then null;
  end;

  begin
    perform public.agent_office_request_action_approval(
      '77777777-7777-4777-8777-777777777777',
      v_agent,v_task,'test.action','technology','department:technology',
      'Mismatched digest must be rejected',repeat('f',64),v_envelope_sha,v_payload,v_envelope
    );
    raise exception 'Mismatched payload digest unexpectedly created an action request';
  exception when invalid_parameter_value then null;
  end;
end;
$negative$;
commit;

-- The generic workflow decision path cannot approve an action-kind request.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
do $generic_path$
declare v_approval uuid; v_result boolean;
begin
  select approval_id into v_approval from action_rpc_approval_ref;
  v_result:=public.agent_office_decide_approval(v_approval,'approved','Generic path must not decide action requests');
  if v_result then raise exception 'Generic workflow decision RPC approved an action request'; end if;
  if not exists(select 1 from public.agent_office_approval_requests where id=v_approval and status='pending') then
    raise exception 'Generic workflow path changed action approval status';
  end if;
end;
$generic_path$;
rollback;

-- A non-Owner cannot decide an action envelope, even when the requester is L3.
begin;
set local role authenticated;
set local request.jwt.claim.sub='77777777-7777-4777-8777-777777777777';
do $non_owner$
declare v_approval uuid;
begin
  select approval_id into v_approval from action_rpc_approval_ref;
  begin
    perform public.agent_office_decide_action_approval(v_approval,'approved','Non-Owner must be denied');
    raise exception 'Non-Owner unexpectedly decided an action request';
  exception when insufficient_privilege then null;
  end;
end;
$non_owner$;
rollback;

-- Owner approval revalidates Agent health at decision time, then records human attribution.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
do $owner_approve$
declare v_approval uuid; v_agent uuid; v_result boolean;
begin
  select approval_id into v_approval from action_rpc_approval_ref;
  select agent_id into v_agent from public.agent_office_approval_requests where id=v_approval;
  update public.agent_office_agents
    set verification_status='pending',runtime_status='unhealthy'
    where id=v_agent;
  v_result:=public.agent_office_decide_action_approval(v_approval,'approved','Must reject stale verification');
  if v_result then raise exception 'Action approval succeeded with an unhealthy/unverified Agent'; end if;

  update public.agent_office_agents
    set verification_status='verified',runtime_status='healthy',
        last_activity_at=pg_catalog.now(),last_verified_at=pg_catalog.now()
    where id=v_agent;
  v_result:=public.agent_office_decide_action_approval(v_approval,'approved','Owner reviewed exact immutable envelope');
  if not v_result then raise exception 'Owner could not approve a valid exact action envelope'; end if;
end;
$owner_approve$;
commit;

do $approved$
declare v_approval uuid;
begin
  select approval_id into v_approval from action_rpc_approval_ref;
  if not exists(select 1 from public.agent_office_approval_requests
      where id=v_approval and status='approved'
        and decided_by='66666666-6666-4666-8666-666666666666'
        and decided_at is not null) then
    raise exception 'Owner action approval decision was not persisted';
  end if;
  if not exists(select 1 from public.agent_office_audit_events
      where action='approval.action_approved' and target_id=v_approval::text
        and actor_user_id='66666666-6666-4666-8666-666666666666'
        and actor_agent_id is null) then
    raise exception 'Action approval audit did not preserve human Owner attribution';
  end if;
end;
$approved$;

-- A second pending action can be rejected even after its exact grant is revoked.
create temporary table action_rpc_second_task_ref(task_id uuid);
grant select,insert on action_rpc_second_task_ref to authenticated,service_role;
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
with created_task as (
  insert into public.agent_office_tasks(
    department_id,agent_id,title,approval_required,created_by,assigned_by
  )
  select a.department_id,a.id,'Synthetic revoked-grant rejection task',true,auth.uid(),auth.uid()
  from public.agent_office_agents a where a.agent_key='ORV-TECH-002'
  returning id
)
insert into action_rpc_second_task_ref(task_id) select id from created_task;
commit;

create temporary table action_rpc_second_approval_ref(approval_id uuid);
grant select,insert on action_rpc_second_approval_ref to authenticated,service_role;
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $second_request$
declare
  v_agent uuid; v_department uuid; v_task uuid;
  v_payload text:='{"operation":"read"}';
  v_payload_sha text; v_envelope text; v_envelope_sha text; v_approval uuid;
begin
  select id,department_id into v_agent,v_department from public.agent_office_agents where agent_key='ORV-TECH-002';
  select task_id into v_task from action_rpc_second_task_ref;
  v_payload_sha:=pg_catalog.encode(public.digest(pg_catalog.convert_to(v_payload,'UTF8'),'sha256'),'hex');
  v_envelope:='{"agent_id":"' || v_agent::text ||
    '","catalog_version":1,"department_id":"' || v_department::text ||
    '","grant_scope":"department:technology","payload_sha256":"' || v_payload_sha ||
    '","required_permission_level":3,"requested_action":"test.action","resource_id":"technology",' ||
    '"resource_type":"department","schema_version":1,"task_id":"' || v_task::text ||
    '","tool_key":"approval.test"}';
  v_envelope_sha:=pg_catalog.encode(public.digest(pg_catalog.convert_to(v_envelope,'UTF8'),'sha256'),'hex');
  v_approval:=public.agent_office_request_action_approval(
    '77777777-7777-4777-8777-777777777777',v_agent,v_task,'test.action','technology',
    'department:technology','Synthetic request to test rejection after grant revocation',
    v_payload_sha,v_envelope_sha,v_payload,v_envelope
  );
  insert into action_rpc_second_approval_ref values(v_approval);
end;
$second_request$;
commit;

-- Revoke the exact grant, then ensure approval is refused but Owner rejection remains possible.
begin;
set local role authenticated;
set local request.jwt.claim.sub='12121212-1212-4121-8121-121212121212';
select public.agent_office_revoke_tool_grant(g.id)
from public.agent_office_tool_grants g
join public.agent_office_agents a on a.id=g.agent_id
where a.agent_key='ORV-TECH-002'
  and g.tool_key='approval.test'
  and g.resource_scope='department:technology'
  and g.revoked_at is null;
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
do $owner_reject$
declare v_approval uuid; v_result boolean;
begin
  select approval_id into v_approval from action_rpc_second_approval_ref;
  v_result:=public.agent_office_decide_action_approval(v_approval,'approved','Revoked grant must block approval');
  if v_result then raise exception 'Owner approved an action after its exact grant was revoked'; end if;
  v_result:=public.agent_office_decide_action_approval(v_approval,'rejected','Reject stale action after grant revocation');
  if not v_result then raise exception 'Owner could not reject an action after grant revocation'; end if;
end;
$owner_reject$;
commit;

do $rejected$
declare v_approval uuid;
begin
  select approval_id into v_approval from action_rpc_second_approval_ref;
  if not exists(select 1 from public.agent_office_approval_requests
      where id=v_approval and status='rejected'
        and decided_by='66666666-6666-4666-8666-666666666666') then
    raise exception 'Owner rejection after grant revocation was not persisted';
  end if;
end;
$rejected$;

do $final$
begin
  raise notice 'PASS | service_role-only action request RPC, verified L3 identity, healthy Agent, fresh runtime credential, exact grant, task and canonical digest checks verified.';
end;
$final$;

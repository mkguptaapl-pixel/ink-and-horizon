-- ORVANIA Agent Tool Authorization preflight security tests.
-- Ephemeral PostgreSQL only. Synthetic credentials, task and approval; no external action is executed.

do $$
begin
  if not has_function_privilege('service_role',
      'public.agent_office_authorize_tool_call(text,text,text,text,text,text,uuid,uuid)','EXECUTE') then
    raise exception 'Runtime service role cannot invoke tool authorization preflight';
  end if;
  if has_function_privilege('authenticated',
      'public.agent_office_authorize_tool_call(text,text,text,text,text,text,uuid,uuid)','EXECUTE')
     or has_function_privilege('anon',
      'public.agent_office_authorize_tool_call(text,text,text,text,text,text,uuid,uuid)','EXECUTE') then
    raise exception 'Tool authorization preflight is exposed to browser roles';
  end if;
end;
$$;

create temporary table tool_preflight_credential(credential_id uuid,token text,agent_id uuid);
create temporary table tool_preflight_task(task_id uuid);
create temporary table tool_preflight_approval(approval_id uuid);
create temporary table tool_preflight_grant(grant_id uuid);
grant select,insert on tool_preflight_credential,tool_preflight_task,tool_preflight_approval,tool_preflight_grant
  to authenticated,service_role;

-- Owner prepares one verified Agent, an approval-required task, an exact scoped grant and approval.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
insert into tool_preflight_credential(credential_id,token,agent_id)
select credential_id,token,(select id from public.agent_office_agents where agent_key='ORV-TECH-002')
from public.agent_office_issue_runtime_credential(
  (select id from public.agent_office_agents where agent_key='ORV-TECH-002'),
  pg_catalog.now()+interval '1 day'
);
update public.agent_office_agents
set verification_status='verified',runtime_identity='synthetic-tool-runtime',
    runtime_status='healthy',permission_level=3,last_verified_at=pg_catalog.now(),
    verification_evidence_ref='evidence://synthetic-tool-preflight'
where id=(select agent_id from tool_preflight_credential);
insert into public.agent_office_tasks(department_id,agent_id,title,created_by,assigned_by,approval_required)
select a.department_id,a.id,'Synthetic tool preflight task',auth.uid(),auth.uid(),true
from public.agent_office_agents a where a.id=(select agent_id from tool_preflight_credential);
insert into tool_preflight_task select id from public.agent_office_tasks where title='Synthetic tool preflight task';
insert into public.agent_office_approval_requests(
  agent_id,department_id,task_id,requested_action,resource_type,resource_id,
  request_summary,payload_sha256
)
select a.id,a.department_id,(select task_id from tool_preflight_task),
  'repository.create_issue','repository','mkguptaapl-pixel/ink-and-horizon',
  'Synthetic approval for exact repository operation',
  pg_catalog.encode(public.digest(pg_catalog.convert_to('{"title":"Synthetic issue"}','UTF8'),'sha256'),'hex')
from public.agent_office_agents a where a.id=(select agent_id from tool_preflight_credential);
insert into tool_preflight_approval
select id from public.agent_office_approval_requests where request_summary='Synthetic approval for exact repository operation';
insert into public.agent_office_tool_grants(
  agent_id,tool_key,resource_scope,permission_level,granted_by
)
select agent_id,'github.write','repository:mkguptaapl-pixel/ink-and-horizon',3,auth.uid()
from tool_preflight_credential returning id;
commit;

-- Owner approves the exact task/action/resource/payload tuple, then the runtime starts its assigned task.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
select public.agent_office_decide_approval((select approval_id from tool_preflight_approval),'approved','Synthetic preflight test');
commit;
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
select public.agent_office_ingest_runtime_event(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from tool_preflight_credential),
  '12121212-1212-4212-8212-121212121212','heartbeat',null,'Synthetic heartbeat',''
);
select public.agent_office_ingest_runtime_event(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from tool_preflight_credential),
  '13131313-1313-4313-8313-131313131313','task_started',
  (select task_id from tool_preflight_task),'Synthetic task start',''
);
commit;

-- Exact tool, exact scope, task, approved action and immutable payload digest are required.
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $$
declare v_hash text; v_result jsonb; v_task uuid; v_approval uuid;
begin
 select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') into v_hash from tool_preflight_credential;
 select task_id into v_task from tool_preflight_task;
 select approval_id into v_approval from tool_preflight_approval;

 -- L0 directory registration must not be elevated by a separate L3 tool grant.
 v_result:=public.agent_office_authorize_tool_call(
   v_hash,'github.write','repository','mkguptaapl-pixel/ink-and-horizon',
   'repository.create_issue',
   pg_catalog.encode(public.digest(pg_catalog.convert_to('{"title":"Synthetic issue"}','UTF8'),'sha256'),'hex'),
   v_task,v_approval
 );
 if v_result->>'allowed'<>'false' or v_result->>'reason'<>'agent_permission_level_below_l3'
   then raise exception 'An L0 Agent was authorized by a separate L3 grant: %',v_result; end if;

 -- Explicit Owner promotion is required before the same exact approved operation can pass.
end;
$;
commit;
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
update public.agent_office_agents set permission_level=3
where id=(select agent_id from tool_preflight_credential);
commit;
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $
declare v_hash text; v_result jsonb; v_task uuid; v_approval uuid;
begin
 select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') into v_hash from tool_preflight_credential;
 select task_id into v_task from tool_preflight_task;
 select approval_id into v_approval from tool_preflight_approval;

 v_result:=public.agent_office_authorize_tool_call(
   v_hash,'github.write','repository','mkguptaapl-pixel/ink-and-horizon',
   'repository.create_issue',
   pg_catalog.encode(public.digest(pg_catalog.convert_to('{"title":"Synthetic issue"}','UTF8'),'sha256'),'hex'),
   v_task,v_approval
 );
 if v_result->>'allowed'<>'true' then raise exception 'Exact approved tool call was denied: %',v_result; end if;

 v_result:=public.agent_office_authorize_tool_call(
   v_hash,'github.write','repository','another-owner/another-repo',
   'repository.create_issue',
   pg_catalog.encode(public.digest(pg_catalog.convert_to('{"title":"Synthetic issue"}','UTF8'),'sha256'),'hex'),
   v_task,v_approval
 );
 if v_result->>'allowed'<>'false' then raise exception 'Wrong resource scope was authorized'; end if;

 v_result:=public.agent_office_authorize_tool_call(
   v_hash,'github.write','repository','mkguptaapl-pixel/ink-and-horizon',
   'repository.create_issue',
   pg_catalog.encode(public.digest(pg_catalog.convert_to('{"title":"Changed payload"}','UTF8'),'sha256'),'hex'),
   v_task,v_approval
 );
 if v_result->>'allowed'<>'false' then raise exception 'Changed payload digest was authorized'; end if;
end;
$$;
commit;



-- Agent-level authority is a ceiling: an L3 tool grant cannot elevate an L0 Agent.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
update public.agent_office_agents set permission_level=0
where id=(select agent_id from tool_preflight_credential);
commit;
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $l0_agent_authority$
declare v_hash text; v_result jsonb; v_task uuid; v_approval uuid;
begin
 select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') into v_hash from tool_preflight_credential;
 select task_id into v_task from tool_preflight_task;
 select approval_id into v_approval from tool_preflight_approval;
 v_result:=public.agent_office_authorize_tool_call(
   v_hash,'github.write','repository','mkguptaapl-pixel/ink-and-horizon',
   'repository.create_issue',
   pg_catalog.encode(public.digest(pg_catalog.convert_to('{"title":"Synthetic issue"}','UTF8'),'sha256'),'hex'),
   v_task,v_approval
 );
 if v_result->>'allowed'<>'false' or v_result->>'reason'<>'agent_permission_level_too_low' then
   raise exception 'An L0 Agent was authorized by an L3 tool grant: %',v_result;
 end if;
end;
$;
rollback;

-- A lower-than-L3 grant is never sufficient for an external tool operation.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
insert into public.agent_office_tool_grants(agent_id,tool_key,resource_scope,permission_level,granted_by)
select agent_id,'github.read','repository:mkguptaapl-pixel/ink-and-horizon',2,auth.uid()
from tool_preflight_credential;
commit;
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $$
declare v_hash text; v_result jsonb; v_task uuid; v_approval uuid;
begin
 select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') into v_hash from tool_preflight_credential;
 select task_id into v_task from tool_preflight_task;
 select approval_id into v_approval from tool_preflight_approval;
 v_result:=public.agent_office_authorize_tool_call(
   v_hash,'github.read','repository','mkguptaapl-pixel/ink-and-horizon',
   'repository.create_issue',
   pg_catalog.encode(public.digest(pg_catalog.convert_to('{"title":"Synthetic issue"}','UTF8'),'sha256'),'hex'),
   v_task,v_approval
 );
 if v_result->>'allowed'<>'false' then raise exception 'An L2 grant unexpectedly authorized an external action'; end if;
end;
$l0_agent_authority$;
rollback;

-- Revocation blocks the next preflight check.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
update public.agent_office_tool_grants set revoked_at=pg_catalog.now()
where id=(select id from public.agent_office_tool_grants
  where agent_id=(select agent_id from tool_preflight_credential) and tool_key='github.write');
commit;
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $$
declare v_hash text; v_result jsonb; v_task uuid; v_approval uuid;
begin
 select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') into v_hash from tool_preflight_credential;
 select task_id into v_task from tool_preflight_task;
 select approval_id into v_approval from tool_preflight_approval;
 v_result:=public.agent_office_authorize_tool_call(
   v_hash,'github.write','repository','mkguptaapl-pixel/ink-and-horizon',
   'repository.create_issue',
   pg_catalog.encode(public.digest(pg_catalog.convert_to('{"title":"Synthetic issue"}','UTF8'),'sha256'),'hex'),
   v_task,v_approval
 );
 if v_result->>'allowed'<>'false' then raise exception 'A revoked tool grant unexpectedly authorized an external action'; end if;
end;
$$;
rollback;

select 'PASS' as result,
 'Service-only tool preflight, verified Agent, exact scope, task binding, approved payload digest, minimum L3 grant and revocation gates verified. No external tool was invoked.' as verification;

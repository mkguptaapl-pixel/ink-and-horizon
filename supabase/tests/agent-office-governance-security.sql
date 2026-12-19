-- ORVANIA Agent Office governance/RBAC regression tests.
-- Ephemeral PostgreSQL CI only. Synthetic users and records; never run on production.

do $$
declare t text;
begin
  foreach t in array array[
    'agent_office_owners','agent_office_memberships','agent_office_departments',
    'agent_office_agents','agent_office_agent_skills','agent_office_tool_grants',
    'agent_office_tasks','agent_office_executions','agent_office_approval_requests',
    'agent_office_audit_events'
  ] loop
    if not exists (
      select 1 from pg_catalog.pg_class c
      join pg_catalog.pg_namespace n on n.oid=c.relnamespace
      where n.nspname='public' and c.relname=t and c.relrowsecurity
    ) then raise exception 'Agent Office table % is missing or RLS is disabled',t; end if;
    if has_table_privilege('anon','public.'||t,'SELECT')
       or has_table_privilege('anon','public.'||t,'INSERT')
       or has_table_privilege('anon','public.'||t,'UPDATE')
       or has_table_privilege('anon','public.'||t,'DELETE') then
      raise exception 'anon unexpectedly has privileges on %',t;
    end if;
  end loop;
  if has_function_privilege('anon','public.agent_office_is_owner()','EXECUTE')
     or has_function_privilege('anon','public.agent_office_has_access(uuid,integer)','EXECUTE') then
    raise exception 'anon must not execute Agent Office authorization helpers';
  end if;
  if not has_function_privilege('authenticated','public.agent_office_has_access(uuid,integer)','EXECUTE')
     or not has_function_privilege('authenticated','public.agent_office_set_membership(uuid,uuid,integer,boolean)','EXECUTE') then
    raise exception 'authenticated is missing Agent Office access helper';
  end if;
  if not has_function_privilege('authenticated','public.agent_office_decide_approval(uuid,text,text)','EXECUTE')
     or not has_function_privilege('authenticated','public.agent_office_suspend_agent(uuid,text)','EXECUTE') then
    raise exception 'Owner-controlled Agent Office RPCs are missing';
  end if;
  if has_table_privilege('authenticated','public.agent_office_owners','INSERT')
     or has_table_privilege('authenticated','public.agent_office_owners','UPDATE')
     or has_table_privilege('authenticated','public.agent_office_owners','DELETE')
     or has_table_privilege('authenticated','public.agent_office_memberships','INSERT')
     or has_table_privilege('authenticated','public.agent_office_memberships','UPDATE')
     or has_table_privilege('authenticated','public.agent_office_memberships','DELETE')
     or has_table_privilege('authenticated','public.agent_office_departments','INSERT')
     or has_table_privilege('authenticated','public.agent_office_departments','UPDATE')
     or has_table_privilege('authenticated','public.agent_office_departments','DELETE')
     or has_table_privilege('authenticated','public.agent_office_agents','DELETE')
     or has_table_privilege('authenticated','public.agent_office_agent_skills','UPDATE')
     or has_table_privilege('authenticated','public.agent_office_tool_grants','DELETE')
     or has_table_privilege('authenticated','public.agent_office_tasks','DELETE')
     or has_table_privilege('authenticated','public.agent_office_executions','INSERT')
     or has_table_privilege('authenticated','public.agent_office_executions','UPDATE')
     or has_table_privilege('authenticated','public.agent_office_executions','DELETE')
     or has_table_privilege('authenticated','public.agent_office_approval_requests','UPDATE')
     or has_table_privilege('authenticated','public.agent_office_approval_requests','DELETE')
     or has_table_privilege('authenticated','public.agent_office_audit_events','INSERT')
     or has_table_privilege('authenticated','public.agent_office_audit_events','UPDATE')
     or has_table_privilege('authenticated','public.agent_office_audit_events','DELETE') then
    raise exception 'Owner identity, approval decisions, execution history and audit events must not be directly mutable by browser roles';
  end if;
  if (select count(*) from public.agent_office_departments) <> 8 then
    raise exception 'Exactly eight ORVANIA departments must be provisioned';
  end if;
  if (select count(*) from public.agent_office_agents) <> 32 then
    raise exception 'All 32 canonical Agent profiles must be provisioned in the directory';
  end if;
  if (select count(*) from public.agent_office_audit_events where action='agent.registered') <> 32 then
    raise exception 'Every canonical Agent profile registration must be audited';
  end if;
  if exists(select 1 from public.agent_office_agents a
    left join public.agent_office_agent_skills s on s.agent_id=a.id
    where s.agent_id is null) then
    raise exception 'Every registered Agent must have at least one canonical skill mapping';
  end if;
  if exists(select 1 from public.agent_office_agents
    where status<>'idle' or verification_status<>'unverified'
      or runtime_status<>'not_connected' or permission_level<>0) then
    raise exception 'Seeded profiles must start idle, unverified, not connected and L0';
  end if;
  if exists(select 1 from public.agent_office_agents
    where designation like 'Department Lead%' and permission_level<>0) then
    raise exception 'A Department Lead designation must not grant L5 permissions';
  end if;
end;
$$;

insert into auth.users(id,raw_user_meta_data) values
 ('66666666-6666-4666-8666-666666666666','{"account_type":"staff","full_name":"Synthetic Office Owner"}'),
 ('77777777-7777-4777-8777-777777777777','{"account_type":"staff","full_name":"Synthetic Department Analyst"}'),
 ('88888888-8888-4888-8888-888888888888','{"account_type":"staff","full_name":"Synthetic Department Manager"}'),
 ('99999999-9999-4999-8999-999999999999','{"account_type":"staff","full_name":"Synthetic Other Department User"}'),
 ('12121212-1212-4121-8121-121212121212','{"account_type":"staff","full_name":"Synthetic Department Administrator"}');

insert into public.agent_office_owners(user_id)
values ('66666666-6666-4666-8666-666666666666');

insert into public.agent_office_memberships(user_id,department_id,permission_level)
select '77777777-7777-4777-8777-777777777777',id,3
from public.agent_office_departments where code='technology';
insert into public.agent_office_memberships(user_id,department_id,permission_level)
select '88888888-8888-4888-8888-888888888888',id,4
from public.agent_office_departments where code='technology';
insert into public.agent_office_memberships(user_id,department_id,permission_level)
select '99999999-9999-4999-8999-999999999999',id,1
from public.agent_office_departments where code='finance';
insert into public.agent_office_memberships(user_id,department_id,permission_level)
select '12121212-1212-4121-8121-121212121212',id,5
from public.agent_office_departments where code='technology';

insert into public.agent_office_agents(agent_key,display_name,profile_path,department_id,designation,description)
select 'ORV-TEST-TECH-001','Synthetic QA Agent','.github/agents/test-agent-office-qa.agent.md',id,'QA Specialist','Synthetic test profile'
from public.agent_office_departments where code='technology';
insert into public.agent_office_agents(agent_key,display_name,profile_path,department_id,designation,description)
select 'ORV-TEST-FIN-001','Synthetic Finance Agent','.github/agents/test-agent-office-finance.agent.md',id,'Finance Specialist','Synthetic test profile'
from public.agent_office_departments where code='finance';

-- A profile record must remain unverified and not-running until runtime evidence exists.
do $$
begin
  if exists(select 1 from public.agent_office_agents where verification_status <> 'unverified' or runtime_status <> 'not_connected') then
    raise exception 'New Agent Office profiles must not be treated as verified or running';
  end if;
end;
$$;

-- L3 can see only its own department and request approval, but cannot create tasks.
begin;
set local role authenticated;
set local request.jwt.claim.sub='77777777-7777-4777-8777-777777777777';
do $$
declare v_count integer; v_department uuid; v_agent uuid;
begin
  select id into v_department from public.agent_office_departments where code='technology';
  select id into v_agent from public.agent_office_agents where agent_key='ORV-TEST-TECH-001';
  select count(*) into v_count from public.agent_office_departments;
  if v_count<>1 then raise exception 'Department membership must be scoped to its department'; end if;
  insert into public.agent_office_approval_requests(agent_id,department_id,requested_action,resource_type,request_summary)
  values(v_agent,v_department,'external_publish','publishing_asset','Synthetic approval request');
  begin
    insert into public.agent_office_tasks(department_id,title,created_by)
    values(v_department,'Should be denied',auth.uid());
    raise exception 'L3 unexpectedly created a task';
  exception when insufficient_privilege then null;
  end;
end;
$$;
commit;

-- L4 can create tasks only inside its department.
begin;
set local role authenticated;
set local request.jwt.claim.sub='88888888-8888-4888-8888-888888888888';
insert into public.agent_office_tasks(department_id,title,created_by)
select id,'Synthetic QA task','66666666-6666-4666-8666-666666666666'::uuid
from public.agent_office_departments where code='technology';
do $$
declare v_count integer;
begin
 select count(*) into v_count from public.agent_office_tasks;
 if v_count<>1 then raise exception 'L4 must be able to create a task in its department'; end if;
 if not exists(select 1 from public.agent_office_tasks where created_by=auth.uid()) then
   raise exception 'Task creator identity must be set by the database, not spoofed by the client'; end if;
 begin
   update public.agent_office_tasks set created_by='66666666-6666-4666-8666-666666666666';
   raise exception 'L4 unexpectedly changed immutable task creator identity';
 exception when insufficient_privilege then null;
 end;
 begin
   update public.agent_office_tasks set status='completed';
   raise exception 'L4 unexpectedly marked a task completed without a trusted runtime event or Owner override';
 exception when insufficient_privilege then null;
 end;
 if not exists(select 1 from public.agent_office_audit_events where action='task.created' and target_type='task') then
   raise exception 'Task creation must produce an audit event'; end if;
end;
$$;
commit;

-- L5 is department-scoped: it may manage agents but cannot verify a profile or approve globally.
begin;
set local role authenticated;
set local request.jwt.claim.sub='12121212-1212-4121-8121-121212121212';
do $$
declare v_agent uuid; v_approval uuid; v_grant uuid; v_status text;
begin
 select id into v_agent from public.agent_office_agents where agent_key='ORV-TEST-TECH-001';
 insert into public.agent_office_tool_grants(agent_id,tool_key,resource_scope,permission_level,granted_by)
 values(v_agent,'docs.read','department:technology',1,'66666666-6666-4666-8666-666666666666') returning id into v_grant;
 if not exists(select 1 from public.agent_office_tool_grants where id=v_grant and granted_by=auth.uid()) then
   raise exception 'Tool grant creator identity must be set by the database, not spoofed by the client'; end if;
 update public.agent_office_tool_grants set revoked_at=pg_catalog.now() where id=v_grant;
 begin
   update public.agent_office_tool_grants set revoked_at=null where id=v_grant;
   raise exception 'A revoked tool grant was unexpectedly restored';
 exception when insufficient_privilege then null;
 end;
 begin
   update public.agent_office_tool_grants set resource_scope='repository:other' where id=v_grant;
   raise exception 'A tool grant resource scope was unexpectedly mutable';
 exception when insufficient_privilege then null;
 end;
 if not exists(select 1 from public.agent_office_audit_events where actor_user_id=auth.uid() and action='tool_grant.created')
    or not exists(select 1 from public.agent_office_audit_events where actor_user_id=auth.uid() and action='tool_grant.revoked') then
   raise exception 'Tool grant lifecycle changes must be audited';
 end if;
 insert into public.agent_office_agent_skills(agent_id,skill_id) values(v_agent,'quality-assurance');
 delete from public.agent_office_agent_skills where agent_id=v_agent and skill_id='quality-assurance';
 if not exists(select 1 from public.agent_office_audit_events where actor_user_id=auth.uid() and action='agent_skill.assigned')
    or not exists(select 1 from public.agent_office_audit_events where actor_user_id=auth.uid() and action='agent_skill.removed') then
   raise exception 'Agent skill mapping changes must be audited';
 end if;
 update public.agent_office_agents set status='busy' where id=v_agent;
 if not exists(select 1 from public.agent_office_agents where id=v_agent and status='busy') then
   raise exception 'L5 must be able to manage operational status inside its department';
 end if;
 if not exists(select 1 from public.agent_office_audit_events where actor_user_id=auth.uid() and action='agent.busy') then
   raise exception 'Agent operational status changes must be audited';
 end if;
 -- L5 may change ordinary operational status, but terminal lifecycle states are restricted.
 insert into public.agent_office_tool_grants(agent_id,tool_key,resource_scope,permission_level,granted_by)
 values(v_agent,'ops.status','department:technology',1,auth.uid());
 foreach v_status in array array['suspended','disabled','failed'] loop
   begin
     update public.agent_office_agents set status=v_status where id=v_agent;
     raise exception 'L5 unexpectedly changed Agent status to %; terminal transitions are restricted',v_status;
   exception when insufficient_privilege then null;
   end;
   if not exists(select 1 from public.agent_office_agents where id=v_agent and status='busy')
      or not exists(select 1 from public.agent_office_tool_grants
        where agent_id=v_agent and tool_key='ops.status' and revoked_at is null) then
     raise exception 'A department L5 terminal status attempt unexpectedly changed the Agent or revoked its tool grants';
   end if;
 end loop;
 begin
   update public.agent_office_agents set verification_status='verified' where id=v_agent;
   raise exception 'L5 unexpectedly verified an Agent profile without Owner authority';
 exception when insufficient_privilege then null;
 end;
 begin
   update public.agent_office_agents set last_activity_at=pg_catalog.now() where id=v_agent;
   raise exception 'L5 unexpectedly forged runtime activity evidence';
 exception when insufficient_privilege then null;
 end;
 select id into v_approval from public.agent_office_approval_requests where request_summary='Synthetic approval request';
 begin
   perform public.agent_office_set_membership('99999999-9999-4999-8999-999999999999',
     (select id from public.agent_office_departments where code='technology'),1,true);
   raise exception 'L5 unexpectedly granted department membership';
 exception when insufficient_privilege then null;
 end;
 begin
   perform public.agent_office_decide_approval(v_approval,'approved','Must be denied');
   raise exception 'L5 unexpectedly made an Owner approval decision';
 exception when insufficient_privilege then null;
 end;
end;
$$;
commit;

-- Model Supabase's privileged service-role table access in this isolated PostgreSQL fixture.
grant select, update on public.agent_office_agents, public.agent_office_tool_grants to service_role;

-- The trusted service role may record runtime failure; the trigger must revoke active grants.
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
update public.agent_office_agents set status='failed'
where agent_key='ORV-TEST-TECH-001';
do $service_role_test$
begin
  if not exists(select 1 from public.agent_office_agents
    where agent_key='ORV-TEST-TECH-001' and status='failed') then
    raise exception 'The trusted service role must be able to record runtime failure';
  end if;
  if exists(select 1 from public.agent_office_tool_grants g
    join public.agent_office_agents a on a.id=g.agent_id
    where a.agent_key='ORV-TEST-TECH-001' and g.revoked_at is null) then
    raise exception 'Runtime failure must revoke every active tool grant';
  end if;
end;
$service_role_test$;
commit;

-- Finance member cannot read Technology records.
begin;
set local role authenticated;
set local request.jwt.claim.sub='99999999-9999-4999-8999-999999999999';
do $$
declare v_count integer;
begin
 select count(*) into v_count from public.agent_office_agents;
 if v_count<3
    or exists(select 1 from public.agent_office_agents where department_id <>
      (select id from public.agent_office_departments where code='finance'))
    or not exists(select 1 from public.agent_office_agents where agent_key='ORV-TEST-FIN-001') then
   raise exception 'Cross-department agent access was not denied or Finance directory scope is incomplete';
 end if;
end;
$$;
rollback;

-- Only the explicit Owner can decide approvals and suspend agents; suspension revokes grants.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
do $$
declare v_approval uuid; v_agent uuid; v_grant uuid;
begin
 select id into v_approval from public.agent_office_approval_requests where request_summary='Synthetic approval request';
 select id into v_agent from public.agent_office_agents where agent_key='ORV-TEST-TECH-001';
 if not public.agent_office_set_membership('99999999-9999-4999-8999-999999999999',
   (select id from public.agent_office_departments where code='technology'),1,true) then
   raise exception 'Owner membership assignment RPC failed';
 end if;
 if not exists(select 1 from public.agent_office_memberships where user_id='99999999-9999-4999-8999-999999999999' and permission_level=1 and is_active) then
   raise exception 'Owner membership assignment was not persisted';
 end if;
 begin
   update public.agent_office_agents set verification_status='verified' where id=v_agent;
   raise exception 'Owner unexpectedly verified an Agent without runtime evidence';
 exception when check_violation then null;
 end;
 update public.agent_office_agents
   set status='active',verification_status='verified',runtime_identity='synthetic-runtime-attestation',
       runtime_status='healthy',last_verified_at=pg_catalog.now(),
       verification_evidence_ref='evidence://synthetic-runtime-check'
   where id=v_agent;
 if not exists(select 1 from public.agent_office_agents where id=v_agent and verification_status='verified') then
   raise exception 'Owner verification with complete evidence fields did not persist';
 end if;
 insert into public.agent_office_tool_grants(agent_id,tool_key,resource_scope,permission_level,granted_by)
 values(v_agent,'github.read','repository:synthetic',1,auth.uid()) returning id into v_grant;
 if not public.agent_office_decide_approval(v_approval,'approved','Synthetic owner approval') then
   raise exception 'Owner approval RPC did not approve pending request';
 end if;
 if not public.agent_office_suspend_agent(v_agent,'Synthetic security test') then
   raise exception 'Owner suspend RPC failed';
 end if;
 if not exists(select 1 from public.agent_office_tool_grants where id=v_grant and revoked_at is not null) then
   raise exception 'Agent suspension must revoke active tool grants';
 end if;
 if not exists(select 1 from public.agent_office_audit_events where actor_user_id=auth.uid() and action='agent.suspended' and summary like '%Synthetic security test%') then
   raise exception 'Agent suspension must write an audit event with the supplied reason';
 end if;
end;
$$;
commit;

-- A suspended Agent cannot receive new grants, tasks or approval requests.
begin;
set local role authenticated;
set local request.jwt.claim.sub='12121212-1212-4121-8121-121212121212';
do $$
declare v_agent uuid; v_department uuid;
begin
 select id,department_id into v_agent,v_department from public.agent_office_agents where agent_key='ORV-TEST-TECH-001';
 begin
   insert into public.agent_office_tool_grants(agent_id,tool_key,resource_scope,permission_level,granted_by)
   values(v_agent,'github.write','repository:synthetic',3,auth.uid());
   raise exception 'A suspended Agent unexpectedly received a new tool grant';
 exception when insufficient_privilege then null;
 end;
 begin
   insert into public.agent_office_tasks(department_id,agent_id,title,created_by)
   values(v_department,v_agent,'Must not assign to suspended Agent',auth.uid());
   raise exception 'A task was unexpectedly assigned to a suspended Agent';
 exception when insufficient_privilege then null;
 end;
 begin
   insert into public.agent_office_approval_requests(agent_id,department_id,requested_action,resource_type,request_summary)
   values(v_agent,v_department,'external_publish','publishing_asset','Must not request action for suspended Agent');
   raise exception 'An approval request was unexpectedly created for a suspended Agent';
 exception when insufficient_privilege then null;
 end;
end;
$$;
commit;

-- Department L5 cannot reactivate an Owner-suspended agent.
begin;
set local role authenticated;
set local request.jwt.claim.sub='12121212-1212-4121-8121-121212121212';
do $$
begin
  begin
    update public.agent_office_agents set status='active' where agent_key='ORV-TEST-TECH-001';
    raise exception 'Department L5 unexpectedly reactivated a suspended agent';
  exception when insufficient_privilege then null;
  end;
end;
$$;
commit;
do $$
begin
  if not exists(select 1 from public.agent_office_agents where agent_key='ORV-TEST-TECH-001' and status='suspended') then
    raise exception 'Owner-suspended agent must remain suspended after a department-level reactivation attempt';
  end if;
end;
$$;

select 'PASS' as result,
 'Agent Office RLS, department isolation, L3/L4 boundaries, owner approval, suspension, grant revocation and audit trail verified.' as verification;

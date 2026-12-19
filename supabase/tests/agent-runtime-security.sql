-- ORVANIA Agent Runtime credential and event-ingestion security tests.
-- Ephemeral PostgreSQL CI only. Synthetic identities and tasks; never run on hosted projects.

-- Model the standard Supabase service_role table privileges so trigger tests
-- exercise database authorization rather than failing at table ACL checks.
grant select, update on public.agent_office_agents,
  public.agent_office_tool_grants, public.agent_office_runtime_credentials
  to service_role;

do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname='agent_office_runtime_credentials' and c.relrowsecurity
  ) then raise exception 'Runtime credential table is missing or RLS is disabled'; end if;
  if not exists (
    select 1 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname='agent_office_runtime_events' and c.relrowsecurity
  ) then raise exception 'Runtime event table is missing or RLS is disabled'; end if;
  if has_table_privilege('anon','public.agent_office_runtime_credentials','SELECT')
     or has_table_privilege('authenticated','public.agent_office_runtime_credentials','SELECT')
     or has_table_privilege('authenticated','public.agent_office_runtime_credentials','INSERT')
     or has_table_privilege('authenticated','public.agent_office_runtime_credentials','UPDATE')
     or has_table_privilege('authenticated','public.agent_office_runtime_events','INSERT')
     or has_table_privilege('authenticated','public.agent_office_runtime_events','UPDATE')
     or has_table_privilege('authenticated','public.agent_office_runtime_events','DELETE') then
    raise exception 'Runtime secrets/events are exposed to browser roles';
  end if;
  if not has_function_privilege('authenticated','public.agent_office_issue_runtime_credential(uuid,timestamp with time zone)','EXECUTE')
     or not has_function_privilege('service_role','public.agent_office_ingest_runtime_event(text,uuid,text,uuid,text,text)','EXECUTE') then
    raise exception 'Runtime credential or ingestion RPC privileges are incorrect';
  end if;
  if has_function_privilege('authenticated','public.agent_office_ingest_runtime_event(text,uuid,text,uuid,text,text)','EXECUTE')
     or has_function_privilege('anon','public.agent_office_issue_runtime_credential(uuid,timestamp with time zone)','EXECUTE') then
    raise exception 'Runtime RPCs are exposed to an unauthorized role';
  end if;
end;
$$;

create temporary table issued_runtime_credential (
  credential_id uuid,
  token text,
  agent_id uuid
);
grant select,insert on issued_runtime_credential to authenticated,service_role;
create temporary table runtime_task_ref(task_id uuid);
grant select,insert on runtime_task_ref to authenticated,service_role;
create temporary table approval_task_ref(task_id uuid);
grant select,insert on approval_task_ref to authenticated,service_role;

-- A non-Owner cannot issue a runtime credential.
begin;
set local role authenticated;
set local request.jwt.claim.sub='77777777-7777-4777-8777-777777777777';
do $$
declare v_agent uuid;
begin
  select id into v_agent from public.agent_office_agents where agent_key='ORV-TECH-001';
  begin
    perform * from public.agent_office_issue_runtime_credential(v_agent,pg_catalog.now()+interval '1 day');
    raise exception 'A department member unexpectedly issued a runtime credential';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;

-- Owner issues a one-time 256-bit token for an active synthetic Agent.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
insert into issued_runtime_credential(credential_id,token,agent_id)
select credential_id,token,(select id from public.agent_office_agents where agent_key='ORV-TECH-001')
from public.agent_office_issue_runtime_credential(
  (select id from public.agent_office_agents where agent_key='ORV-TECH-001'),
  pg_catalog.now()+interval '1 day'
);
commit;

do $$
begin
  if not exists(select 1 from issued_runtime_credential where token ~ '^orv_rt_[a-f0-9]{64}$') then
    raise exception 'Runtime credential must be a one-time 256-bit token';
  end if;
  if exists(select 1 from issued_runtime_credential i join public.agent_office_runtime_credentials c
      on c.id=i.credential_id where c.token_hash=i.token) then
    raise exception 'Plaintext runtime token must never be stored';
  end if;
end;
$$;

-- Runtime service can record a heartbeat, but it cannot self-verify the Agent.
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
select public.agent_office_ingest_runtime_event(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from issued_runtime_credential),
  'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa','heartbeat',null,'Heartbeat received',''
);
commit;

do $$
begin
  if not exists(select 1 from public.agent_office_agents a join issued_runtime_credential i on i.agent_id=a.id
    where a.runtime_status='healthy' and a.last_activity_at is not null and a.verification_status='unverified') then
    raise exception 'Heartbeat must update liveness but must not self-verify an Agent';
  end if;
  if (select count(*) from public.agent_office_runtime_events where event_type='heartbeat')<>1 then
    raise exception 'Heartbeat event was not recorded exactly once';
  end if;
end;
$$;

-- A runtime service may update liveness, but it cannot self-verify its own identity.
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $$
begin
  begin
    update public.agent_office_agents
      set verification_status='verified',runtime_identity='forged-runtime',
          last_verified_at=pg_catalog.now(),verification_evidence_ref='forged'
      where id=(select agent_id from issued_runtime_credential);
    raise exception 'Runtime service unexpectedly self-verified an Agent';
  exception when insufficient_privilege then null;
  end;
end;
$$;
commit;


-- Owner attests the runtime after reviewing the heartbeat evidence.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
update public.agent_office_agents a
set verification_status='verified',runtime_identity='synthetic-runtime:ORV-TECH-001',
    runtime_status='healthy',last_verified_at=pg_catalog.now(),
    verification_evidence_ref='evidence://synthetic-heartbeat-review'
where a.id=(select agent_id from issued_runtime_credential);
insert into public.agent_office_tasks(department_id,agent_id,title,created_by,assigned_by,approval_required)
select a.department_id,a.id,'Synthetic runtime task',auth.uid(),auth.uid(),false
from public.agent_office_agents a where a.id=(select agent_id from issued_runtime_credential);
insert into runtime_task_ref select id from public.agent_office_tasks where title='Synthetic runtime task';
commit;

-- L4 cannot manufacture a running task through INSERT or UPDATE.
create temporary table l4_task_state_probe(task_id uuid);
grant select,insert on l4_task_state_probe to authenticated,service_role;
begin;
set local role authenticated;
set local request.jwt.claim.sub='88888888-8888-4888-8888-888888888888';
insert into public.agent_office_tasks(department_id,agent_id,title,status,created_by)
select a.department_id,a.id,'L4 attempted running task','running',auth.uid()
from public.agent_office_agents a where a.id=(select agent_id from issued_runtime_credential);
insert into l4_task_state_probe
select id from public.agent_office_tasks where title='L4 attempted running task';
do $l4_task_state_guard$
declare v_task uuid; v_status text;
begin
  select task_id into v_task from l4_task_state_probe;
  select status into v_status from public.agent_office_tasks where id=v_task;
  if v_status is distinct from 'queued' then
    raise exception 'L4 task INSERT must be forced to queued, got %',v_status;
  end if;
  begin
    update public.agent_office_tasks set status='running' where id=v_task;
    raise exception 'L4 unexpectedly changed task status to running';
  exception when insufficient_privilege then null;
  end;
  if not exists(select 1 from public.agent_office_tasks where id=v_task and status='queued') then
    raise exception 'Denied L4 task status update changed the task lifecycle state';
  end if;
end;
$l4_task_state_guard$;
commit;

-- A verified runtime can start and finish only its own assigned task; event replay is idempotent.
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
select public.agent_office_ingest_runtime_event(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from issued_runtime_credential),
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','task_started',
  (select task_id from runtime_task_ref),
  'Synthetic task started',''
);
select public.agent_office_ingest_runtime_event(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from issued_runtime_credential),
  'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','task_started',
  (select task_id from runtime_task_ref),
  'Synthetic task started',''
);
do $conflicting_event_replay$
declare v_hash text;
begin
  select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex')
    into v_hash from issued_runtime_credential;
  begin
    perform public.agent_office_ingest_runtime_event(
      v_hash,'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb','task_started',
      (select task_id from runtime_task_ref),
      'Conflicting summary with reused event ID',''
    );
    raise exception 'A reused runtime event ID with a different payload was accepted';
  exception when sqlstate '22023' then
    null;
  end;
end;
$conflicting_event_replay$;
select public.agent_office_ingest_runtime_event(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from issued_runtime_credential),
  'cccccccc-cccc-4ccc-8ccc-cccccccccccc','task_succeeded',
  (select task_id from runtime_task_ref),
  'Synthetic task completed',''
);
commit;

do $$
begin
  if (select count(*) from public.agent_office_executions where task_id=(select task_id from runtime_task_ref))<>1
     or not exists(select 1 from public.agent_office_executions where task_id=(select task_id from runtime_task_ref) and status='succeeded' and finished_at is not null)
     or not exists(select 1 from public.agent_office_tasks where title='Synthetic runtime task' and status='completed') then
    raise exception 'Runtime task lifecycle or replay protection failed';
  end if;
  if (select count(*) from public.agent_office_runtime_events where event_id='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb')<>1 then
    raise exception 'A replayed runtime event was inserted more than once';
  end if;
end;
$$;

-- Approval-required tasks cannot start until the Owner has approved a task-bound request.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
insert into public.agent_office_tasks(department_id,agent_id,title,created_by,assigned_by,approval_required)
select a.department_id,a.id,'Synthetic approval-gated task',auth.uid(),auth.uid(),true
from public.agent_office_agents a where a.id=(select agent_id from issued_runtime_credential);
insert into approval_task_ref select id from public.agent_office_tasks where title='Synthetic approval-gated task';
commit;
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $$
declare v_task uuid; v_hash text;
begin
 select task_id into v_task from approval_task_ref;
 select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') into v_hash from issued_runtime_credential;
 begin
   perform public.agent_office_ingest_runtime_event(v_hash,'dddddddd-dddd-4ddd-8ddd-dddddddddddd','task_started',v_task,'Must be blocked','');
   raise exception 'An approval-required task started without Owner approval';
 exception when insufficient_privilege then null;
 end;
end;
$$;
rollback;

-- Owner revokes the credential; subsequent heartbeat is denied.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
select public.agent_office_revoke_runtime_credential(credential_id) from issued_runtime_credential;
commit;
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $$
declare v_hash text;
begin
 select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') into v_hash from issued_runtime_credential;
 begin
   perform public.agent_office_ingest_runtime_event(v_hash,'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee','heartbeat',null,'Must be rejected','');
   raise exception 'A revoked runtime credential was accepted';
 exception when insufficient_privilege then null;
 end;
end;
$$;
rollback;

-- The runtime migration replaces the Agent update trigger; preserve the governance L5 terminal-state boundary.
create temporary table issued_before_l5_attempt (credential_id uuid,token text,agent_id uuid);
grant select,insert on issued_before_l5_attempt to authenticated,service_role;
create temporary table l5_guard_tool_grant (grant_id uuid);
grant select,insert on l5_guard_tool_grant to authenticated,service_role;
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
insert into issued_before_l5_attempt(credential_id,token,agent_id)
select credential_id,token,(select id from public.agent_office_agents where agent_key='ORV-TECH-001')
from public.agent_office_issue_runtime_credential(
  (select id from public.agent_office_agents where agent_key='ORV-TECH-001'),
  pg_catalog.now()+interval '1 day'
);
select public.agent_office_set_tool_grant(
  (select agent_id from issued_before_l5_attempt),
  'runtime.guard.test','department:technology',3,null,false
);
reset role;
insert into l5_guard_tool_grant(grant_id)
select id from public.agent_office_tool_grants
where agent_id=(select agent_id from issued_before_l5_attempt)
  and tool_key='runtime.guard.test'
  and resource_scope='department:technology'
  and revoked_at is null;
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub='12121212-1212-4121-8121-121212121212';
do $runtime_l5_terminal_guard$
declare v_status text; v_agent uuid;
begin
  select agent_id into v_agent from issued_before_l5_attempt;
  foreach v_status in array array['suspended','disabled','failed'] loop
    begin
      update public.agent_office_agents set status=v_status where id=v_agent;
      raise exception 'L5 unexpectedly changed Agent status to % after runtime trigger replacement',v_status;
    exception when insufficient_privilege then null;
    end;
    if not exists(select 1 from public.agent_office_agents where id=v_agent and status='idle')
       or not exists(select 1 from public.agent_office_tool_grants
         where id=(select grant_id from l5_guard_tool_grant) and revoked_at is null) then
      raise exception 'Denied L5 terminal transition changed Agent status or revoked its active tool grant';
    end if;
  end loop;
end;
$runtime_l5_terminal_guard$;
rollback;

do $runtime_l5_preserves_credentials$
begin
  if not exists(select 1 from public.agent_office_runtime_credentials
      where id=(select credential_id from issued_before_l5_attempt) and revoked_at is null)
     or not exists(select 1 from public.agent_office_tool_grants
      where id=(select grant_id from l5_guard_tool_grant) and revoked_at is null) then
    raise exception 'Denied L5 terminal transition revoked an active runtime credential or tool grant';
  end if;
end;
$runtime_l5_preserves_credentials$;

-- The trusted service role may mark runtime failure; the runtime trigger must revoke all active grants and credentials.
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
update public.agent_office_agents set status='failed'
where id=(select agent_id from issued_before_l5_attempt);
do $runtime_failure_transition$
begin
  if not exists(select 1 from public.agent_office_agents
    where id=(select agent_id from issued_before_l5_attempt) and status='failed') then
    raise exception 'Trusted service_role could not record runtime failure';
  end if;
  if exists(select 1 from public.agent_office_runtime_credentials
    where agent_id=(select agent_id from issued_before_l5_attempt) and revoked_at is null)
     or exists(select 1 from public.agent_office_tool_grants
       where agent_id=(select agent_id from issued_before_l5_attempt) and revoked_at is null) then
    raise exception 'Runtime failure must revoke all active credentials and tool grants';
  end if;
end;
$runtime_failure_transition$;
commit;

-- Only Owner can reactivate the failed Agent before the separate suspension/revocation test.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
update public.agent_office_agents set status='active'
where id=(select agent_id from issued_before_l5_attempt);
commit;
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
update public.agent_office_agents set status='idle'
where id=(select agent_id from issued_before_l5_attempt);
commit;

-- L5 may edit profile fields but cannot forge operational Agent status.
begin;
set local role authenticated;
set local request.jwt.claim.sub='12121212-1212-4121-8121-121212121212';
do $l5_operational_status_guard$
declare v_agent uuid; v_status text;
begin
  select agent_id into v_agent from issued_before_l5_attempt;
  foreach v_status in array array['busy','active','pending_approval'] loop
    begin
      update public.agent_office_agents set status=v_status where id=v_agent;
      raise exception 'L5 unexpectedly changed Agent operational status to %',v_status;
    exception when insufficient_privilege then null;
    end;
    if not exists(select 1 from public.agent_office_agents where id=v_agent and status='idle') then
      raise exception 'Denied L5 operational-state mutation changed Agent status';
    end if;
  end loop;
end;
$l5_operational_status_guard$;
commit;

-- L5 grant changes must use the Agent-first RPC; direct browser DML is denied.
begin;
set local role authenticated;
set local request.jwt.claim.sub='12121212-1212-4121-8121-121212121212';
do $l5_grant_direct_update_denied$
begin
  begin
    update public.agent_office_tool_grants set permission_level=5
    where id=(select grant_id from l5_guard_tool_grant);
    raise exception 'L5 unexpectedly changed a grant through direct table UPDATE';
  exception when insufficient_privilege then null;
  end;
end;
$l5_grant_direct_update_denied$;
reset role;
set local role authenticated;
do $l5_grant_rpc_update$
declare v_agent uuid;
begin
  select agent_id into v_agent from issued_before_l5_attempt;
  if not public.agent_office_set_tool_grant(
      v_agent,'runtime.guard.test','department:technology',4,pg_catalog.now()+interval '1 day',false) then
    raise exception 'L5 scoped grant RPC did not report success';
  end if;
end;
$l5_grant_rpc_update$;
reset role;
do $l5_grant_rpc_update_persisted_state$
begin
  if not exists(select 1 from public.agent_office_tool_grants
      where agent_id=(select agent_id from issued_before_l5_attempt)
        and tool_key='runtime.guard.test' and resource_scope='department:technology'
        and permission_level=4 and revoked_at is null) then
    raise exception 'L5 scoped grant RPC did not persist permission level';
  end if;
end;
$l5_grant_rpc_update_persisted_state$;
set local role authenticated;
do $l5_grant_rpc_revoke$
declare v_agent uuid;
begin
  select agent_id into v_agent from issued_before_l5_attempt;
  if not public.agent_office_set_tool_grant(
      v_agent,'runtime.guard.test','department:technology',4,null,true) then
    raise exception 'L5 scoped grant revoke RPC did not report success';
  end if;
end;
$l5_grant_rpc_revoke$;
reset role;
do $l5_grant_rpc_revoke_persisted_state$
begin
  if exists(select 1 from public.agent_office_tool_grants
      where agent_id=(select agent_id from issued_before_l5_attempt)
        and tool_key='runtime.guard.test' and resource_scope='department:technology'
        and revoked_at is null) then
    raise exception 'L5 scoped grant revoke RPC left an active grant';
  end if;
end;
$l5_grant_rpc_revoke_persisted_state$;
commit;

-- Owner credential revocation uses Agent-first locking and persists its audit event.
create temporary table credential_before_agent_first_revoke(credential_id uuid,agent_id uuid,token text);
grant select,insert on credential_before_agent_first_revoke to authenticated,service_role;
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
insert into credential_before_agent_first_revoke(credential_id,agent_id,token)
select credential_id,(select id from public.agent_office_agents where agent_key='ORV-TECH-001'),token
from public.agent_office_issue_runtime_credential(
  (select id from public.agent_office_agents where agent_key='ORV-TECH-001'),
  pg_catalog.now()+interval '1 day'
);
do $owner_agent_first_credential_revoke$
declare v_credential uuid;
begin
  select credential_id into v_credential from credential_before_agent_first_revoke;
  if not public.agent_office_revoke_runtime_credential(v_credential) then
    raise exception 'Owner Agent-first credential revoke RPC returned false';
  end if;
end;
$owner_agent_first_credential_revoke$;
reset role;
do $owner_agent_first_credential_revoke_persisted_state$
declare v_credential uuid; v_agent uuid;
begin
  select credential_id,agent_id into v_credential,v_agent
  from credential_before_agent_first_revoke;
  if not exists(select 1 from public.agent_office_runtime_credentials
      where id=v_credential and agent_id=v_agent and revoked_at is not null) then
    raise exception 'Owner Agent-first credential revoke did not persist revocation';
  end if;
  if not exists(select 1 from public.agent_office_audit_events
      where action='runtime_credential.revoked' and target_id=v_credential::text
        and actor_user_id='66666666-6666-4666-8666-666666666666'::uuid) then
    raise exception 'Owner Agent-first credential revoke audit event is missing';
  end if;
end;
$owner_agent_first_credential_revoke_persisted_state$;
commit;

-- Owner suspension still revokes both tool grants and runtime credentials.
create temporary table issued_before_suspend (credential_id uuid,token text,agent_id uuid);
grant select,insert on issued_before_suspend to authenticated,service_role;
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
insert into issued_before_suspend(credential_id,token,agent_id)
select credential_id,token,(select id from public.agent_office_agents where agent_key='ORV-TECH-001')
from public.agent_office_issue_runtime_credential(
  (select id from public.agent_office_agents where agent_key='ORV-TECH-001'),
  pg_catalog.now()+interval '1 day'
);
update public.agent_office_agents set status='suspended'
where id=(select agent_id from issued_before_suspend);
commit;
do $owner_suspension_revokes_credentials$
begin
 if not exists(select 1 from public.agent_office_runtime_credentials c
   join issued_before_suspend i on i.credential_id=c.id where c.revoked_at is not null) then
   raise exception 'Suspending an Agent must revoke its active runtime credential';
 end if;
 if exists(select 1 from public.agent_office_tool_grants g
   where g.agent_id=(select agent_id from issued_before_suspend) and g.revoked_at is null) then
   raise exception 'Suspending an Agent must revoke all active tool grants';
 end if;
end;
$owner_suspension_revokes_credentials$;
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $suspended_runtime_denied$
declare v_hash text;
begin
 select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex')
 into v_hash from issued_before_suspend;
 begin
   perform public.agent_office_ingest_runtime_event(v_hash,'ffffffff-ffff-4fff-8fff-ffffffffffff',
     'heartbeat',null,'Must be rejected after suspension','');
   raise exception 'A suspended Agent runtime credential was accepted';
 exception when insufficient_privilege then null;
 end;
end;
$suspended_runtime_denied$;
rollback;

select 'PASS' as result,
 'Runtime credential issuance, hash-only storage, Owner revocation, L5 terminal-state denial, trusted service-role failure revocation, suspension revocation, heartbeat attestation, event replay protection, assigned-task lifecycle and approval gate verified.' as verification;


-- Agent-first Owner approval, assignment and cancellation governance.
create temporary table guarded_task_refs(task_key text primary key,task_id uuid,approval_id uuid);
grant select,insert,update on guarded_task_refs to authenticated;

begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
-- Restore the synthetic Agent to a verified/healthy idle state after the
-- preceding suspension/revocation test; this is test-fixture setup only.
update public.agent_office_agents
  set status='idle',verification_status='verified',runtime_status='healthy'
  where id=(select agent_id from issued_before_suspend);
insert into public.agent_office_tasks(department_id,title,approval_required,created_by)
select department_id,'Agent-first approval task',true,auth.uid()
from public.agent_office_agents where id=(select agent_id from issued_before_suspend);
insert into guarded_task_refs(task_key,task_id)
select 'approval',id from public.agent_office_tasks where title='Agent-first approval task';
commit;

-- Assignment must bind only an unassigned queued task to a verified healthy
-- same-department Agent and record the Owner decision.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
do $agent_first_assignment$
declare v_task uuid; v_agent uuid;
begin
  select task_id into v_task from guarded_task_refs where task_key='approval';
  select agent_id into v_agent from issued_before_suspend;
  if not public.agent_office_assign_task(v_task,v_agent) then
    raise exception 'Owner Agent-first task assignment returned false';
  end if;
  if public.agent_office_assign_task(v_task,v_agent) then
    raise exception 'Already assigned task was assigned a second time';
  end if;
end;
$agent_first_assignment$;
insert into public.agent_office_approval_requests(
  agent_id,department_id,task_id,requested_action,resource_type,resource_id,
  request_summary,payload_sha256
)
select a.id,a.department_id,t.id,'publish_test','publishing_job','synthetic-job-001',
       'Synthetic immutable approval payload',pg_catalog.repeat('a',64)
from public.agent_office_agents a
join public.agent_office_tasks t on t.id=(select task_id from guarded_task_refs where task_key='approval')
where a.id=(select agent_id from issued_before_suspend);
insert into guarded_task_refs(task_key,task_id,approval_id)
select 'approval',r.task_id,r.id from public.agent_office_approval_requests r
where r.task_id=(select task_id from guarded_task_refs where task_key='approval')
on conflict(task_key) do update set approval_id=excluded.approval_id;
commit;

-- Only Owner can decide; decision revalidates the Agent/task binding and
-- requires the task-bound request's immutable payload digest.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
do $agent_first_approval_decision$
declare v_approval uuid;
begin
  select approval_id into v_approval from guarded_task_refs where task_key='approval';
  if not public.agent_office_decide_approval(v_approval,'approved','Reviewed synthetic payload digest') then
    raise exception 'Owner Agent-first approval decision returned false';
  end if;
end;
$agent_first_approval_decision$;
commit;

do $agent_first_approval_persisted$
begin
  if not exists(
    select 1 from public.agent_office_approval_requests r
    where r.id=(select approval_id from guarded_task_refs where task_key='approval')
      and r.status='approved'
      and r.decided_by='66666666-6666-4666-8666-666666666666'::uuid
      and r.payload_sha256=pg_catalog.repeat('a',64)
  ) then
    raise exception 'Agent-first Owner approval decision or payload digest binding was not persisted';
  end if;
  if not exists(
    select 1 from public.agent_office_audit_events e
    where e.action='approval.approved'
      and e.target_id=(select approval_id::text from guarded_task_refs where task_key='approval')
      and e.actor_user_id='66666666-6666-4666-8666-666666666666'::uuid
  ) then
    raise exception 'Agent-first approval decision audit event is missing';
  end if;
end;
$agent_first_approval_persisted$;

-- A pending approval becomes unusable when its task is cancelled. Running or
-- terminal tasks are deliberately outside this human cancellation RPC.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
insert into public.agent_office_tasks(department_id,title,approval_required,created_by)
select department_id,'Agent-first cancellation task',true,auth.uid()
from public.agent_office_agents where id=(select agent_id from issued_before_suspend);
insert into guarded_task_refs(task_key,task_id)
select 'cancel',id from public.agent_office_tasks where title='Agent-first cancellation task'
on conflict(task_key) do update set task_id=excluded.task_id,approval_id=null;
do $agent_first_cancel_assignment$
declare v_task uuid; v_agent uuid;
begin
  select task_id into v_task from guarded_task_refs where task_key='cancel';
  select agent_id into v_agent from issued_before_suspend;
  if not public.agent_office_assign_task(v_task,v_agent) then
    raise exception 'Cancellation fixture task assignment failed';
  end if;
end;
$agent_first_cancel_assignment$;
insert into public.agent_office_approval_requests(
  agent_id,department_id,task_id,requested_action,resource_type,resource_id,
  request_summary,payload_sha256
)
select a.id,a.department_id,t.id,'publish_test','publishing_job','synthetic-job-002',
       'Pending request for cancellation test',pg_catalog.repeat('b',64)
from public.agent_office_agents a
join public.agent_office_tasks t on t.id=(select task_id from guarded_task_refs where task_key='cancel')
where a.id=(select agent_id from issued_before_suspend);
insert into guarded_task_refs(task_key,task_id,approval_id)
select 'cancel',r.task_id,r.id from public.agent_office_approval_requests r
where r.task_id=(select task_id from guarded_task_refs where task_key='cancel')
on conflict(task_key) do update set approval_id=excluded.approval_id;
do $agent_first_task_cancel$
declare v_task uuid;
begin
  select task_id into v_task from guarded_task_refs where task_key='cancel';
  if not public.agent_office_cancel_task(v_task,'Synthetic test cancellation') then
    raise exception 'Owner Agent-first task cancellation returned false';
  end if;
  if public.agent_office_cancel_task(v_task,'Repeated cancellation') then
    raise exception 'Repeated task cancellation must be an idempotent false result';
  end if;
end;
$agent_first_task_cancel$;
commit;

do $cancelled_approval_cannot_be_decided$
declare v_approval uuid;
begin
  select approval_id into v_approval from guarded_task_refs where task_key='cancel';
  if not exists(select 1 from public.agent_office_tasks
      where id=(select task_id from guarded_task_refs where task_key='cancel') and status='cancelled') then
    raise exception 'Owner cancellation did not persist task cancelled state';
  end if;
  if not exists(select 1 from public.agent_office_approval_requests
      where id=v_approval and status='pending') then
    raise exception 'Cancellation unexpectedly rewrote the approval decision record';
  end if;
  begin
    perform public.agent_office_decide_approval(v_approval,'approved','Must be blocked after task cancellation');
    raise exception 'Approval was accepted after its task was cancelled';
  exception when insufficient_privilege then null;
  end;
end;
$cancelled_approval_cannot_be_decided$;

-- Browser roles cannot mutate task lifecycle directly; guarded RPCs are the
-- only authenticated human path for assignment/cancellation.
do $agent_task_rpc_privileges$
begin
  if has_table_privilege('authenticated','public.agent_office_tasks','UPDATE') then
    raise exception 'Authenticated browser role unexpectedly has table-level task UPDATE';
  end if;
  if not has_function_privilege('authenticated','public.agent_office_assign_task(uuid,uuid)','EXECUTE')
     or not has_function_privilege('authenticated','public.agent_office_cancel_task(uuid,text)','EXECUTE')
     or not has_function_privilege('authenticated','public.agent_office_decide_approval(uuid,text,text)','EXECUTE') then
    raise exception 'Guarded task/approval RPC grants are missing';
  end if;
  if has_function_privilege('anon','public.agent_office_cancel_task(uuid,text)','EXECUTE')
     or has_function_privilege('anon','public.agent_office_assign_task(uuid,uuid)','EXECUTE')
     or has_function_privilege('anon','public.agent_office_decide_approval(uuid,text,text)','EXECUTE') then
    raise exception 'Guarded task/approval RPCs are exposed to anon';
  end if;
end;
$agent_task_rpc_privileges$;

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
  'Duplicate replay must not create a second execution',''
);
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
with created as (
  insert into public.agent_office_tool_grants(agent_id,tool_key,resource_scope,permission_level,granted_by)
  values((select agent_id from issued_before_l5_attempt),'runtime.guard.test','department:technology',3,auth.uid())
  returning id
)
insert into l5_guard_tool_grant select id from created;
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

-- L5 must not bypass Owner-only terminal lifecycle transitions after the runtime trigger replaces the governance trigger.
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
with created as (
  insert into public.agent_office_tool_grants(agent_id,tool_key,resource_scope,permission_level,granted_by)
  values((select agent_id from issued_before_l5_attempt),'runtime.guard.test','department:technology',3,auth.uid())
  returning id
)
insert into l5_guard_tool_grant select id from created;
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

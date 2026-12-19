-- ORVANIA Agent performance summary RLS and calculation tests.
-- Ephemeral PostgreSQL only. Synthetic Agent, runtime credential and tasks.

do $perf$
begin
  if not exists(
    select 1 from pg_catalog.pg_class c
    where c.relname='agent_office_performance_summary'
      and coalesce(array_to_string(c.reloptions,','),'') like '%security_invoker=true%'
  ) then raise exception 'Performance summary must be a security-invoker view'; end if;
  if not has_table_privilege('authenticated','public.agent_office_performance_summary','SELECT')
     or has_table_privilege('anon','public.agent_office_performance_summary','SELECT')
     or has_table_privilege('authenticated','public.agent_office_performance_summary','INSERT')
     or has_table_privilege('authenticated','public.agent_office_performance_summary','UPDATE')
     or has_table_privilege('authenticated','public.agent_office_performance_summary','DELETE') then
    raise exception 'Performance summary view grants are not read-only and authenticated-only';
  end if;
end;
$perf$;

create temporary table performance_test_ref(
  agent_id uuid,department_id uuid,task_one uuid,task_two uuid,task_three uuid,token text
);
grant select,insert on performance_test_ref to authenticated,service_role;

-- Use a dedicated finance identity so unrelated fixtures cannot broaden its department scope.
insert into auth.users(id,raw_user_meta_data)
values('abababab-abab-4bab-8bab-abababababab','{"account_type":"staff","full_name":"Synthetic Performance Finance User"}')
on conflict(id) do nothing;
insert into public.agent_office_memberships(user_id,department_id,permission_level,is_active)
select 'abababab-abab-4bab-8bab-abababababab',id,1,true
from public.agent_office_departments where code='finance'
on conflict(user_id,department_id) do update set permission_level=1,is_active=true;

-- Owner verifies a synthetic Agent, issues a runtime credential and creates three tasks.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
do $perf$
declare
  v_agent uuid;
  v_department uuid;
  v_task_one uuid;
  v_task_two uuid;
  v_task_three uuid;
  v_token text;
begin
  select id,department_id into v_agent,v_department
  from public.agent_office_agents where agent_key='ORV-TECH-007';
  select token into v_token from public.agent_office_issue_runtime_credential(
    v_agent,pg_catalog.now()+interval '1 day'
  );
  update public.agent_office_agents
  set verification_status='verified',runtime_identity='synthetic-performance-runtime',
      runtime_status='healthy',last_verified_at=pg_catalog.now(),
      verification_evidence_ref='evidence://synthetic-performance-test'
  where id=v_agent;
  insert into public.agent_office_tasks(department_id,agent_id,title,created_by,assigned_by)
  values(v_department,v_agent,'Performance success task one',auth.uid(),auth.uid())
  returning id into v_task_one;
  insert into public.agent_office_tasks(department_id,agent_id,title,created_by,assigned_by)
  values(v_department,v_agent,'Performance failure task',auth.uid(),auth.uid())
  returning id into v_task_two;
  insert into public.agent_office_tasks(department_id,agent_id,title,created_by,assigned_by)
  values(v_department,v_agent,'Performance success task two',auth.uid(),auth.uid())
  returning id into v_task_three;
  insert into performance_test_ref(agent_id,department_id,task_one,task_two,task_three,token)
  values(v_agent,v_department,v_task_one,v_task_two,v_task_three,v_token);
end;
$perf$;
commit;

-- Runtime events are ingested through the existing service-only workflow RPC.
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
select public.agent_office_ingest_runtime_event(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from performance_test_ref),
  '61616161-6161-4161-8161-616161616161','heartbeat',null,'Synthetic performance heartbeat',''
);
select public.agent_office_ingest_runtime_event(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from performance_test_ref),
  '62626262-6262-4262-8262-626262626262','task_started',(select task_one from performance_test_ref),'Task one started',''
);
select public.agent_office_ingest_runtime_event(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from performance_test_ref),
  '63636363-6363-4363-8363-636363636363','task_succeeded',(select task_one from performance_test_ref),'Task one succeeded',''
);
select public.agent_office_ingest_runtime_event(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from performance_test_ref),
  '64646464-6464-4464-8464-646464646464','task_started',(select task_two from performance_test_ref),'Task two started',''
);
select public.agent_office_ingest_runtime_event(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from performance_test_ref),
  '65656565-6565-4565-8565-656565656565','task_failed',(select task_two from performance_test_ref),'Task two failed','SYNTHETIC_FAILURE'
);
select public.agent_office_ingest_runtime_event(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from performance_test_ref),
  '66666666-6666-4666-8666-666666666666','task_started',(select task_three from performance_test_ref),'Task three started',''
);
select public.agent_office_ingest_runtime_event(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from performance_test_ref),
  '67676767-6767-4767-8767-676767676767','task_succeeded',(select task_three from performance_test_ref),'Task three succeeded',''
);
commit;

-- Owner sees exact seven-day counts, success rate and duration data derived from executions.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
do $perf$
declare v_row record;
begin
  select * into v_row from public.agent_office_performance_summary
  where agent_id=(select agent_id from performance_test_ref);
  if not found then raise exception 'Owner cannot read the synthetic Agent performance summary'; end if;
  if v_row.execution_count_7d<>3 or v_row.success_count_7d<>2 or v_row.failure_count_7d<>1 then
    raise exception 'Performance counts do not match the underlying execution history';
  end if;
  if v_row.success_rate_percent<>66.7 or v_row.average_duration_seconds is null
     or v_row.last_execution_at is null then
    raise exception 'Success rate, average duration or last execution timestamp is missing';
  end if;
end;
$perf$;
commit;

-- Technology analyst can read its own Agent summary; Finance member cannot see it.
begin;
set local role authenticated;
set local request.jwt.claim.sub='77777777-7777-4777-8777-777777777777';
do $perf$
begin
  if not exists(select 1 from public.agent_office_performance_summary
    where agent_id=(select agent_id from performance_test_ref)) then
    raise exception 'Department analyst cannot read its scoped performance summary';
  end if;
end;
$perf$;
commit;
begin;
set local role authenticated;
set local request.jwt.claim.sub='abababab-abab-4bab-8bab-abababababab';
do $perf$
declare v_department uuid; v_agent uuid;
begin
  select department_id,agent_id into v_department,v_agent from performance_test_ref;
  if public.agent_office_has_access(v_department,1) then
    raise exception 'Finance-only identity unexpectedly has Technology Analyze access';
  end if;
  if exists(select 1 from public.agent_office_performance_summary where agent_id=v_agent) then
    raise exception 'Finance member can see another department performance summary';
  end if;
end;
$perf$;
rollback;

select 'PASS' as result,
 'Performance summary derives seven-day execution counts, success rate and duration from RLS-protected execution history.' as verification;

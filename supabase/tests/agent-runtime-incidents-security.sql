-- ORVANIA runtime incident and failure-telemetry security tests.
-- Ephemeral PostgreSQL only. Synthetic users, tasks and runtime credentials.

do $incident$
begin
  if not exists(select 1 from pg_catalog.pg_class where relname='agent_office_incidents' and relrowsecurity)
     or not exists(select 1 from pg_catalog.pg_class where relname='agent_office_incident_events' and relrowsecurity) then
    raise exception 'Incident tables must exist with RLS enabled';
  end if;
  if has_table_privilege('anon','public.agent_office_incidents','SELECT')
     or has_table_privilege('authenticated','public.agent_office_incidents','INSERT')
     or has_table_privilege('authenticated','public.agent_office_incidents','UPDATE')
     or has_table_privilege('authenticated','public.agent_office_incidents','DELETE')
     or has_table_privilege('authenticated','public.agent_office_incident_events','INSERT')
     or has_table_privilege('authenticated','public.agent_office_incident_events','UPDATE')
     or has_table_privilege('authenticated','public.agent_office_incident_events','DELETE') then
    raise exception 'Browser roles have unsafe incident mutation privileges';
  end if;
  if not has_function_privilege('authenticated','public.agent_office_update_incident(uuid,text,text)','EXECUTE')
     or has_function_privilege('anon','public.agent_office_update_incident(uuid,text,text)','EXECUTE')
     or has_function_privilege('service_role','public.agent_office_update_incident(uuid,text,text)','EXECUTE') then
    raise exception 'Incident Owner decision RPC grants are incorrect';
  end if;
end;
$incident$;

create temporary table incident_test_ref(
  agent_id uuid,task_one uuid,task_two uuid,incident_id uuid,token text
);
grant select,insert,update on incident_test_ref to authenticated,service_role;

-- Owner verifies a synthetic Agent, issues a test credential and creates two tasks.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
do $incident$
declare
  v_agent uuid;
  v_department uuid;
  v_task_one uuid;
  v_task_two uuid;
  v_token text;
begin
  select id,department_id into v_agent,v_department
  from public.agent_office_agents where agent_key='ORV-TECH-005';
  select token into v_token from public.agent_office_issue_runtime_credential(
    v_agent,pg_catalog.now()+interval '1 day'
  );
  update public.agent_office_agents
  set verification_status='verified',runtime_identity='synthetic-incident-runtime',
      runtime_status='healthy',last_verified_at=pg_catalog.now(),
      verification_evidence_ref='evidence://synthetic-incident-test'
  where id=v_agent;
  insert into public.agent_office_tasks(department_id,agent_id,title,created_by,assigned_by)
  values(v_department,v_agent,'Synthetic incident task one',auth.uid(),auth.uid())
  returning id into v_task_one;
  insert into public.agent_office_tasks(department_id,agent_id,title,created_by,assigned_by)
  values(v_department,v_agent,'Synthetic incident task two',auth.uid(),auth.uid())
  returning id into v_task_two;
  insert into incident_test_ref(agent_id,task_one,task_two,token)
  values(v_agent,v_task_one,v_task_two,v_token);
end;
$incident$;
commit;

-- Failures flow through the real service-only ingestion RPC and trigger incident creation.
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
select public.agent_office_ingest_runtime_event(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from incident_test_ref),
  '51515151-5151-4515-8515-515151515151','heartbeat',null,'Synthetic incident heartbeat',''
);
select public.agent_office_ingest_runtime_event(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from incident_test_ref),
  '52525252-5252-4525-8525-525252525252','task_started',(select task_one from incident_test_ref),'Synthetic task started',''
);
select public.agent_office_ingest_runtime_event(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from incident_test_ref),
  '53535353-5353-4535-8535-535353535353','task_failed',(select task_one from incident_test_ref),'Synthetic task failed','TEST_FAILURE'
);
select public.agent_office_ingest_runtime_event(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from incident_test_ref),
  '54545454-5454-4545-8545-545454545454','task_started',(select task_two from incident_test_ref),'Second synthetic task started',''
);
select public.agent_office_ingest_runtime_event(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from incident_test_ref),
  '55555555-5555-4555-8555-555555555555','task_failed',(select task_two from incident_test_ref),'Synthetic task failed again','TEST_FAILURE'
);
commit;

do $incident$
declare v_count integer; v_incident uuid;
begin
  select count(*) into v_count
  from public.agent_office_incidents where incident_key='TEST_FAILURE' and status='open';
  select id into v_incident from public.agent_office_incidents
  where incident_key='TEST_FAILURE' and status='open' limit 1;
  if v_count<>1 then raise exception 'Repeated runtime failures must group into one active incident'; end if;
  if not exists(select 1 from public.agent_office_incidents where id=v_incident and occurrence_count=2) then
    raise exception 'Incident occurrence counter did not increase';
  end if;
  if (select count(*) from public.agent_office_incident_events where incident_id=v_incident)<>2 then
    raise exception 'Each runtime failure must append one immutable incident event';
  end if;
  update incident_test_ref set incident_id=v_incident;
end;
$incident$;

-- A department analyst may read scoped incidents but cannot acknowledge or resolve them.
begin;
set local role authenticated;
set local request.jwt.claim.sub='77777777-7777-4777-8777-777777777777';
do $incident$
declare v_id uuid; v_denied boolean:=false;
begin
  select incident_id into v_id from incident_test_ref;
  if not exists(select 1 from public.agent_office_incidents where id=v_id) then
    raise exception 'Department analyst cannot read its scoped incident';
  end if;
  begin
    perform public.agent_office_update_incident(v_id,'acknowledged','Unauthorized attempt');
    raise exception 'Department analyst unexpectedly changed incident state';
  exception when insufficient_privilege then v_denied:=true;
  end;
  if not v_denied then raise exception 'Non-Owner incident update was not denied'; end if;
end;
$incident$;
commit;

-- Only the non-delegable Owner may acknowledge/resolve and audit an incident.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
select public.agent_office_update_incident((select incident_id from incident_test_ref),'acknowledged','Owner reviewed failure');
select public.agent_office_update_incident((select incident_id from incident_test_ref),'resolved','Synthetic root cause contained');
commit;

do $incident$
begin
  if not exists(select 1 from public.agent_office_incidents
    where id=(select incident_id from incident_test_ref)
      and status='resolved' and resolved_by='66666666-6666-4666-8666-666666666666'
      and resolved_at is not null) then
    raise exception 'Owner incident resolution was not persisted';
  end if;
  if (select count(*) from public.agent_office_incident_events
      where incident_id=(select incident_id from incident_test_ref))<>4 then
    raise exception 'Owner decisions must append incident events';
  end if;
end;
$incident$;

select 'PASS' as result,
 'Runtime failures are grouped into incidents, event history is append-only, and only Owner may acknowledge/resolve.' as verification;

-- ORVANIA runtime incident and failure-telemetry security tests.
-- Ephemeral PostgreSQL only. Synthetic users, tasks and runtime events.

do $$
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
$$;

create temporary table incident_test_ref(agent_id uuid,task_id uuid,incident_id uuid);
grant select,insert,update on incident_test_ref to authenticated,service_role;

-- Owner creates a synthetic task for a registered Agent.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
do $$
declare v_agent uuid; v_department uuid; v_task uuid;
begin
  select id,department_id into v_agent,v_department from public.agent_office_agents where agent_key='ORV-TECH-005';
  insert into public.agent_office_tasks(department_id,agent_id,title,created_by,assigned_by)
  values(v_department,v_agent,'Synthetic incident task',auth.uid(),auth.uid())
  returning id into v_task;
  insert into incident_test_ref(agent_id,task_id) values(v_agent,v_task);
end;
$$;
commit;

-- Trusted runtime ingestion records task failures. A trigger creates and groups incidents.
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
insert into public.agent_office_runtime_events(agent_id,event_id,event_type,task_id,summary,error_code)
select agent_id,'51515151-5151-4515-8515-515151515151','task_failed',task_id,'Synthetic task failed','TEST_FAILURE'
from incident_test_ref;
insert into public.agent_office_runtime_events(agent_id,event_id,event_type,task_id,summary,error_code)
select agent_id,'52525252-5252-4525-8525-525252525252','task_failed',task_id,'Synthetic task failed again','TEST_FAILURE'
from incident_test_ref;
commit;

do $$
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
$$;

-- A department analyst may read scoped incidents but cannot acknowledge or resolve them.
begin;
set local role authenticated;
set local request.jwt.claim.sub='77777777-7777-4777-8777-777777777777';
do $$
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
$$;
commit;

-- Only the non-delegable Owner may acknowledge/resolve and audit an incident.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
select public.agent_office_update_incident((select incident_id from incident_test_ref),'acknowledged','Owner reviewed failure');
select public.agent_office_update_incident((select incident_id from incident_test_ref),'resolved','Synthetic root cause contained');
commit;

do $$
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
$$;

select 'PASS' as result,
 'Runtime failures are grouped into incidents, event history is append-only, and only Owner may acknowledge/resolve.' as verification;

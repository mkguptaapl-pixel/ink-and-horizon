-- ORVANIA stale-runtime incident scan security tests.
-- Ephemeral PostgreSQL only. Synthetic Agent and Owner/analyst identities.

do $scan$
begin
  if not has_function_privilege('authenticated',
      'public.agent_office_scan_stale_runtime_incidents(integer)','EXECUTE')
     or has_function_privilege('anon',
      'public.agent_office_scan_stale_runtime_incidents(integer)','EXECUTE')
     or has_function_privilege('service_role',
      'public.agent_office_scan_stale_runtime_incidents(integer)','EXECUTE') then
    raise exception 'Stale runtime scan must be Owner-invoked by authenticated users only';
  end if;
end;
$scan$;

create temporary table stale_scan_ref(agent_id uuid,incident_id uuid,first_scan integer,second_scan integer,post_resolution_scan integer,new_stale_cycle_scan integer);
grant select,insert,update on stale_scan_ref to authenticated;

-- Owner creates a synthetic verified Agent with an old heartbeat.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
do $scan$
declare v_agent uuid;
begin
  select id into v_agent from public.agent_office_agents where agent_key='ORV-TECH-006';
  update public.agent_office_agents
  set verification_status='verified',runtime_identity='synthetic-stale-runtime',
      runtime_status='healthy',last_verified_at=pg_catalog.now(),
      verification_evidence_ref='evidence://synthetic-stale-heartbeat',
      last_activity_at=pg_catalog.now()-interval '20 minutes'
  where id=v_agent;
  insert into stale_scan_ref(agent_id) values(v_agent);
end;
$scan$;
commit;

-- Department analyst cannot trigger the Owner-only scan.
begin;
set local role authenticated;
set local request.jwt.claim.sub='77777777-7777-4777-8777-777777777777';
do $scan$
declare v_denied boolean:=false;
begin
  begin
    perform public.agent_office_scan_stale_runtime_incidents(600);
    raise exception 'Department analyst unexpectedly ran the stale runtime scan';
  exception when insufficient_privilege then v_denied:=true;
  end;
  if not v_denied then raise exception 'Non-Owner stale scan was not denied'; end if;
end;
$scan$;
commit;

-- Owner scan creates one incident; repeat scans update freshness but do not inflate occurrence count.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
update stale_scan_ref set first_scan=public.agent_office_scan_stale_runtime_incidents(600);
update stale_scan_ref set second_scan=public.agent_office_scan_stale_runtime_incidents(600);
commit;

do $scan$
declare v_incident uuid;
begin
  select id into v_incident from public.agent_office_incidents
  where agent_id=(select agent_id from stale_scan_ref)
    and incident_key='STALE_HEARTBEAT' and status='open';
  if v_incident is null then raise exception 'Stale heartbeat did not create an incident'; end if;
  update stale_scan_ref set incident_id=v_incident;
  if (select first_scan from stale_scan_ref)<>1
     or (select second_scan from stale_scan_ref)<>0 then
    raise exception 'Stale scan did not create once and remain idempotent';
  end if;
  if not exists(select 1 from public.agent_office_incidents
    where id=v_incident and occurrence_count=1 and severity='high') then
    raise exception 'Repeated stale scans inflated or weakened the incident';
  end if;
  if (select count(*) from public.agent_office_incident_events where incident_id=v_incident)<>1 then
    raise exception 'Repeated stale scans must not spam incident timeline events';
  end if;
end;
$scan$;

-- Incident closure remains an explicit Owner decision; keep the original heartbeat stale for the post-resolution idempotency assertion.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
select public.agent_office_update_incident((select incident_id from stale_scan_ref),'resolved','Owner reviewed stale heartbeat incident');
commit;

-- A repeated scan must not recreate an incident while the same stale period remains resolved.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
update stale_scan_ref set post_resolution_scan=public.agent_office_scan_stale_runtime_incidents(600);
commit;
do $scan$
begin
  if (select post_resolution_scan from stale_scan_ref)<>0 then
    raise exception 'A still-stale runtime recreated an incident after Owner resolution';
  end if;
  if (select count(*) from public.agent_office_incidents
      where agent_id=(select agent_id from stale_scan_ref) and incident_key='STALE_HEARTBEAT')<>1 then
    raise exception 'A still-stale resolved incident was duplicated';
  end if;
end;
$scan$;

-- A fresh heartbeat after resolution starts a new stale period and may create a new incident.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
-- Backdate the synthetic resolution so the simulated new heartbeat can be both newer than resolution and stale.
update public.agent_office_incidents
set resolved_at=pg_catalog.now()-interval '10 minutes'
where id=(select incident_id from stale_scan_ref);
update public.agent_office_agents set last_activity_at=pg_catalog.now()-interval '3 minutes',runtime_status='healthy'
where id=(select agent_id from stale_scan_ref);
update stale_scan_ref set new_stale_cycle_scan=public.agent_office_scan_stale_runtime_incidents(120);
commit;
do $scan$
begin
  if (select new_stale_cycle_scan from stale_scan_ref)<>1 then
    raise exception 'A new stale period after a fresh heartbeat did not create a new incident';
  end if;
  if (select count(*) from public.agent_office_incidents
      where agent_id=(select agent_id from stale_scan_ref) and incident_key='STALE_HEARTBEAT')<>2 then
    raise exception 'A new stale period must create a distinct incident after prior resolution';
  end if;
end;
$scan$;

select 'PASS' as result,
 'Only Owner can scan stale runtimes; stale Agents create one grouped incident; repeated scans are idempotent and resolution remains Owner-controlled.' as verification;

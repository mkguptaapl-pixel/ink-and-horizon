-- ORVANIA Owner-triggered stale runtime scan.
-- This is a manual scan RPC, not a cron job or external notification service.

begin;

alter table public.agent_office_incident_events
  drop constraint if exists agent_office_incident_events_event_type_check;
alter table public.agent_office_incident_events
  add constraint agent_office_incident_events_event_type_check
  check (event_type in ('runtime_failure','stale_heartbeat','acknowledged','resolved'));

create or replace function public.agent_office_scan_stale_runtime_incidents(
  p_threshold_seconds integer default 120
)
returns integer
language plpgsql security definer
set search_path = ''
as $fn$
declare
  v_agent record;
  v_incident_id uuid;
  v_created integer:=0;
  v_summary text;
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner authority required' using errcode='42501';
  end if;
  if p_threshold_seconds is null or p_threshold_seconds<120 or p_threshold_seconds>3600 then
    raise exception 'Stale heartbeat threshold must be between 120 and 3600 seconds' using errcode='22023';
  end if;

  for v_agent in
    select a.id,a.department_id,a.display_name,a.agent_key,a.last_activity_at,
      coalesce(h.heartbeat_age_seconds,p_threshold_seconds) as heartbeat_age_seconds
    from public.agent_office_agents a
    join public.agent_office_runtime_health h on h.agent_id=a.id
    where a.verification_status='verified'
      and a.status not in ('suspended','disabled','failed')
      and h.health_state='stale'
      and (h.heartbeat_age_seconds is null or h.heartbeat_age_seconds>=p_threshold_seconds)
      -- Do not recreate an incident for the same stale period after Owner resolution.
      -- A heartbeat newer than the resolution timestamp starts a new stale period.
      and not exists (
        select 1 from public.agent_office_incidents resolved_incident
        where resolved_incident.agent_id=a.id
          and resolved_incident.incident_key='STALE_HEARTBEAT'
          and resolved_incident.status='resolved'
          and resolved_incident.resolved_at>=coalesce(a.last_activity_at,'-infinity'::timestamptz)
      )
    order by a.agent_key
    for update of a
  loop
    v_summary:='No heartbeat received for '||v_agent.heartbeat_age_seconds::text||' seconds.';
    insert into public.agent_office_incidents(
      agent_id,department_id,incident_key,severity,status,title,summary,error_code,
      occurrence_count,first_seen_at,last_seen_at
    ) values (
      v_agent.id,v_agent.department_id,'STALE_HEARTBEAT','high','open',
      'Agent runtime heartbeat is stale',v_summary,'STALE_HEARTBEAT',1,
      pg_catalog.now(),pg_catalog.now()
    )
    on conflict (agent_id,incident_key) where status in ('open','acknowledged')
    do nothing
    returning id into v_incident_id;

    if v_incident_id is null then
      update public.agent_office_incidents
      set last_seen_at=pg_catalog.now(),updated_at=pg_catalog.now(),summary=v_summary
      where agent_id=v_agent.id and incident_key='STALE_HEARTBEAT'
        and status in ('open','acknowledged');
    else
      v_created:=v_created+1;
      insert into public.agent_office_incident_events(
        incident_id,agent_id,actor_user_id,event_type,summary
      ) values (
        v_incident_id,v_agent.id,(select auth.uid()),'stale_heartbeat',v_summary
      );
      insert into public.agent_office_audit_events(
        department_id,actor_user_id,action,target_type,target_id,outcome,summary
      ) values (
        v_agent.department_id,(select auth.uid()),'incident.stale_detected',
        'agent_office_incident',v_incident_id::text,'success',
        v_agent.display_name||' ('||v_agent.agent_key||'): '||v_summary
      );
    end if;
  end loop;

  return v_created;
end;
$fn$;

revoke all on function public.agent_office_scan_stale_runtime_incidents(integer)
  from public,anon,service_role;
grant execute on function public.agent_office_scan_stale_runtime_incidents(integer)
  to authenticated;

commit;

-- ORVANIA Agent Runtime freshness view and bounded event-rate enforcement.

begin;

create or replace view public.agent_office_runtime_health
with (security_invoker=true)
as
select
  a.id as agent_id,
  a.agent_key,
  a.display_name,
  a.department_id,
  a.status as agent_status,
  a.verification_status,
  a.runtime_status,
  a.last_activity_at,
  case when a.last_activity_at is null then null
       else greatest(0,pg_catalog.floor(pg_catalog.extract(epoch from (pg_catalog.now()-a.last_activity_at))))::bigint
  end as heartbeat_age_seconds,
  case
    when a.status in ('suspended','disabled','failed') then 'disabled'
    when a.runtime_status='healthy'
      and (a.last_activity_at is null or a.last_activity_at<=pg_catalog.now()-interval '2 minutes') then 'stale'
    else a.runtime_status
  end as health_state
from public.agent_office_agents a;

revoke all on public.agent_office_runtime_health from public,anon;
grant select on public.agent_office_runtime_health to authenticated;

create or replace function public.agent_office_enforce_runtime_event_rate_limit()
returns trigger
language plpgsql security definer
set search_path = ''
as $fn$
declare
  v_recent_count integer;
  v_limit integer;
begin
  if coalesce(pg_catalog.current_setting('request.jwt.claim.role',true),'')<>'service_role' then
    raise exception 'Runtime service role required for event ingestion' using errcode='42501';
  end if;

  v_limit:=case when new.event_type='heartbeat' then 120 else 30 end;
  select pg_catalog.count(*) into v_recent_count
  from public.agent_office_runtime_events e
  where e.agent_id=new.agent_id
    and e.received_at>pg_catalog.now()-interval '1 minute'
    and ((new.event_type='heartbeat' and e.event_type='heartbeat')
      or (new.event_type<>'heartbeat' and e.event_type<>'heartbeat'));

  if v_recent_count>=v_limit then
    raise exception 'Runtime event rate limit exceeded' using errcode='P0001';
  end if;
  return new;
end;
$fn$;
revoke all on function public.agent_office_enforce_runtime_event_rate_limit() from public,anon,authenticated;

drop trigger if exists before_agent_office_runtime_event_rate_limit on public.agent_office_runtime_events;
create trigger before_agent_office_runtime_event_rate_limit
before insert on public.agent_office_runtime_events
for each row execute function public.agent_office_enforce_runtime_event_rate_limit();

commit;

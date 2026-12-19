-- ORVANIA Agent Runtime incident grouping and Owner triage.
-- Runtime failures create an in-app incident record; no external alert is sent.

begin;

create table if not exists public.agent_office_incidents (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agent_office_agents(id) on delete restrict,
  department_id uuid not null references public.agent_office_departments(id) on delete restrict,
  task_id uuid references public.agent_office_tasks(id) on delete restrict,
  incident_key text not null check (incident_key ~ '^[A-Z0-9_.-]{1,80}$'),
  severity text not null default 'high' check (severity in ('low','medium','high','critical')),
  status text not null default 'open' check (status in ('open','acknowledged','resolved')),
  title text not null check (char_length(title) between 1 and 180),
  summary text not null default '' check (char_length(summary)<=500),
  error_code text not null default '' check (error_code='' or error_code ~ '^[A-Z0-9_.-]{1,80}$'),
  occurrence_count integer not null default 1 check (occurrence_count>0),
  first_seen_at timestamptz not null default pg_catalog.now(),
  last_seen_at timestamptz not null default pg_catalog.now(),
  resolved_by uuid references auth.users(id) on delete restrict,
  resolved_at timestamptz,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  check ((status='resolved' and resolved_by is not null and resolved_at is not null)
      or (status<>'resolved' and resolved_by is null and resolved_at is null))
);

create unique index if not exists agent_office_one_open_incident_per_key
  on public.agent_office_incidents(agent_id,incident_key)
  where status in ('open','acknowledged');
create index if not exists agent_office_incidents_status_seen_idx
  on public.agent_office_incidents(status,last_seen_at desc);
create index if not exists agent_office_incidents_department_idx
  on public.agent_office_incidents(department_id,status,last_seen_at desc);

create table if not exists public.agent_office_incident_events (
  id uuid primary key default gen_random_uuid(),
  incident_id uuid not null references public.agent_office_incidents(id) on delete restrict,
  agent_id uuid not null references public.agent_office_agents(id) on delete restrict,
  source_runtime_event_id uuid unique references public.agent_office_runtime_events(id) on delete restrict,
  actor_user_id uuid references auth.users(id) on delete restrict,
  event_type text not null check (event_type in ('runtime_failure','acknowledged','resolved')),
  summary text not null default '' check (char_length(summary)<=500),
  created_at timestamptz not null default pg_catalog.now()
);
create index if not exists agent_office_incident_events_timeline_idx
  on public.agent_office_incident_events(incident_id,created_at desc);

alter table public.agent_office_incidents enable row level security;
alter table public.agent_office_incident_events enable row level security;
revoke all on public.agent_office_incidents,public.agent_office_incident_events
  from public,anon,authenticated;
grant select on public.agent_office_incidents,public.agent_office_incident_events to authenticated;

create policy "Agent Office scoped incident read"
on public.agent_office_incidents for select to authenticated
using (public.agent_office_is_owner() or public.agent_office_has_access(department_id,1));

create policy "Agent Office scoped incident event read"
on public.agent_office_incident_events for select to authenticated
using (
  public.agent_office_is_owner()
  or exists (
    select 1 from public.agent_office_incidents i
    where i.id=incident_id and public.agent_office_has_access(i.department_id,1)
  )
);

create or replace function public.agent_office_capture_runtime_failure()
returns trigger
language plpgsql security definer
set search_path = ''
as $fn$
declare
  v_department_id uuid;
  v_incident_id uuid;
  v_key text;
  v_severity text;
begin
  if coalesce(pg_catalog.current_setting('request.jwt.claim.role',true),'')<>'service_role' then
    raise exception 'Runtime service role required for incident ingestion' using errcode='42501';
  end if;
  if new.event_type<>'task_failed' then return new; end if;

  select a.department_id into v_department_id
  from public.agent_office_agents a where a.id=new.agent_id;
  if not found then raise exception 'Incident Agent was not found' using errcode='23503'; end if;

  v_key:=case when new.error_code<>'' then new.error_code else 'TASK_FAILED' end;
  v_severity:=case when v_key in ('SECURITY_BREACH','CREDENTIAL_COMPROMISED','POLICY_BYPASS') then 'critical' else 'high' end;

  insert into public.agent_office_incidents as current_incident(
    agent_id,department_id,task_id,incident_key,severity,status,title,summary,error_code,
    occurrence_count,first_seen_at,last_seen_at
  ) values (
    new.agent_id,v_department_id,new.task_id,v_key,v_severity,'open',
    'Agent runtime failure: '||v_key,
    pg_catalog.left(coalesce(nullif(pg_catalog.btrim(new.summary),''),'Agent task failed without a runtime summary.'),500),
    pg_catalog.left(v_key,80),1,new.received_at,new.received_at
  )
  on conflict (agent_id,incident_key) where status in ('open','acknowledged')
  do update set
    status='open',
    task_id=excluded.task_id,
    severity=case when excluded.severity='critical' then 'critical' else current_incident.severity end,
    summary=excluded.summary,
    occurrence_count=current_incident.occurrence_count+1,
    last_seen_at=excluded.last_seen_at,
    updated_at=pg_catalog.now(),
    resolved_by=null,
    resolved_at=null
  returning id into v_incident_id;

  insert into public.agent_office_incident_events(
    incident_id,agent_id,source_runtime_event_id,event_type,summary
  ) values (
    v_incident_id,new.agent_id,new.id,'runtime_failure',
    pg_catalog.left(pg_catalog.coalesce(nullif(pg_catalog.btrim(new.summary),''),'Agent task failed.'),500)
  );
  return new;
end;
$fn$;
revoke all on function public.agent_office_capture_runtime_failure() from public,anon,authenticated;

drop trigger if exists after_agent_office_runtime_failure on public.agent_office_runtime_events;
create trigger after_agent_office_runtime_failure
after insert on public.agent_office_runtime_events
for each row execute function public.agent_office_capture_runtime_failure();

create or replace function public.agent_office_update_incident(
  p_incident_id uuid,
  p_status text,
  p_note text default ''
)
returns boolean
language plpgsql security definer
set search_path = ''
as $fn$
declare
  v_incident public.agent_office_incidents%rowtype;
  v_note text:=pg_catalog.left(pg_catalog.btrim(coalesce(p_note,'')),500);
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner authority required' using errcode='42501';
  end if;
  if p_incident_id is null or p_status is null or p_status not in ('acknowledged','resolved') then
    raise exception 'Incident decision is invalid' using errcode='22023';
  end if;

  select * into v_incident from public.agent_office_incidents
  where id=p_incident_id for update;
  if not found or v_incident.status='resolved' then return false; end if;
  if p_status='acknowledged' and v_incident.status='acknowledged' then return true; end if;

  update public.agent_office_incidents
  set status=p_status,
      resolved_by=case when p_status='resolved' then (select auth.uid()) else null end,
      resolved_at=case when p_status='resolved' then pg_catalog.now() else null end,
      updated_at=pg_catalog.now()
  where id=p_incident_id;

  insert into public.agent_office_incident_events(
    incident_id,agent_id,actor_user_id,event_type,summary
  ) values (
    p_incident_id,v_incident.agent_id,(select auth.uid()),p_status,
    case when v_note<>'' then v_note else 'Owner marked incident '||p_status||'.' end
  );

  insert into public.agent_office_audit_events(
    department_id,actor_user_id,action,target_type,target_id,outcome,summary
  ) values (
    v_incident.department_id,(select auth.uid()),'incident.'||p_status,
    'agent_office_incident',p_incident_id::text,'success',
    case when v_note<>'' then v_note else 'Owner marked runtime incident '||p_status||'.' end
  );
  return true;
end;
$fn$;
revoke all on function public.agent_office_update_incident(uuid,text,text) from public,anon,service_role;
grant execute on function public.agent_office_update_incident(uuid,text,text) to authenticated;

commit;

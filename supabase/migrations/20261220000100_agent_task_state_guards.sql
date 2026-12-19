-- ORVANIA: close Agent/task operational-state fabrication paths.
-- Additive governance hardening; CI applies this only to disposable PostgreSQL.

begin;

-- Department L5 may edit profile fields, but may not forge runtime operational state.
create or replace function public.agent_office_guard_operational_status()
returns trigger
language plpgsql security definer
set search_path = ''
as $fn$
declare
  v_runtime_service boolean := coalesce(
    nullif(pg_catalog.current_setting('request.jwt.claim.role',true),''),
    nullif((nullif(pg_catalog.current_setting('request.jwt.claims',true),'')::jsonb ->> 'role'),''),
    ''
  )='service_role';
begin
  if new.status is distinct from old.status
     and not public.agent_office_is_owner()
     and not v_runtime_service then
    raise exception 'Only the Agent Office Owner or trusted runtime service may change Agent operational status'
      using errcode='42501';
  end if;
  return new;
end;
$fn$;

revoke all on function public.agent_office_guard_operational_status() from public,anon,authenticated;
drop trigger if exists before_agent_office_operational_status_guard on public.agent_office_agents;
create trigger before_agent_office_operational_status_guard
before update on public.agent_office_agents
for each row execute function public.agent_office_guard_operational_status();

-- Task creation always starts queued. When a task is assigned at creation,
-- lock and validate the Agent before the task row/FK write is performed.
create or replace function public.agent_office_guard_task_write()
returns trigger
language plpgsql security definer
set search_path = ''
as $fn$
declare
  v_agent_department uuid;
  v_agent_status text;
  v_runtime_service boolean := coalesce(
    nullif(pg_catalog.current_setting('request.jwt.claim.role',true),''),
    nullif((nullif(pg_catalog.current_setting('request.jwt.claims',true),'')::jsonb ->> 'role'),''),
    ''
  )='service_role';
begin
  if tg_op='INSERT' then
    new.created_by := (select auth.uid());
    new.created_at := pg_catalog.now();
    new.updated_at := pg_catalog.now();
    new.status := 'queued';

    if new.agent_id is not null then
      select a.department_id,a.status
        into v_agent_department,v_agent_status
        from public.agent_office_agents a
        where a.id=new.agent_id
        for update;
      if not found
         or v_agent_department is distinct from new.department_id
         or v_agent_status in ('suspended','disabled','failed') then
        raise exception 'Task cannot be assigned to an unavailable or cross-department Agent'
          using errcode='42501';
      end if;
      new.assigned_by := (select auth.uid());
    else
      new.assigned_by := null;
    end if;
  else
    if new.department_id is distinct from old.department_id
       or new.created_by is distinct from old.created_by
       or new.created_at is distinct from old.created_at then
      raise exception 'Task creator and department identity are immutable'
        using errcode='42501';
    end if;
    if new.status is distinct from old.status
       and not public.agent_office_is_owner()
       and not v_runtime_service then
      raise exception 'Task operational status is controlled by trusted runtime transitions'
        using errcode='42501';
    end if;
    if new.agent_id is distinct from old.agent_id then
      new.assigned_by := (select auth.uid());
    else
      new.assigned_by := old.assigned_by;
    end if;
    new.updated_at := pg_catalog.now();
  end if;
  return new;
end;
$fn$;

-- Browser roles retain safe task metadata editing only. They cannot assign
-- Agents or write lifecycle status; runtime SECURITY DEFINER ingestion remains
-- able to transition task status inside its validated transaction.
revoke update on public.agent_office_tasks from authenticated;
grant update(title,description,priority,due_at) on public.agent_office_tasks to authenticated;

commit;

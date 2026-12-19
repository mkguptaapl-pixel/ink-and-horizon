-- ORVANIA Owner-controlled Department Manager profile assignment.
-- This is organizational metadata only; it does not grant permissions or runtime verification.

begin;

create unique index if not exists agent_office_agents_id_department_unique
  on public.agent_office_agents(id,department_id);

alter table public.agent_office_departments
  add column if not exists manager_agent_id uuid;

alter table public.agent_office_departments
  add constraint agent_office_department_manager_same_department_fk
  foreign key(manager_agent_id,id)
  references public.agent_office_agents(id,department_id)
  on update restrict on delete restrict;

create unique index if not exists agent_office_unique_department_manager_agent
  on public.agent_office_departments(manager_agent_id)
  where manager_agent_id is not null;

create or replace function public.agent_office_assign_department_manager(
  p_department_id uuid,
  p_agent_id uuid
)
returns boolean
language plpgsql security definer
set search_path = ''
as $fn$
declare
  v_department_name text;
  v_agent_name text;
  v_old_manager uuid;
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner authority required to assign Department Managers'
      using errcode='42501';
  end if;

  select d.name,d.manager_agent_id into v_department_name,v_old_manager
  from public.agent_office_departments d
  where d.id=p_department_id and d.is_active
  for update;
  if not found then
    raise exception 'Department does not exist or is inactive' using errcode='22023';
  end if;

  if p_agent_id is not null then
    select a.display_name into v_agent_name
    from public.agent_office_agents a
    where a.id=p_agent_id and a.department_id=p_department_id
      and a.status not in ('suspended','disabled','failed');
    if not found then
      raise exception 'Department Manager must be an available Agent profile in the same department'
        using errcode='42501';
    end if;
  end if;

  update public.agent_office_departments
    set manager_agent_id=p_agent_id
    where id=p_department_id;

  insert into public.agent_office_audit_events(
    department_id,actor_user_id,action,target_type,target_id,outcome,summary,metadata
  ) values (
    p_department_id,(select auth.uid()),
    case when p_agent_id is null then 'department.manager_cleared' else 'department.manager_assigned' end,
    'department',p_department_id::text,'success',
    case when p_agent_id is null
      then 'Owner cleared the Department Manager profile assignment.'
      else 'Owner assigned an Agent profile as Department Manager; no permissions or verification were granted.'
    end,
    pg_catalog.jsonb_build_object(
      'previous_manager_agent_id',v_old_manager,
      'manager_agent_id',p_agent_id,
      'manager_display_name',v_agent_name
    )
  );
  return true;
end;
$fn$;

revoke all on function public.agent_office_assign_department_manager(uuid,uuid)
  from public,anon;
grant execute on function public.agent_office_assign_department_manager(uuid,uuid)
  to authenticated;

commit;

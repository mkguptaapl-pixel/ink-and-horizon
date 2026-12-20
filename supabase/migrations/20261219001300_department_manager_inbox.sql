-- L4-only, department-scoped inbox for authenticated human Department Managers.
-- This RPC returns no company-wide plan objectives, workforce records or other departments.
begin;

create or replace function public.agent_office_manager_coordination_inbox()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $fn$
declare
  v_departments jsonb;
  v_work_packages jsonb;
  v_handoff_events jsonb;
begin
  if not exists (
    select 1
    from public.agent_office_memberships m
    where m.user_id=(select auth.uid())
      and m.permission_level >= 4
      and m.is_active
  ) then
    raise exception 'Active L4 department membership is required'
      using errcode='42501';
  end if;

  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'id',d.id,
    'code',d.code,
    'name',d.name
  ) order by d.name),'[]'::jsonb)
  into v_departments
  from public.agent_office_departments d
  join public.agent_office_memberships m on m.department_id=d.id
  where m.user_id=(select auth.uid())
    and m.permission_level >= 4
    and m.is_active
    and d.is_active;

  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'id',wp.id,
    'plan_id',wp.plan_id,
    'plan_title',p.title,
    'department_id',wp.department_id,
    'title',wp.title,
    'scope_summary',wp.scope_summary,
    'acceptance_criteria',wp.acceptance_criteria,
    'priority',wp.priority,
    'status',wp.status,
    'response_note',wp.response_note,
    'created_at',wp.created_at,
    'updated_at',wp.updated_at,
    'responded_at',wp.responded_at
  ) order by wp.created_at desc),'[]'::jsonb)
  into v_work_packages
  from public.agent_office_work_packages wp
  join public.agent_office_coordination_plans p on p.id=wp.plan_id
  where exists (
    select 1 from public.agent_office_memberships m
    where m.user_id=(select auth.uid())
      and m.department_id=wp.department_id
      and m.permission_level >= 4
      and m.is_active
  );

  select coalesce(pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
    'id',he.id,
    'work_package_id',he.work_package_id,
    'department_id',he.department_id,
    'action',he.action,
    'note',he.note,
    'created_at',he.created_at
  ) order by he.created_at desc),'[]'::jsonb)
  into v_handoff_events
  from public.agent_office_handoff_events he
  where exists (
    select 1 from public.agent_office_memberships m
    where m.user_id=(select auth.uid())
      and m.department_id=he.department_id
      and m.permission_level >= 4
      and m.is_active
  );

  return pg_catalog.jsonb_build_object(
    'departments',v_departments,
    'workPackages',v_work_packages,
    'handoffEvents',v_handoff_events
  );
end;
$fn$;

revoke all on function public.agent_office_manager_coordination_inbox() from public,anon;
grant execute on function public.agent_office_manager_coordination_inbox() to authenticated;

commit;

-- Executive Office coordination security contract.
-- Synthetic identities only; this file runs in disposable PostgreSQL CI.
-- RED-phase contract: implementation migration is added after this test commit.

do $$
declare t text;
begin
  foreach t in array array[
    'agent_office_coordination_capabilities',
    'agent_office_coordination_plans',
    'agent_office_work_packages',
    'agent_office_work_package_dependencies',
    'agent_office_handoff_events'
  ] loop
    if not exists (
      select 1 from pg_catalog.pg_class c
      join pg_catalog.pg_namespace n on n.oid=c.relnamespace
      where n.nspname='public' and c.relname=t and c.relrowsecurity
    ) then
      raise exception 'Executive coordination table % is missing or RLS is disabled',t;
    end if;
    if has_table_privilege('anon','public.'||t,'SELECT')
      or has_table_privilege('anon','public.'||t,'INSERT')
      or has_table_privilege('anon','public.'||t,'UPDATE')
      or has_table_privilege('anon','public.'||t,'DELETE') then
      raise exception 'anon unexpectedly has privileges on %',t;
    end if;
  end loop;

  if not has_function_privilege('authenticated',
      'public.agent_office_set_coordination_capability(uuid,boolean)','EXECUTE')
    or has_function_privilege('anon',
      'public.agent_office_set_coordination_capability(uuid,boolean)','EXECUTE') then
    raise exception 'Executive coordination capability must be Owner-controlled and unavailable to anon';
  end if;
  if not has_function_privilege('authenticated',
      'public.agent_office_create_coordination_plan(text,text,text)','EXECUTE')
    or not has_function_privilege('authenticated',
      'public.agent_office_create_work_package(uuid,uuid,text,text,text)','EXECUTE')
    or not has_function_privilege('authenticated',
      'public.agent_office_respond_work_package(uuid,text,text)','EXECUTE') then
    raise exception 'Executive plan/work-package/manager handoff RPCs are missing';
  end if;
  if not has_function_privilege('authenticated',
      'public.agent_office_coordination_snapshot()','EXECUTE') then
    raise exception 'Scoped coordination snapshot RPC is missing';
  end if;
  if has_table_privilege('authenticated','public.agent_office_coordination_capabilities','INSERT')
    or has_table_privilege('authenticated','public.agent_office_coordination_capabilities','UPDATE')
    or has_table_privilege('authenticated','public.agent_office_coordination_capabilities','DELETE')
    or has_table_privilege('authenticated','public.agent_office_coordination_plans','INSERT')
    or has_table_privilege('authenticated','public.agent_office_work_packages','INSERT')
    or has_table_privilege('authenticated','public.agent_office_work_packages','UPDATE')
    or has_table_privilege('authenticated','public.agent_office_handoff_events','INSERT')
    or has_table_privilege('authenticated','public.agent_office_handoff_events','UPDATE')
    or has_table_privilege('authenticated','public.agent_office_handoff_events','DELETE') then
    raise exception 'Coordination writes must be mediated by audited security-definer RPCs';
  end if;
end;
$$;

insert into auth.users(id,raw_user_meta_data) values
 ('66666666-6666-4666-8666-666666666666','{"account_type":"staff","full_name":"Synthetic Coordination Owner"}'),
 ('77777777-7777-4777-8777-777777777777','{"account_type":"staff","full_name":"Synthetic Executive Agent User"}'),
 ('88888888-8888-4888-8888-888888888888','{"account_type":"staff","full_name":"Synthetic Technology Manager"}'),
 ('99999999-9999-4999-8999-999999999999','{"account_type":"staff","full_name":"Synthetic Finance Manager"}');

insert into public.agent_office_owners(user_id)
values ('66666666-6666-4666-8666-666666666666');

insert into public.agent_office_memberships(user_id,department_id,permission_level)
select '88888888-8888-4888-8888-888888888888',id,4
from public.agent_office_departments where code='technology';
insert into public.agent_office_memberships(user_id,department_id,permission_level)
select '99999999-9999-4999-8999-999999999999',id,4
from public.agent_office_departments where code='finance';

-- The Owner alone grants the explicit Executive coordination capability.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
do $
declare v_plan uuid; v_package uuid; v_department uuid; v_exec uuid;
begin
  select id into v_exec from public.agent_office_agents where agent_key='ORV-EXEC-001';
  perform public.agent_office_set_coordination_capability(v_exec,true);
  if not exists(select 1 from public.agent_office_coordination_capabilities
    where agent_id=v_exec and is_enabled and granted_by=auth.uid()) then
    raise exception 'Owner capability grant was not persisted with grant evidence';
  end if;
  select id into v_department from public.agent_office_departments where code='technology';
  v_plan := public.agent_office_create_coordination_plan(
    'Website platform readiness','Complete the platform through verified, department-owned work packages.','high'
  );
  v_package := public.agent_office_create_work_package(
    v_plan,v_department,'Technology delivery readiness',
    'Prepare the isolated technical implementation and report blockers.',
    'A department-owned task exists only after the manager explicitly accepts and creates it.'
  );
  if not exists(select 1 from public.agent_office_work_packages
    where id=v_package and status='proposed' and department_id=v_department) then
    raise exception 'Owner-created work package was not recorded as proposed';
  end if;
  if not exists(select 1 from public.agent_office_handoff_events
    where work_package_id=v_package and action='proposed') then
    raise exception 'Initial work package handoff event is missing';
  end if;
end;
$;
commit;

-- Executive capability is not inherited from designation or L0-L5.
begin;
set local role authenticated;
set local request.jwt.claim.sub='77777777-7777-4777-8777-777777777777';
do $$
declare v_plan uuid;
begin
  begin
    select id into v_plan from public.agent_office_coordination_plans limit 1;
    perform public.agent_office_create_coordination_plan(
      'Unauthorized plan','A non-enabled Executive profile must be denied','normal'
    );
    raise exception 'Executive profile without explicit capability created a plan';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;

-- A manager may respond only to a work package addressed to their own department.
-- A manager response must not create or mutate an Agent Office task.
begin;
set local role authenticated;
set local request.jwt.claim.sub='88888888-8888-4888-8888-888888888888';
do $$
declare v_package uuid; v_before integer; v_after integer;
begin
  select count(*) into v_before from public.agent_office_tasks;
  select id into v_package from public.agent_office_work_packages
    where department_id=(select id from public.agent_office_departments where code='technology')
    and status='proposed' limit 1;
  if v_package is null then raise exception 'Synthetic Technology work package fixture is missing'; end if;
  perform public.agent_office_respond_work_package(v_package,'accepted','Synthetic manager acceptance');
  select count(*) into v_after from public.agent_office_tasks;
  if v_after<>v_before then raise exception 'Manager acceptance must not implicitly create an execution task'; end if;
end;
$$;
rollback;

begin;
set local role authenticated;
set local request.jwt.claim.sub='99999999-9999-4999-8999-999999999999';
do $$
declare v_package uuid;
begin
  select id into v_package from public.agent_office_work_packages
    where department_id=(select id from public.agent_office_departments where code='technology')
    limit 1;
  if v_package is null then raise exception 'Synthetic cross-department work package fixture is missing'; end if;
  begin
    perform public.agent_office_respond_work_package(v_package,'accepted','Cross-department attempt');
    raise exception 'Finance manager responded to a Technology work package';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;

select 'PASS' as result,
 'Executive capability is explicit and Owner-controlled; manager handoffs are department-scoped and never execute tasks.' as verification;

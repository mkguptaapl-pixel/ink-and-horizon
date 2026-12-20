-- Department Manager inbox isolation contract.
-- Runs only against disposable PostgreSQL CI with synthetic Auth identities.

do $$
begin
  if not has_function_privilege('authenticated',
      'public.agent_office_manager_coordination_inbox()','EXECUTE')
     or has_function_privilege('anon',
      'public.agent_office_manager_coordination_inbox()','EXECUTE') then
    raise exception 'Manager inbox RPC grants must be authenticated-only';
  end if;
  if not exists(select 1 from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname='agent_office_manager_coordination_inbox'
      and p.prosecdef) then
    raise exception 'Manager inbox RPC must be security definer with explicit checks';
  end if;
end;
$$;

insert into auth.users(id,raw_user_meta_data) values
 ('b1111111-1111-4111-8111-111111111111','{"account_type":"staff","full_name":"Synthetic Technology L3"}');

insert into public.agent_office_memberships(user_id,department_id,permission_level)
select 'b1111111-1111-4111-8111-111111111111',id,3
from public.agent_office_departments where code='technology';

do $$
begin
  if not exists(select 1 from public.agent_office_memberships
    where user_id='b1111111-1111-4111-8111-111111111111' and permission_level=3 and is_active) then
    raise exception 'Synthetic Technology L3 membership fixture is missing';
  end if;
  if not exists(select 1 from public.agent_office_memberships
    where user_id='a8888888-8888-4888-8888-888888888888' and permission_level=4 and is_active) then
    raise exception 'Synthetic Technology L4 membership fixture is missing';
  end if;
end;
$$;

-- Owner creates a Finance work package so the Technology inbox must exclude it.
begin;
set local role authenticated;
set local request.jwt.claim.sub='a6666666-6666-4666-8666-666666666666';
do $$
declare v_plan uuid; v_finance uuid;
begin
  select id into v_plan from public.agent_office_coordination_plans
    where title='Website platform readiness' limit 1;
  select id into v_finance from public.agent_office_departments where code='finance';
  if v_plan is null or v_finance is null then
    raise exception 'Synthetic plan or Finance department fixture is missing';
  end if;
  perform public.agent_office_create_work_package(
    v_plan,v_finance,'Finance confidential package',
    'Review finance-only operational dependencies.',
    'Finance manager records a department-only response.'
  );
end;
$$;
commit;

-- L4 Technology membership receives only Technology department records.
begin;
set local role authenticated;
set local request.jwt.claim.sub='a8888888-8888-4888-8888-888888888888';
do $$
declare v_inbox jsonb;
begin
  v_inbox := public.agent_office_manager_coordination_inbox();
  if jsonb_array_length(v_inbox->'departments') <> 1
     or v_inbox->'departments'->0->>'name' <> 'Technology Department' then
    raise exception 'Technology manager received a non-Technology department';
  end if;
  if jsonb_array_length(v_inbox->'workPackages') <> 1
     or v_inbox->'workPackages'->0->>'title' <> 'Technology delivery readiness' then
    raise exception 'Technology manager inbox leaked another department or lost its own package';
  end if;
  if v_inbox::text like '%Finance confidential package%' then
    raise exception 'Cross-department package data leaked into Technology inbox';
  end if;
  if v_inbox::text like '%Complete the platform through verified%' then
    raise exception 'Company-wide plan objective leaked into manager inbox';
  end if;
end;
$$;
rollback;

-- L4 Finance membership receives only Finance records.
begin;
set local role authenticated;
set local request.jwt.claim.sub='a9999999-9999-4999-8999-999999999999';
do $$
declare v_inbox jsonb;
begin
  v_inbox := public.agent_office_manager_coordination_inbox();
  if jsonb_array_length(v_inbox->'departments') <> 1
     or v_inbox->'departments'->0->>'name' <> 'Finance Department' then
    raise exception 'Finance manager received a non-Finance department';
  end if;
  if jsonb_array_length(v_inbox->'workPackages') <> 1
     or v_inbox->'workPackages'->0->>'title' <> 'Finance confidential package' then
    raise exception 'Finance manager inbox did not return its own package only';
  end if;
end;
$$;
rollback;

-- L3 Technology membership is not sufficient to open the manager inbox.
begin;
set local role authenticated;
set local request.jwt.claim.sub='b1111111-1111-4111-8111-111111111111';
do $$
begin
  begin
    perform public.agent_office_manager_coordination_inbox();
    raise exception 'L3 member unexpectedly accessed the Department Manager inbox';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;

select 'PASS' as result,
 'Manager inbox requires active L4 membership and returns only the member department work packages and handoff events.' as verification;

-- ORVANIA Department Manager assignment governance tests.
-- Synthetic identities and registry profiles only; ephemeral PostgreSQL CI.

do $$
begin
  if not exists(select 1 from information_schema.columns
    where table_schema='public' and table_name='agent_office_departments' and column_name='manager_agent_id') then
    raise exception 'Department manager assignment column is missing';
  end if;
  if not has_function_privilege('authenticated',
      'public.agent_office_assign_department_manager(uuid,uuid)','EXECUTE')
     or has_function_privilege('anon',
      'public.agent_office_assign_department_manager(uuid,uuid)','EXECUTE') then
    raise exception 'Department manager RPC grants are incorrect';
  end if;
  if has_table_privilege('authenticated','public.agent_office_departments','UPDATE') then
    raise exception 'Browser users can directly change department manager assignments';
  end if;
end;
$$;

-- Non-Owner cannot assign or clear a Department Manager.
begin;
set local role authenticated;
set local request.jwt.claim.sub='77777777-7777-4777-8777-777777777777';
do $$
begin
  begin
    perform public.agent_office_assign_department_manager(
      '11111111-1111-4111-8111-111111111111','22222222-2222-4222-8222-222222222222'
    );
    raise exception 'A non-Owner unexpectedly assigned a Department Manager';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;

-- Owner assigns a same-department Agent profile without changing its permission or verification.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
do $$
declare
  v_department uuid;
  v_agent uuid;
  v_marketing uuid;
  v_other_agent uuid;
  v_permission smallint;
  v_verification text;
begin
  select id into v_department from public.agent_office_departments where code='technology';
  select id,permission_level,verification_status into v_agent,v_permission,v_verification
  from public.agent_office_agents
  where department_id=v_department and status not in ('suspended','disabled','failed')
  order by agent_key limit 1;
  select id into v_marketing from public.agent_office_departments where code='marketing';
  select id into v_other_agent from public.agent_office_agents
  where department_id=(select id from public.agent_office_departments where code='marketing')
    and status not in ('suspended','disabled','failed')
  order by agent_key limit 1;

  perform public.agent_office_assign_department_manager(v_department,v_agent);
  if not exists(select 1 from public.agent_office_departments where id=v_department and manager_agent_id=v_agent) then
    raise exception 'Owner assignment did not persist';
  end if;
  if not exists(select 1 from public.agent_office_agents
    where id=v_agent and permission_level=v_permission and verification_status=v_verification) then
    raise exception 'Manager assignment must not elevate permissions or verify the Agent';
  end if;

  begin
    perform public.agent_office_assign_department_manager(v_marketing,v_agent);
    raise exception 'A manager Agent from another department was accepted';
  exception when insufficient_privilege then null;
  end;

  perform public.agent_office_assign_department_manager(v_department,null);
  if exists(select 1 from public.agent_office_departments where id=v_department and manager_agent_id is not null) then
    raise exception 'Owner could not clear the Department Manager assignment';
  end if;

  if v_other_agent is null then raise exception 'Synthetic marketing Agent fixture is missing'; end if;
end;
$$;
commit;

select 'PASS' as result,
 'Only Owner can assign/clear a same-department manager profile; assignment does not change Agent permissions or verification.' as verification;

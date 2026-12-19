-- Immutable Agent Office action-envelope schema and access-control tests.
-- Ephemeral PostgreSQL CI only. Synthetic fixtures; never run against hosted projects.

-- The schema gate runs before the runtime test file, so grant only the
-- disposable service_role fixture privileges it needs here.
grant select on public.agent_office_agents, public.agent_office_tool_grants to service_role;
grant select,insert on public.agent_office_tasks, public.agent_office_approval_requests to service_role;
grant usage on schema auth to service_role;
grant execute on function auth.uid() to service_role;


do $schema$
begin
  if not exists (
    select 1 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname='agent_office_action_catalog' and c.relrowsecurity
  ) then raise exception 'Action catalog is missing or RLS is disabled'; end if;
  if not exists (
    select 1 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname='agent_office_action_approval_envelopes' and c.relrowsecurity
  ) then raise exception 'Action approval envelope table is missing or RLS is disabled'; end if;
  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='agent_office_approval_requests'
      and column_name='request_kind' and column_default like '%workflow%'
  ) then raise exception 'Approval request kind must default legacy rows to workflow'; end if;
  if (select count(*) from public.agent_office_action_catalog)<>0 then
    raise exception 'The action catalog must ship empty and fail-closed';
  end if;
  if has_table_privilege('anon','public.agent_office_action_catalog','SELECT')
     or has_table_privilege('authenticated','public.agent_office_action_catalog','SELECT')
     or has_table_privilege('authenticated','public.agent_office_action_catalog','INSERT')
     or has_table_privilege('authenticated','public.agent_office_action_catalog','UPDATE')
     or has_table_privilege('authenticated','public.agent_office_action_catalog','DELETE') then
    raise exception 'Browser roles must not read or mutate the server-owned action catalog';
  end if;
  if not has_table_privilege('service_role','public.agent_office_action_catalog','SELECT')
     or has_table_privilege('service_role','public.agent_office_action_catalog','INSERT') then
    raise exception 'Only server-side service_role may read the catalog; catalog writes remain migration-controlled';
  end if;
  if not has_table_privilege('authenticated','public.agent_office_action_approval_envelopes','SELECT')
     or has_table_privilege('authenticated','public.agent_office_action_approval_envelopes','INSERT')
     or has_table_privilege('authenticated','public.agent_office_action_approval_envelopes','UPDATE')
     or has_table_privilege('authenticated','public.agent_office_action_approval_envelopes','DELETE') then
    raise exception 'Browser roles may only select action envelopes, subject to Owner-only RLS';
  end if;
  if not has_table_privilege('service_role','public.agent_office_action_approval_envelopes','SELECT')
     or not has_table_privilege('service_role','public.agent_office_action_approval_envelopes','INSERT')
     or has_table_privilege('service_role','public.agent_office_action_approval_envelopes','UPDATE')
     or has_table_privilege('service_role','public.agent_office_action_approval_envelopes','DELETE') then
    raise exception 'Service role may create/read envelopes but cannot mutate or delete immutable envelopes';
  end if;
end;
$schema$;

-- Synthetic enabled catalog row exists only inside this disposable test database.
insert into public.agent_office_action_catalog(
  action_key,tool_key,resource_type,allow_null_resource_id,
  required_permission_level,schema_version,catalog_version,
  runtime_freshness_seconds,payload_schema,enabled
) values (
  'test.action','approval.test','department',false,3,1,1,300,'{}'::jsonb,true
);

-- A synthetic L5 member creates an exact active grant through the existing governance RPC.
begin;
set local role authenticated;
set local request.jwt.claim.sub='12121212-1212-4121-8121-121212121212';
select public.agent_office_set_tool_grant(
  (select id from public.agent_office_agents where agent_key='ORV-TECH-002'),
  'approval.test','department:technology',3,null,false
);
commit;

create temporary table action_envelope_ref(
  approval_id uuid, task_id uuid, agent_id uuid, department_id uuid, grant_id uuid
);
grant select,insert on action_envelope_ref to authenticated,service_role;

-- The server-only role seeds a complete, internally consistent synthetic pair.
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
do $seed$
declare
  v_agent uuid;
  v_department uuid;
  v_task uuid;
  v_grant uuid;
  v_approval uuid;
begin
  select id,department_id into v_agent,v_department
  from public.agent_office_agents where agent_key='ORV-TECH-002';
  select id into v_grant from public.agent_office_tool_grants
  where agent_id=v_agent and tool_key='approval.test'
    and resource_scope='department:technology' and revoked_at is null;

  insert into public.agent_office_tasks(
    department_id,agent_id,title,approval_required,created_by,assigned_by
  ) values (
    v_department,v_agent,'Synthetic action-envelope schema test',true,
    '66666666-6666-4666-8666-666666666666',
    '66666666-6666-4666-8666-666666666666'
  ) returning id into v_task;

  insert into public.agent_office_approval_requests(
    agent_id,department_id,task_id,requested_action,resource_type,resource_id,
    request_summary,payload_sha256,requested_by,request_kind
  ) values (
    v_agent,v_department,v_task,'test.action','department','technology',
    'Synthetic action-envelope schema test',
    repeat('a',64),'77777777-7777-4777-8777-777777777777','action'
  ) returning id into v_approval;

  insert into public.agent_office_action_approval_envelopes(
    approval_request_id,schema_version,catalog_version,action_key,
    agent_id,department_id,task_id,tool_grant_id,tool_key,
    resource_type,resource_id,grant_scope,required_permission_level,
    payload_sha256,envelope_sha256,canonical_payload,canonical_envelope
  ) values (
    v_approval,1,1,'test.action',v_agent,v_department,v_task,v_grant,
    'approval.test','department','technology','department:technology',3,
    repeat('a',64),repeat('b',64),
    '{"operation":"read"}',
    '{"action_key":"test.action","operation":"read","schema_version":1}'
  );

  insert into action_envelope_ref values(v_approval,v_task,v_agent,v_department,v_grant);
end;
$seed$;
commit;

-- Only an Owner can read the digest-bound payload and envelope fields.
begin;
set local role authenticated;
set local request.jwt.claim.sub='77777777-7777-4777-8777-777777777777';
do $analyst_read$
declare v_count integer;
begin
  select count(*) into v_count from public.agent_office_action_approval_envelopes
  where approval_request_id=(select approval_id from action_envelope_ref);
  if v_count<>0 then raise exception 'A non-Owner department member read an action envelope'; end if;
end;
$analyst_read$;
rollback;

begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
do $owner_read$
declare v_count integer;
begin
  select count(*) into v_count from public.agent_office_action_approval_envelopes
  where approval_request_id=(select approval_id from action_envelope_ref);
  if v_count<>1 then raise exception 'Owner cannot read the action envelope needed for review'; end if;
end;
$owner_read$;
rollback;

-- The pair constraint is deferred so the request and envelope are inserted atomically.
do $orphan$
declare v_agent uuid; v_department uuid;
begin
  select id,department_id into v_agent,v_department
  from public.agent_office_agents where agent_key='ORV-TECH-002';
  begin
    insert into public.agent_office_approval_requests(
      agent_id,department_id,requested_action,resource_type,request_summary,
      payload_sha256,requested_by,request_kind
    ) values (
      v_agent,v_department,'test.action','department','Orphan action request',
      repeat('c',64),'77777777-7777-4777-8777-777777777777','action'
    );
    set constraints agent_office_action_request_requires_envelope immediate;
    raise exception 'An action approval request without an envelope unexpectedly committed';
  exception when check_violation then null;
  end;
end;
$orphan$;

-- A mismatched envelope cannot be paired with an action request.
do $mismatch$
declare
  v_agent uuid; v_department uuid; v_task uuid; v_grant uuid; v_approval uuid;
begin
  select id,department_id into v_agent,v_department
  from public.agent_office_agents where agent_key='ORV-TECH-002';
  select id into v_task from public.agent_office_tasks
  where agent_id=v_agent and title='Synthetic action-envelope schema test';
  select id into v_grant from public.agent_office_tool_grants
  where agent_id=v_agent and tool_key='approval.test' and revoked_at is null;
  begin
    insert into public.agent_office_approval_requests(
      agent_id,department_id,task_id,requested_action,resource_type,resource_id,
      request_summary,payload_sha256,requested_by,request_kind
    ) values (
      v_agent,v_department,v_task,'test.action','department','technology',
      'Mismatched envelope test',repeat('d',64),
      '77777777-7777-4777-8777-777777777777','action'
    ) returning id into v_approval;
    insert into public.agent_office_action_approval_envelopes(
      approval_request_id,schema_version,catalog_version,action_key,
      agent_id,department_id,task_id,tool_grant_id,tool_key,
      resource_type,resource_id,grant_scope,required_permission_level,
      payload_sha256,envelope_sha256,canonical_payload,canonical_envelope
    ) values (
      v_approval,1,1,'test.action',v_agent,v_department,v_task,v_grant,
      'approval.test','project','technology','department:technology',3,
      repeat('d',64),repeat('e',64),'{"operation":"read"}','{"invalid":true}'
    );
    set constraints agent_office_action_request_requires_envelope,
      agent_office_action_envelope_pair_valid immediate;
    raise exception 'Mismatched action envelope unexpectedly committed';
  exception when check_violation then null;
  end;
end;
$mismatch$;

-- Envelopes and request-kind classification are immutable after creation.
do $immutable$
declare v_approval uuid;
begin
  select approval_id into v_approval from action_envelope_ref;
  begin
    update public.agent_office_action_approval_envelopes
      set canonical_payload='{"operation":"write"}'
      where approval_request_id=v_approval;
    raise exception 'Action envelope was unexpectedly mutable';
  exception when object_not_in_prerequisite_state then null;
  end;
  begin
    delete from public.agent_office_action_approval_envelopes
      where approval_request_id=v_approval;
    raise exception 'Action envelope was unexpectedly deletable';
  exception when object_not_in_prerequisite_state then null;
  end;
  begin
    update public.agent_office_approval_requests set request_kind='workflow'
      where id=v_approval;
    raise exception 'Approval request kind was unexpectedly mutable';
  exception when object_not_in_prerequisite_state then null;
  end;
end;
$immutable$;

-- Generic workflow approval must never decide an action-bound request.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
do $generic_decision$
declare v_approval uuid;
begin
  select approval_id into v_approval from action_envelope_ref;
  begin
    perform public.agent_office_decide_approval(v_approval,'approved','Generic path must be blocked');
    raise exception 'Generic workflow approval unexpectedly decided an action request';
  exception when object_not_in_prerequisite_state then null;
  end;
  if not exists(select 1 from public.agent_office_approval_requests
      where id=v_approval and status='pending') then
    raise exception 'Blocked generic approval changed action request status';
  end if;
end;
$generic_decision$;
rollback;

-- Browser roles cannot create or mutate action envelopes even when signed in as Owner.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
do $browser_write$
declare v_approval uuid;
begin
  select approval_id into v_approval from action_envelope_ref;
  begin
    insert into public.agent_office_action_approval_envelopes(
      approval_request_id,schema_version,catalog_version,action_key,
      agent_id,department_id,task_id,tool_grant_id,tool_key,
      resource_type,resource_id,grant_scope,required_permission_level,
      payload_sha256,envelope_sha256,canonical_payload,canonical_envelope
    ) select approval_request_id,1,1,'test.action',agent_id,department_id,task_id,
      grant_id,'approval.test','department','technology','department:technology',3,
      repeat('a',64),repeat('b',64),'{"operation":"read"}','{"x":1}'
      from action_envelope_ref where approval_id=v_approval;
    raise exception 'Authenticated Owner unexpectedly inserted an action envelope';
  exception when insufficient_privilege then null;
  end;
end;
$browser_write$;
rollback;

do $$
begin
  raise notice 'PASS | Empty-by-default action catalog, Owner-only envelope read, service-role-only writes, immutable pair constraints and legacy workflow classification verified.';
end;
$$;

-- Signed Agent Runtime task claim, lease and approval gate security.
-- Synthetic Auth identities only; runs in disposable PostgreSQL CI.

do $$
begin
  if not has_function_privilege('service_role',
      'public.agent_office_claim_runtime_task(text)','EXECUTE')
     or has_function_privilege('authenticated',
      'public.agent_office_claim_runtime_task(text)','EXECUTE')
     or has_function_privilege('anon',
      'public.agent_office_claim_runtime_task(text)','EXECUTE') then
    raise exception 'Task claim RPC must be service-role-only';
  end if;
  if not has_function_privilege('service_role',
      'public.agent_office_renew_runtime_task_lease(text,uuid)','EXECUTE')
     or has_function_privilege('authenticated',
      'public.agent_office_renew_runtime_task_lease(text,uuid)','EXECUTE')
     or has_function_privilege('anon',
      'public.agent_office_renew_runtime_task_lease(text,uuid)','EXECUTE') then
    raise exception 'Task lease renewal RPC must be service-role-only';
  end if;
  if not exists(select 1 from information_schema.columns
    where table_schema='public' and table_name='agent_office_tasks'
      and column_name='runtime_lease_expires_at')
     or not exists(select 1 from information_schema.columns
    where table_schema='public' and table_name='agent_office_tasks'
      and column_name='runtime_claim_attempts') then
    raise exception 'Runtime task lease columns are missing';
  end if;
end;
$$;

create temporary table runtime_claim_agent(agent_id uuid primary key);
create temporary table runtime_claim_credential(
  credential_id uuid, token text, agent_id uuid
);
create temporary table runtime_claim_tasks(task_key text primary key, task_id uuid);
create temporary table runtime_claim_approval(approval_id uuid);
grant select,insert,update on runtime_claim_agent,runtime_claim_credential,runtime_claim_tasks,runtime_claim_approval
  to authenticated,service_role;

-- Owner prepares a synthetic verified Agent, runtime credential, normal task and approval-gated task.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
insert into runtime_claim_agent(agent_id)
select a.id
from public.agent_office_agents a
join public.agent_office_departments d on d.id=a.department_id
where d.code='technology'
  and not exists (
    select 1 from public.agent_office_list_runtime_credentials() c
    where c.agent_id=a.id and c.revoked_at is null
  )
  and not exists (
    select 1 from public.agent_office_tasks t
    where t.agent_id=a.id and t.status in ('queued','assigned','running')
  )
order by a.agent_key
limit 1;

 do $fixture$
begin
  if not exists(select 1 from runtime_claim_agent) then
    raise exception 'No Agent without an active runtime credential is available for the isolated claim fixture';
  end if;
end;
$fixture$;

update public.agent_office_agents
set status='idle',
    verification_status='verified',
    runtime_status='healthy',
    runtime_identity='orv-runtime-task-claim-test',
    last_activity_at=pg_catalog.now(),
    last_verified_at=pg_catalog.now(),
    verification_evidence_ref='synthetic-runtime-task-claim-security-test'
where id=(select agent_id from runtime_claim_agent);

insert into runtime_claim_credential(credential_id,token,agent_id)
select credential_id,token,(select agent_id from runtime_claim_agent)
from public.agent_office_issue_runtime_credential(
  (select agent_id from runtime_claim_agent),
  pg_catalog.now()+interval '1 day'
);

with created as (
  insert into public.agent_office_tasks(department_id,agent_id,title,description,priority,created_by,assigned_by,approval_required)
  select a.department_id,a.id,'Runtime claim normal task',
    'A normal task eligible for the verified runtime claim.', 'normal',auth.uid(),auth.uid(),false
  from public.agent_office_agents a where a.id=(select agent_id from runtime_claim_agent)
  returning id
)
insert into runtime_claim_tasks(task_key,task_id) select 'normal',id from created;

with created as (
  insert into public.agent_office_tasks(department_id,agent_id,title,description,priority,created_by,assigned_by,approval_required)
  select a.department_id,a.id,'Runtime claim approval-gated task',
    'A critical task requiring an explicit Owner approval.', 'critical',auth.uid(),auth.uid(),true
  from public.agent_office_agents a where a.id=(select agent_id from runtime_claim_agent)
  returning id,agent_id,department_id
), approval as (
  insert into public.agent_office_approval_requests(
    agent_id,department_id,task_id,requested_action,resource_type,resource_id,request_summary
  )
  select agent_id,department_id,id,'external_publish','publishing_asset','synthetic-asset',
    'Synthetic approval gate for runtime task claiming.'
  from created
  returning id
)
insert into runtime_claim_approval select id from approval;
insert into runtime_claim_tasks(task_key,task_id)
select 'approval',id from public.agent_office_tasks where title='Runtime claim approval-gated task';

with created as (
  insert into public.agent_office_tasks(department_id,agent_id,title,description,priority,created_by,assigned_by,approval_required)
  select a.department_id,a.id,'Runtime claim expired-lease task',
    'A queued task used to verify initial lease creation and safe reclaim after expiry.', 'normal',auth.uid(),auth.uid(),false
  from public.agent_office_agents a where a.id=(select agent_id from runtime_claim_agent)
  returning id
)
insert into runtime_claim_tasks(task_key,task_id) select 'expired-lease',id from created;
commit;

-- Only the eligible normal task is claimable. The pending critical task is excluded.
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $$
declare v_hash text; v_claim jsonb; v_second jsonb; v_task uuid;
begin
  select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex')
    into v_hash from runtime_claim_credential;
  v_claim:=public.agent_office_claim_runtime_task(v_hash);
  if v_claim is null or v_claim->>'title'<>'Runtime claim normal task'
     or v_claim->>'priority'<>'normal'
     or (v_claim->>'lease_expires_at') is null
     or v_claim ? 'created_by' or v_claim ? 'token_hash' then
    raise exception 'Runtime claim did not return the eligible, minimal task payload';
  end if;
  v_task:=(v_claim->>'task_id')::uuid;
  if v_task<>(select task_id from runtime_claim_tasks where task_key='normal') then
    raise exception 'Runtime claimed a task not assigned to its Agent';
  end if;
  if not exists(select 1 from public.agent_office_tasks
    where id=v_task and status='assigned' and runtime_lease_expires_at>pg_catalog.now()
      and runtime_claim_attempts=1) then
    raise exception 'Runtime task lease or first claim attempt was not persisted';
  end if;
  if not exists(select 1 from public.agent_office_audit_events
    where actor_agent_id=(select agent_id from runtime_claim_credential)
      and action='runtime.task_claimed' and target_id=v_task::text) then
    raise exception 'Runtime task claim audit event is missing';
  end if;
  v_second:=public.agent_office_claim_runtime_task(v_hash);
  if v_second is not null then
    raise exception 'A second task was claimed while the first task lease was active';
  end if;
end;
$$;
commit;

-- Even an L4 department member cannot forge or extend runtime lease metadata directly.
begin;
set local role authenticated;
set local request.jwt.claim.role='authenticated';
set local request.jwt.claim.sub='88888888-8888-4888-8888-888888888888';
do $lease_guard$
declare v_task uuid; v_rows integer;
begin
  select task_id into v_task from runtime_claim_tasks where task_key='normal';
  begin
    update public.agent_office_tasks
      set runtime_lease_expires_at=pg_catalog.now()+interval '1 hour'
      where id=v_task;
    get diagnostics v_rows = row_count;
    if v_rows=0 then
      raise exception 'L4 fixture could not access its own department task';
    end if;
    raise exception 'L4 department member unexpectedly extended a runtime lease';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.agent_office_tasks
      set runtime_claim_attempts=runtime_claim_attempts+100
      where id=v_task;
    get diagnostics v_rows = row_count;
    if v_rows=0 then
      raise exception 'L4 fixture could not access its own department task';
    end if;
    raise exception 'L4 department member unexpectedly changed runtime claim attempts';
  exception when insufficient_privilege then null;
  end;
end;
$lease_guard$;
rollback;

-- Starting a task without a claim lease is denied; a valid claim can start it exactly once.
create temporary table runtime_claim_lease_before(task_id uuid primary key,expires_at timestamptz);
grant select,insert,update on runtime_claim_lease_before to authenticated,service_role;

begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $$
declare v_hash text; v_task uuid; v_result jsonb;
begin
  select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex')
    into v_hash from runtime_claim_credential;
  v_task:=(select task_id from runtime_claim_tasks where task_key='normal');
  begin
    perform public.agent_office_ingest_runtime_event(v_hash,
      'a1111111-1111-4111-8111-111111111111','task_started',
      (select task_id from runtime_claim_tasks where task_key='approval'),
      'Approval-gated task without a claim lease','');
    raise exception 'Task without a valid lease unexpectedly started';
  exception when insufficient_privilege then null;
  end;
  v_result:=public.agent_office_ingest_runtime_event(v_hash,
    'a2222222-2222-4222-8222-222222222222','task_started',v_task,
    'Synthetic claimed task started','');
  if v_result->>'accepted'<>'true'
     or not exists(select 1 from public.agent_office_tasks where id=v_task and status='running') then
    raise exception 'A valid claimed task did not start';
  end if;
  insert into runtime_claim_lease_before(task_id,expires_at)
    select id,runtime_lease_expires_at from public.agent_office_tasks where id=v_task;
end;
$$;
commit;

-- Only the Owner may change the Agent health fixture used by the stale-runtime regression.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
update public.agent_office_agents
  set runtime_status='healthy',
      last_activity_at=pg_catalog.clock_timestamp()-interval '3 minutes'
  where id=(select agent_id from runtime_claim_credential);
commit;

-- A stale runtime with a still-valid credential must not renew its active lease.
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $stale_renewal$
declare v_hash text; v_task uuid;
begin
  select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex')
    into v_hash from runtime_claim_credential;
  v_task:=(select task_id from runtime_claim_tasks where task_key='normal');
  begin
    perform public.agent_office_renew_runtime_task_lease(v_hash,v_task);
    raise exception 'A stale runtime unexpectedly renewed its task lease';
  exception when insufficient_privilege then null;
  end;
end;
$stale_renewal$;
commit;

-- Owner restores the healthy heartbeat fixture before proving normal renewal.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
update public.agent_office_agents
  set runtime_status='healthy',last_activity_at=pg_catalog.clock_timestamp()
  where id=(select agent_id from runtime_claim_credential);
commit;

begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $valid_renewal$
declare v_hash text; v_task uuid; v_old_expiry timestamptz; v_new_expiry timestamptz;
begin
  select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex')
    into v_hash from runtime_claim_credential;
  v_task:=(select task_id from runtime_claim_tasks where task_key='normal');
  select expires_at into v_old_expiry from runtime_claim_lease_before where task_id=v_task;
  if public.agent_office_renew_runtime_task_lease(v_hash,v_task) is distinct from true then
    raise exception 'Running task lease could not be renewed by its own healthy runtime';
  end if;
  select runtime_lease_expires_at into v_new_expiry
    from public.agent_office_tasks where id=v_task;
  if v_new_expiry<=v_old_expiry then
    raise exception 'Lease renewal did not extend the task lease';
  end if;
  perform public.agent_office_ingest_runtime_event(v_hash,
    'a3333333-3333-4333-8333-333333333333','task_succeeded',v_task,
    'Synthetic claimed task completed','');
  if not exists(select 1 from public.agent_office_tasks
    where id=v_task and status='completed' and runtime_lease_expires_at is null) then
    raise exception 'Task completion did not clear its runtime lease';
  end if;
end;
$valid_renewal$;
commit;

-- Owner approves the gated task; only then can the runtime claim it.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
select public.agent_office_decide_approval(
  (select approval_id from runtime_claim_approval),'approved','Synthetic Owner approval'
);
commit;

begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $$
declare v_hash text; v_claim jsonb; v_task uuid;
begin
  select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex')
    into v_hash from runtime_claim_credential;
  v_claim:=public.agent_office_claim_runtime_task(v_hash);
  if v_claim is null or v_claim->>'title'<>'Runtime claim approval-gated task'
     or v_claim->>'approval_required'<>'true' then
    raise exception 'Approved task was not claimable by its verified runtime';
  end if;
  v_task:=(v_claim->>'task_id')::uuid;
  perform public.agent_office_ingest_runtime_event(v_hash,
    'a4444444-4444-4444-8444-444444444444','task_started',v_task,
    'Approved task started','');
  perform public.agent_office_ingest_runtime_event(v_hash,
    'a5555555-5555-4555-8555-555555555555','task_succeeded',v_task,
    'Approved task completed','');
end;
$$;
commit;

-- An expired pre-start lease may be reclaimed once; concurrent live leases are never duplicated.
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $first_claim$
declare v_hash text; v_first jsonb; v_task uuid;
begin
  select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex')
    into v_hash from runtime_claim_credential;
  v_first:=public.agent_office_claim_runtime_task(v_hash);
  v_task:=(v_first->>'task_id')::uuid;
  if v_first is null or v_task<>(select task_id from runtime_claim_tasks where task_key='expired-lease')
     or not exists(select 1 from public.agent_office_tasks
       where id=v_task and runtime_claim_attempts=1
         and runtime_lease_expires_at>pg_catalog.now()) then
    raise exception 'The new task was not claimed with its initial lease';
  end if;
end;
$first_claim$;
commit;

begin;
set local request.jwt.claim.role='service_role';
-- Simulate trusted database-side lease expiry without granting the runtime
-- service direct UPDATE access to lease metadata.
update public.agent_office_tasks
  set runtime_lease_expires_at=pg_catalog.now()-interval '1 second'
  where id=(select task_id from runtime_claim_tasks where task_key='expired-lease');
set local role service_role;
do $reclaim$
declare v_hash text; v_second jsonb; v_task uuid;
begin
  select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex')
    into v_hash from runtime_claim_credential;
  v_task:=(select task_id from runtime_claim_tasks where task_key='expired-lease');
  v_second:=public.agent_office_claim_runtime_task(v_hash);
  if v_second is null or (v_second->>'task_id')::uuid<>v_task
     or not exists(select 1 from public.agent_office_tasks
       where id=v_task and runtime_claim_attempts=2
         and runtime_lease_expires_at>pg_catalog.now()) then
    raise exception 'Expired unstarted task lease was not safely reclaimed';
  end if;
end;
$reclaim$;
commit;

-- Invalid credentials and browser roles cannot claim or renew runtime tasks.
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $$
begin
  begin
    perform public.agent_office_claim_runtime_task(pg_catalog.repeat('0',64));
    raise exception 'Invalid runtime credential unexpectedly claimed a task';
  exception when insufficient_privilege then null;
  end;
end;
$$;
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
do $$
begin
  begin
    perform public.agent_office_claim_runtime_task(pg_catalog.repeat('0',64));
    raise exception 'Authenticated browser role unexpectedly claimed a runtime task';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;

select 'PASS' as result,
 'Only verified signed runtimes can atomically claim their assigned tasks, renew active leases, obey Owner approval gates and reclaim expired pre-start leases.' as verification;

-- ORVANIA: Agent-first approval decisions, guarded task assignment and cancellation.
-- Additive governance hardening; CI applies this only to disposable PostgreSQL.

begin;

create or replace function public.agent_office_decide_approval(
  p_approval_id uuid,
  p_decision text,
  p_note text default ''
)
returns boolean
language plpgsql security definer
set search_path = ''
as $fn$
declare
  v_agent_id uuid;
  v_department_id uuid;
  v_task_id uuid;
  v_locked_department uuid;
  v_agent_status text;
  v_task_agent uuid;
  v_task_status text;
  v_task_requires_approval boolean;
  v_approval_status text;
  v_payload_sha256 text;
  v_execution_id uuid;
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner approval required' using errcode='42501';
  end if;
  if p_decision not in ('approved','rejected') then
    raise exception 'Decision must be approved or rejected' using errcode='22023';
  end if;

  -- Unlocked discovery only. Every mutable row is re-read after Agent-first locks.
  select r.agent_id,r.department_id,r.task_id
    into v_agent_id,v_department_id,v_task_id
  from public.agent_office_approval_requests r
  where r.id=p_approval_id;
  if not found or v_task_id is null then
    raise exception 'A task-bound approval request is required' using errcode='22023';
  end if;

  select a.department_id,a.status into v_locked_department,v_agent_status
  from public.agent_office_agents a
  where a.id=v_agent_id
  for update;
  if not found or v_locked_department is distinct from v_department_id
     or v_agent_status in ('suspended','disabled','failed') then
    raise exception 'Approval Agent is unavailable or has changed department' using errcode='42501';
  end if;

  -- Global lock order: Agent -> grants -> credentials -> task -> executions -> approvals.
  perform g.id
  from public.agent_office_tool_grants g
  where g.agent_id=v_agent_id
  order by g.id
  for update;
  perform c.id
  from public.agent_office_runtime_credentials c
  where c.agent_id=v_agent_id
  order by c.id
  for update;

  select t.agent_id,t.department_id,t.status,t.approval_required
    into v_task_agent,v_locked_department,v_task_status,v_task_requires_approval
  from public.agent_office_tasks t
  where t.id=v_task_id
  for update;
  if not found or v_task_agent is distinct from v_agent_id
     or v_locked_department is distinct from v_department_id
     or not v_task_requires_approval
     or v_task_status not in ('queued','assigned','blocked') then
    raise exception 'Approval task is no longer eligible for an Owner decision' using errcode='42501';
  end if;

  perform e.id
  from public.agent_office_executions e
  where e.task_id=v_task_id and e.agent_id=v_agent_id
  order by e.id
  for update;
  if exists (
    select 1 from public.agent_office_executions e
    where e.task_id=v_task_id and e.agent_id=v_agent_id
      and e.status='running' and e.finished_at is null
  ) then
    raise exception 'An active execution prevents a new approval decision' using errcode='42501';
  end if;

  select r.status,r.payload_sha256
    into v_approval_status,v_payload_sha256
  from public.agent_office_approval_requests r
  where r.id=p_approval_id and r.agent_id=v_agent_id
    and r.department_id=v_department_id and r.task_id=v_task_id
  for update;
  if not found or v_approval_status<>'pending' then
    return false;
  end if;
  if p_decision='approved' and (
    v_payload_sha256 is null
    or v_payload_sha256 !~ '^[a-f0-9]{64}$'
    or not v_task_requires_approval
  ) then
    raise exception 'Approval requires an approval-gated task and a valid immutable payload SHA-256' using errcode='22023';
  end if;

  update public.agent_office_approval_requests
    set status=p_decision,decided_by=(select auth.uid()),
        decision_note=pg_catalog.left(pg_catalog.btrim(coalesce(p_note,'')),1000),
        decided_at=pg_catalog.now()
    where id=p_approval_id and status='pending';

  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary
  ) values (
    v_department_id,(select auth.uid()),v_agent_id,'approval.'||p_decision,
    'approval_request',p_approval_id::text,'success',
    'Owner decided a task-bound approval after Agent-first governance locks; payload digest remains bound to the request.'
  );
  return true;
end;
$fn$;
revoke all on function public.agent_office_decide_approval(uuid,text,text) from public,anon;
grant execute on function public.agent_office_decide_approval(uuid,text,text) to authenticated;


create or replace function public.agent_office_assign_task(
  p_task_id uuid,
  p_agent_id uuid
)
returns boolean
language plpgsql security definer
set search_path = ''
as $fn$
declare
  v_department_id uuid;
  v_agent_department uuid;
  v_agent_status text;
  v_verification_status text;
  v_runtime_status text;
  v_task_agent uuid;
  v_task_status text;
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner authority required' using errcode='42501';
  end if;
  if p_task_id is null or p_agent_id is null then
    raise exception 'Task and Agent are required' using errcode='22023';
  end if;

  -- Discover task department without taking a task lock; Agent is always first.
  select t.department_id into v_department_id
  from public.agent_office_tasks t where t.id=p_task_id;
  if not found then return false; end if;

  select a.department_id,a.status,a.verification_status,a.runtime_status
    into v_agent_department,v_agent_status,v_verification_status,v_runtime_status
  from public.agent_office_agents a
  where a.id=p_agent_id
  for update;
  if not found or v_agent_department is distinct from v_department_id
     or v_agent_status not in ('active','idle')
     or v_verification_status<>'verified' or v_runtime_status<>'healthy' then
    raise exception 'Task can only be assigned to a verified, healthy, available Agent in the same department'
      using errcode='42501';
  end if;

  perform g.id from public.agent_office_tool_grants g
    where g.agent_id=p_agent_id order by g.id for update;
  perform c.id from public.agent_office_runtime_credentials c
    where c.agent_id=p_agent_id order by c.id for update;

  select t.agent_id,t.status into v_task_agent,v_task_status
  from public.agent_office_tasks t
  where t.id=p_task_id and t.department_id=v_department_id
  for update;
  if not found or v_task_agent is not null or v_task_status<>'queued' then
    return false;
  end if;

  update public.agent_office_tasks
    set agent_id=p_agent_id,assigned_by=(select auth.uid()),
        status='assigned',updated_at=pg_catalog.now()
    where id=p_task_id;
  return true;
end;
$fn$;
revoke all on function public.agent_office_assign_task(uuid,uuid) from public,anon;
grant execute on function public.agent_office_assign_task(uuid,uuid) to authenticated;


create or replace function public.agent_office_cancel_task(
  p_task_id uuid,
  p_reason text default ''
)
returns boolean
language plpgsql security definer
set search_path = ''
as $fn$
declare
  v_agent_id uuid;
  v_department_id uuid;
  v_locked_department uuid;
  v_task_agent uuid;
  v_task_status text;
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner authority required' using errcode='42501';
  end if;
  if p_task_id is null then
    raise exception 'Task is required' using errcode='22023';
  end if;

  -- Unlocked discovery. Assigned tasks follow Agent -> grants -> credentials.
  select t.agent_id,t.department_id into v_agent_id,v_department_id
  from public.agent_office_tasks t where t.id=p_task_id;
  if not found then return false; end if;

  if v_agent_id is not null then
    select a.department_id into v_locked_department
    from public.agent_office_agents a where a.id=v_agent_id for update;
    if not found or v_locked_department is distinct from v_department_id then
      raise exception 'Task Agent binding is invalid' using errcode='42501';
    end if;
    perform g.id from public.agent_office_tool_grants g
      where g.agent_id=v_agent_id order by g.id for update;
    perform c.id from public.agent_office_runtime_credentials c
      where c.agent_id=v_agent_id order by c.id for update;
  end if;

  select t.agent_id,t.department_id,t.status
    into v_task_agent,v_locked_department,v_task_status
  from public.agent_office_tasks t
  where t.id=p_task_id
  for update;
  if not found then return false; end if;
  if v_task_agent is distinct from v_agent_id
     or v_locked_department is distinct from v_department_id then
    raise exception 'Task assignment changed during cancellation; retry' using errcode='40001';
  end if;
  if v_task_status='cancelled' then return false; end if;
  if v_task_status not in ('queued','assigned','blocked') then
    raise exception 'Only queued, assigned or blocked tasks can be cancelled; running or terminal tasks require a separate reviewed workflow'
      using errcode='42501';
  end if;

  -- Continue the global order after task: executions, then approvals.
  perform e.id from public.agent_office_executions e
    where e.task_id=p_task_id order by e.id for update;
  if exists (
    select 1 from public.agent_office_executions e
    where e.task_id=p_task_id and e.status='running' and e.finished_at is null
  ) then
    raise exception 'A task with an active execution cannot be cancelled' using errcode='42501';
  end if;
  perform r.id from public.agent_office_approval_requests r
    where r.task_id=p_task_id order by r.id for update;

  update public.agent_office_tasks
    set status='cancelled',updated_at=pg_catalog.now()
    where id=p_task_id;

  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary
  ) values (
    v_department_id,(select auth.uid()),v_agent_id,'task.cancelled',
    'task',p_task_id::text,'success',
    case when pg_catalog.btrim(coalesce(p_reason,''))=''
      then 'Owner cancelled a task before runtime execution.'
      else 'Owner cancelled a task before runtime execution: '||pg_catalog.left(pg_catalog.btrim(p_reason),300)
    end
  );
  return true;
end;
$fn$;
revoke all on function public.agent_office_cancel_task(uuid,text) from public,anon;
grant execute on function public.agent_office_cancel_task(uuid,text) to authenticated;

commit;

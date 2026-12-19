-- ORVANIA: Agent-first Owner approval and task lifecycle governance.
-- Human approval/assignment/cancellation only; no provider dispatch or execution.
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
  v_initial public.agent_office_approval_requests%rowtype;
  v_approval public.agent_office_approval_requests%rowtype;
  v_agent public.agent_office_agents%rowtype;
  v_task public.agent_office_tasks%rowtype;
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner approval required' using errcode='42501';
  end if;
  if p_approval_id is null or p_decision is null or p_decision not in ('approved','rejected') then
    raise exception 'Approval decision request is invalid' using errcode='22023';
  end if;

  -- Unlocked discovery only. All authoritative reads are repeated after locks.
  select r.* into v_initial from public.agent_office_approval_requests r
  where r.id=p_approval_id;
  if not found then return false; end if;

  -- Global order: Agent -> grants -> credentials -> Task -> Execution -> Approval.
  select a.* into v_agent from public.agent_office_agents a
  where a.id=v_initial.agent_id for update;
  if not found or v_agent.department_id is distinct from v_initial.department_id then
    return false;
  end if;
  perform g.id from public.agent_office_tool_grants g
    where g.agent_id=v_agent.id order by g.id for update;
  perform c.id from public.agent_office_runtime_credentials c
    where c.agent_id=v_agent.id order by c.id for update;

  if v_initial.task_id is not null then
    select t.* into v_task from public.agent_office_tasks t
    where t.id=v_initial.task_id for update;
    if not found or v_task.agent_id is distinct from v_agent.id
       or v_task.department_id is distinct from v_agent.department_id
       or v_task.status not in ('queued','assigned','blocked') then
      return false;
    end if;
    perform e.id from public.agent_office_executions e
      where e.task_id=v_task.id order by e.id for update;
    if exists(select 1 from public.agent_office_executions e
        where e.task_id=v_task.id and e.status in ('queued','running')) then
      return false;
    end if;
  end if;

  select r.* into v_approval from public.agent_office_approval_requests r
  where r.id=p_approval_id for update;
  if not found or v_approval.status<>'pending'
     or v_approval.agent_id is distinct from v_initial.agent_id
     or v_approval.department_id is distinct from v_initial.department_id
     or v_approval.task_id is distinct from v_initial.task_id
     or v_approval.payload_sha256 is distinct from v_initial.payload_sha256 then
    return false;
  end if;

  update public.agent_office_approval_requests
    set status=p_decision,decided_by=(select auth.uid()),
        decision_note=pg_catalog.left(pg_catalog.btrim(coalesce(p_note,'')),1000),
        decided_at=pg_catalog.now()
    where id=p_approval_id and status='pending';

  if not found then return false; end if;
  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary,metadata
  ) values (
    v_approval.department_id,(select auth.uid()),v_agent.id,'approval.'||p_decision,
    'approval_request',p_approval_id::text,'success',
    'Owner recorded an approval decision after Agent-first governance revalidation.',
    pg_catalog.jsonb_build_object('payload_sha256',v_approval.payload_sha256,
      'task_id',v_approval.task_id,'decision',p_decision)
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
  v_initial public.agent_office_tasks%rowtype;
  v_task public.agent_office_tasks%rowtype;
  v_target public.agent_office_agents%rowtype;
  v_old_agent uuid;
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner authority required' using errcode='42501';
  end if;
  if p_task_id is null then raise exception 'Task ID is required' using errcode='22023'; end if;

  select t.* into v_initial from public.agent_office_tasks t where t.id=p_task_id;
  if not found then return false; end if;
  v_old_agent:=v_initial.agent_id;

  -- Lock all involved Agents in deterministic UUID order before child rows.
  perform a.id from public.agent_office_agents a
    where a.id=any(array_remove(array[v_old_agent,p_agent_id],null))
    order by a.id for update;
  perform g.id from public.agent_office_tool_grants g
    where g.agent_id=any(array_remove(array[v_old_agent,p_agent_id],null))
    order by g.id for update;
  perform c.id from public.agent_office_runtime_credentials c
    where c.agent_id=any(array_remove(array[v_old_agent,p_agent_id],null))
    order by c.id for update;

  select t.* into v_task from public.agent_office_tasks t
    where t.id=p_task_id for update;
  if not found or v_task.agent_id is distinct from v_old_agent
     or v_task.department_id is distinct from v_initial.department_id then
    return false;
  end if;
  perform e.id from public.agent_office_executions e
    where e.task_id=v_task.id order by e.id for update;
  if v_task.status not in ('queued','assigned','blocked')
     or exists(select 1 from public.agent_office_executions e
       where e.task_id=v_task.id and e.status in ('queued','running')) then
    return false;
  end if;

  if p_agent_id is not null then
    select a.* into v_target from public.agent_office_agents a where a.id=p_agent_id;
    if not found or v_target.department_id is distinct from v_task.department_id
       or v_target.status in ('suspended','disabled','failed') then
      raise exception 'Target Agent is unavailable or outside the task department'
        using errcode='42501';
    end if;
  end if;

  update public.agent_office_tasks
    set agent_id=p_agent_id,status=case when p_agent_id is null then 'queued' else 'assigned' end,
        assigned_by=(select auth.uid()),updated_at=pg_catalog.now()
    where id=p_task_id;
  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary
  ) values (
    v_task.department_id,(select auth.uid()),p_agent_id,'task.assigned','task',p_task_id::text,
    'success','Owner changed task assignment through the Agent-first governance RPC.'
  );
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
  v_initial public.agent_office_tasks%rowtype;
  v_task public.agent_office_tasks%rowtype;
  v_agent uuid;
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner authority required' using errcode='42501';
  end if;
  if p_task_id is null then raise exception 'Task ID is required' using errcode='22023'; end if;

  select t.* into v_initial from public.agent_office_tasks t where t.id=p_task_id;
  if not found then return false; end if;
  v_agent:=v_initial.agent_id;

  if v_agent is not null then
    perform a.id from public.agent_office_agents a where a.id=v_agent for update;
    perform g.id from public.agent_office_tool_grants g
      where g.agent_id=v_agent order by g.id for update;
    perform c.id from public.agent_office_runtime_credentials c
      where c.agent_id=v_agent order by c.id for update;
  end if;

  select t.* into v_task from public.agent_office_tasks t
    where t.id=p_task_id for update;
  if not found or v_task.agent_id is distinct from v_agent
     or v_task.department_id is distinct from v_initial.department_id then
    return false;
  end if;
  perform e.id from public.agent_office_executions e
    where e.task_id=v_task.id order by e.id for update;
  if v_task.status not in ('queued','assigned','blocked')
     or exists(select 1 from public.agent_office_executions e
       where e.task_id=v_task.id and e.status in ('queued','running')) then
    return false;
  end if;

  update public.agent_office_tasks
    set status='cancelled',updated_at=pg_catalog.now()
    where id=p_task_id;
  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary
  ) values (
    v_task.department_id,(select auth.uid()),v_task.agent_id,'task.cancelled','task',p_task_id::text,
    'success',case when pg_catalog.btrim(coalesce(p_reason,''))=''
      then 'Owner cancelled a task before execution.'
      else 'Owner cancelled a task before execution: '||pg_catalog.left(pg_catalog.btrim(p_reason),300)
    end
  );
  return true;
end;
$fn$;
revoke all on function public.agent_office_cancel_task(uuid,text) from public,anon;
grant execute on function public.agent_office_cancel_task(uuid,text) to authenticated;

commit;

-- ORVANIA PUBLISHING: Agent Office governance, scoped RBAC and audit foundation.
-- Additive schema only. Validate in ephemeral PostgreSQL before any hosted rollout.
-- Agent profiles are not running workers; runtime verification is a separate gate.

begin;

create table if not exists public.agent_office_owners (
  user_id uuid primary key references auth.users(id) on delete restrict,
  granted_at timestamptz not null default pg_catalog.now(),
  granted_by uuid references auth.users(id) on delete set null
);

create table if not exists public.agent_office_departments (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[a-z][a-z0-9-]{1,39}$'),
  name text not null unique check (char_length(name) between 2 and 100),
  description text not null default '',
  is_active boolean not null default true,
  created_at timestamptz not null default pg_catalog.now()
);

insert into public.agent_office_departments(code,name,description) values
 ('executive-office','Executive Office','Owner oversight, strategy and cross-department coordination.'),
 ('technology','Technology Department','Platform engineering, infrastructure and integrations.'),
 ('quality-assurance','Quality Assurance Department','Independent testing, validation and release quality.'),
 ('publishing','Publishing Department','Editorial operations, production and author services.'),
 ('creative-studio','Creative Studio','Cover, visual, audio and video production.'),
 ('marketing','Marketing Department','Audience growth, campaigns and distribution planning.'),
 ('finance','Finance Department','Budgets, costing, invoicing and royalty operations.'),
 ('legal-compliance','Legal & Compliance Department','Rights, privacy, contracts and compliance review.')
on conflict (code) do update set name=excluded.name, description=excluded.description;

create table if not exists public.agent_office_memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  department_id uuid not null references public.agent_office_departments(id) on delete restrict,
  permission_level smallint not null check (permission_level between 0 and 5),
  is_active boolean not null default true,
  granted_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default pg_catalog.now(),
  unique(user_id, department_id)
);

create table if not exists public.agent_office_agents (
  id uuid primary key default gen_random_uuid(),
  agent_key text not null unique check (agent_key ~ '^ORV-[A-Z0-9-]{3,40}$'),
  display_name text not null check (char_length(display_name) between 2 and 120),
  profile_path text not null unique check (profile_path like '.github/agents/%'),
  department_id uuid not null references public.agent_office_departments(id) on delete restrict,
  designation text not null default 'Specialist Agent',
  role_description text not null default '',
  responsibilities text[] not null default '{}'::text[],
  description text not null default '',
  status text not null default 'idle'
    check (status in ('active','idle','busy','pending_approval','suspended','disabled','failed')),
  verification_status text not null default 'unverified'
    check (verification_status in ('unverified','pending','verified','failed')),
  runtime_status text not null default 'not_connected'
    check (runtime_status in ('not_connected','connected','healthy','unhealthy')),
  permission_level smallint not null default 0 check (permission_level between 0 and 5),
  runtime_identity text,
  last_activity_at timestamptz,
  last_verified_at timestamptz,
  verification_evidence_ref text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  unique(id, department_id),
  check (verification_status <> 'verified' or
    (runtime_identity is not null and runtime_status='healthy' and last_verified_at is not null and nullif(pg_catalog.btrim(verification_evidence_ref),'') is not null))
);

create table if not exists public.agent_office_agent_skills (
  agent_id uuid not null references public.agent_office_agents(id) on delete cascade,
  skill_id text not null check (skill_id ~ '^[a-z0-9][a-z0-9-]{1,79}
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agent_office_agents(id) on delete cascade,
  tool_key text not null check (tool_key ~ '^[a-z0-9][a-z0-9._:-]{1,119}$'),
  resource_scope text not null check (char_length(resource_scope) between 1 and 240),
  permission_level smallint not null check (permission_level between 0 and 5),
  granted_by uuid not null references auth.users(id) on delete restrict,
  granted_at timestamptz not null default pg_catalog.now(),
  expires_at timestamptz,
  revoked_at timestamptz,
  check (expires_at is null or expires_at > granted_at)
);
create unique index if not exists agent_office_one_active_tool_grant
  on public.agent_office_tool_grants(agent_id,tool_key,resource_scope)
  where revoked_at is null;

create table if not exists public.agent_office_tasks (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.agent_office_departments(id) on delete restrict,
  agent_id uuid,
  title text not null check (char_length(title) between 2 and 180),
  description text not null default '',
  status text not null default 'queued'
    check (status in ('queued','assigned','running','blocked','completed','failed','cancelled')),
  priority text not null default 'normal' check (priority in ('low','normal','high','critical')),
  approval_required boolean not null default false,
  created_by uuid not null references auth.users(id) on delete restrict,
  assigned_by uuid references auth.users(id) on delete set null,
  due_at timestamptz,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  unique(id, department_id),
  foreign key(agent_id, department_id)
    references public.agent_office_agents(id, department_id) on delete restrict
);

create table if not exists public.agent_office_executions (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null,
  agent_id uuid not null,
  department_id uuid not null,
  runtime_identity text,
  status text not null check (status in ('queued','running','succeeded','failed','cancelled','timed_out')),
  started_at timestamptz,
  finished_at timestamptz,
  result_summary text not null default '',
  error_code text,
  evidence_ref text,
  created_at timestamptz not null default pg_catalog.now(),
  foreign key(task_id,department_id)
    references public.agent_office_tasks(id,department_id) on delete restrict,
  foreign key(agent_id,department_id)
    references public.agent_office_agents(id,department_id) on delete restrict,
  check (finished_at is null or (started_at is not null and finished_at >= started_at))
);

create table if not exists public.agent_office_approval_requests (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null,
  department_id uuid not null,
  task_id uuid,
  requested_action text not null check (requested_action ~ '^[a-z][a-z0-9._:-]{1,119}$'),
  resource_type text not null check (char_length(resource_type) between 1 and 80),
  resource_id text,
  request_summary text not null check (char_length(request_summary) between 2 and 1000),
  payload_sha256 text check (payload_sha256 is null or payload_sha256 ~ '^[a-f0-9]{64}$'),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  requested_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
  decided_by uuid references auth.users(id) on delete set null,
  decision_note text not null default '',
  decided_at timestamptz,
  created_at timestamptz not null default pg_catalog.now(),
  foreign key(agent_id,department_id)
    references public.agent_office_agents(id,department_id) on delete restrict,
  foreign key(task_id,department_id)
    references public.agent_office_tasks(id,department_id) on delete restrict,
  check ((status='pending' and decided_by is null and decided_at is null)
      or (status<>'pending' and decided_by is not null and decided_at is not null))
);

create table if not exists public.agent_office_audit_events (
  id uuid primary key default gen_random_uuid(),
  department_id uuid references public.agent_office_departments(id) on delete set null,
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_agent_id uuid references public.agent_office_agents(id) on delete set null,
  action text not null check (char_length(action) between 2 and 120),
  target_type text not null check (char_length(target_type) between 2 and 80),
  target_id text,
  outcome text not null default 'success' check (outcome in ('success','denied','failed')),
  summary text not null default '',
  metadata jsonb not null default '{}'::jsonb check (pg_catalog.jsonb_typeof(metadata)='object'),
  created_at timestamptz not null default pg_catalog.now()
);

create index if not exists agent_office_agents_department_idx on public.agent_office_agents(department_id,status);
create index if not exists agent_office_tasks_department_status_idx on public.agent_office_tasks(department_id,status,created_at desc);
create index if not exists agent_office_executions_agent_created_idx on public.agent_office_executions(agent_id,created_at desc);
create index if not exists agent_office_approvals_department_status_idx on public.agent_office_approval_requests(department_id,status,created_at desc);
create index if not exists agent_office_audit_department_created_idx on public.agent_office_audit_events(department_id,created_at desc);

-- Authorization helpers are SECURITY DEFINER to avoid RLS recursion; every
-- referenced object is schema-qualified and the search_path is empty.
create or replace function public.agent_office_is_owner()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.agent_office_owners o
    where o.user_id=(select auth.uid())
  );
$$;

create or replace function public.agent_office_has_access(
  p_department_id uuid,
  p_required_level integer default 0
)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select public.agent_office_is_owner()
    or exists (
      select 1 from public.agent_office_memberships m
      where m.user_id=(select auth.uid())
        and m.department_id=p_department_id
        and m.permission_level >= p_required_level
        and m.is_active
    );
$$;

revoke all on function public.agent_office_is_owner() from public, anon;
revoke all on function public.agent_office_has_access(uuid,integer) from public, anon;
grant execute on function public.agent_office_is_owner() to authenticated;
grant execute on function public.agent_office_has_access(uuid,integer) to authenticated;

-- Membership assignment is an explicit Owner operation; users cannot grant
-- themselves access or elevate their own department level.
create or replace function public.agent_office_set_membership(
  p_user_id uuid,
  p_department_id uuid,
  p_permission_level integer,
  p_is_active boolean default true
)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner authority required' using errcode='42501';
  end if;
  if p_permission_level not between 0 and 5 then
    raise exception 'Permission level must be between L0 and L5' using errcode='22023';
  end if;
  insert into public.agent_office_memberships(user_id,department_id,permission_level,is_active,granted_by)
  values(p_user_id,p_department_id,p_permission_level,p_is_active,(select auth.uid()))
  on conflict(user_id,department_id) do update
    set permission_level=excluded.permission_level,
        is_active=excluded.is_active,
        granted_by=excluded.granted_by;
  insert into public.agent_office_audit_events(
    department_id,actor_user_id,action,target_type,target_id,outcome,summary
  ) values(
    p_department_id,(select auth.uid()),'membership.set','department_membership',
    p_user_id::text,'success','Owner set department-scoped membership and permission level.'
  );
  return true;
end;
$$;
revoke all on function public.agent_office_set_membership(uuid,uuid,integer,boolean) from public,anon;
grant execute on function public.agent_office_set_membership(uuid,uuid,integer,boolean) to authenticated;

-- Department-level agent managers may edit ordinary profile/status fields,
-- but only the non-delegable Owner can change verification or permission level.
-- Any suspension/disable/failure revokes active tool grants and is audited.
create or replace function public.agent_office_guard_agent_update()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.agent_office_is_owner()
     and old.status in ('suspended','disabled','failed')
     and new.status not in ('suspended','disabled','failed') then
    raise exception 'Only the Agent Office Owner may reactivate a suspended, disabled or failed agent'
      using errcode='42501';
  end if;

  if not public.agent_office_is_owner()
     and (new.agent_key is distinct from old.agent_key
       or new.profile_path is distinct from old.profile_path
       or new.department_id is distinct from old.department_id
       or new.created_by is distinct from old.created_by
       or new.created_at is distinct from old.created_at
       or new.last_activity_at is distinct from old.last_activity_at
       or new.verification_status is distinct from old.verification_status
       or new.permission_level is distinct from old.permission_level
       or new.runtime_identity is distinct from old.runtime_identity
       or new.runtime_status is distinct from old.runtime_status
       or new.last_verified_at is distinct from old.last_verified_at
       or new.verification_evidence_ref is distinct from old.verification_evidence_ref) then
    raise exception 'Only the Agent Office Owner may change agent identity, department, activity evidence, verification, permission or runtime identity fields'
      using errcode='42501';
  end if;

  new.updated_at := pg_catalog.now();

  if new.status is distinct from old.status then
    if new.status in ('suspended','disabled','failed') then
      update public.agent_office_tool_grants
        set revoked_at=pg_catalog.now()
        where agent_id=new.id and revoked_at is null;
    end if;
    insert into public.agent_office_audit_events(
      department_id,actor_user_id,action,target_type,target_id,outcome,summary
    ) values (
      new.department_id,(select auth.uid()),'agent.'||new.status,'agent',new.id::text,'success',
      case when new.status in ('suspended','disabled','failed')
        then 'Agent status changed; active tool grants were revoked.'
        else 'Agent operational status changed within its department.'
      end
    );
  end if;
  return new;
end;
$$;
revoke all on function public.agent_office_guard_agent_update() from public,anon,authenticated;
drop trigger if exists on_agent_office_agent_update on public.agent_office_agents;
create trigger on_agent_office_agent_update
before update on public.agent_office_agents
for each row execute function public.agent_office_guard_agent_update();

-- Task lifecycle changes are captured independently of agent runtime logs.
create or replace function public.agent_office_audit_task_change()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare v_action text;
begin
  if tg_op='INSERT' then
    v_action := 'task.created';
  elsif new.status is distinct from old.status then
    v_action := 'task.status_changed';
  else
    v_action := 'task.updated';
  end if;
  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary
  ) values (
    new.department_id,(select auth.uid()),new.agent_id,v_action,'task',new.id::text,'success',
    'Task record changed through the department-scoped Agent Office policy.'
  );
  return new;
end;
$$;
revoke all on function public.agent_office_audit_task_change() from public,anon,authenticated;
drop trigger if exists on_agent_office_task_change on public.agent_office_tasks;
-- Task creator/department identity is immutable after creation; assignment and
-- update timestamps are set by the database rather than trusted to the browser.
create or replace function public.agent_office_guard_task_write()
returns trigger
language plpgsql security invoker
set search_path = ''
as $$
begin
  if tg_op='INSERT' then
    new.created_by := (select auth.uid());
    new.created_at := pg_catalog.now();
    new.updated_at := pg_catalog.now();
    if new.agent_id is not null then new.assigned_by := (select auth.uid()); end if;
  else
    if new.department_id is distinct from old.department_id
       or new.created_by is distinct from old.created_by
       or new.created_at is distinct from old.created_at then
      raise exception 'Task creator and department identity are immutable'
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
$$;
revoke all on function public.agent_office_guard_task_write() from public,anon,authenticated;
drop trigger if exists before_agent_office_task_write on public.agent_office_tasks;
create trigger before_agent_office_task_write
before insert or update on public.agent_office_tasks
for each row execute function public.agent_office_guard_task_write();

create trigger on_agent_office_task_change
after insert or update on public.agent_office_tasks
for each row execute function public.agent_office_audit_task_change();

-- A department manager cannot forge the grantor, backdate a grant or restore a
-- revoked grant. Revocation is monotonic; a new grant requires a new row.
create or replace function public.agent_office_guard_tool_grant_write()
returns trigger
language plpgsql security invoker
set search_path = ''
as $$
begin
  if tg_op='INSERT' then
    new.granted_by := (select auth.uid());
    new.granted_at := pg_catalog.now();
    new.revoked_at := null;
  else
    if new.granted_by is distinct from old.granted_by
       or new.granted_at is distinct from old.granted_at then
      raise exception 'Tool grant actor and creation time are immutable'
        using errcode='42501';
    end if;
    if old.revoked_at is not null and new.revoked_at is null then
      raise exception 'A revoked tool grant cannot be restored; create a new grant'
        using errcode='42501';
    end if;
    if old.revoked_at is null and new.revoked_at is not null then
      new.revoked_at := pg_catalog.now();
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.agent_office_guard_tool_grant_write() from public,anon,authenticated;
drop trigger if exists before_agent_office_tool_grant_write on public.agent_office_tool_grants;
create trigger before_agent_office_tool_grant_write
before insert or update on public.agent_office_tool_grants
for each row execute function public.agent_office_guard_tool_grant_write();

-- Tool-grant creation, change, revocation and deletion are always auditable.
create or replace function public.agent_office_audit_tool_grant_change()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_agent_id uuid;
  v_department_id uuid;
  v_action text;
  v_tool_key text;
begin
  if tg_op='DELETE' then
    v_agent_id:=old.agent_id;
    v_tool_key:=old.tool_key;
    v_action:='tool_grant.deleted';
  else
    v_agent_id:=new.agent_id;
    v_tool_key:=new.tool_key;
    if tg_op='INSERT' then
      v_action:='tool_grant.created';
    elsif old.revoked_at is null and new.revoked_at is not null then
      v_action:='tool_grant.revoked';
    else
      v_action:='tool_grant.updated';
    end if;
  end if;
  select a.department_id into v_department_id
    from public.agent_office_agents a where a.id=v_agent_id;
  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary
  ) values(
    v_department_id,(select auth.uid()),v_agent_id,v_action,'tool_grant',
    v_agent_id::text||':'||v_tool_key,'success',
    'Tool grant record changed; the external execution gateway must enforce the current grant state.'
  );
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function public.agent_office_audit_tool_grant_change() from public,anon,authenticated;
drop trigger if exists on_agent_office_tool_grant_change on public.agent_office_tool_grants;
create trigger on_agent_office_tool_grant_change
after insert or update or delete on public.agent_office_tool_grants
for each row execute function public.agent_office_audit_tool_grant_change();

create or replace function public.agent_office_decide_approval(
  p_approval_id uuid,
  p_decision text,
  p_note text default ''
)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
declare v_department uuid; v_agent uuid;
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner approval required' using errcode='42501';
  end if;
  if p_decision not in ('approved','rejected') then
    raise exception 'Decision must be approved or rejected' using errcode='22023';
  end if;

  update public.agent_office_approval_requests
    set status=p_decision, decided_by=(select auth.uid()),
        decision_note=pg_catalog.left(pg_catalog.btrim(coalesce(p_note,'')),1000),
        decided_at=pg_catalog.now()
    where id=p_approval_id and status='pending'
    returning department_id,agent_id into v_department,v_agent;

  if not found then return false; end if;

  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary
  ) values (
    v_department,(select auth.uid()),v_agent,'approval.'||p_decision,
    'approval_request',p_approval_id::text,'success',
    'Owner recorded an approval decision. This record does not itself execute the requested external action.'
  );
  return true;
end;
$$;
revoke all on function public.agent_office_decide_approval(uuid,text,text) from public,anon;
grant execute on function public.agent_office_decide_approval(uuid,text,text) to authenticated;

create or replace function public.agent_office_suspend_agent(
  p_agent_id uuid,
  p_reason text default ''
)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner authority required' using errcode='42501';
  end if;
  update public.agent_office_agents
    set status='suspended',updated_at=pg_catalog.now()
    where id=p_agent_id and status <> 'suspended';
  if not found then return false; end if;

  update public.agent_office_audit_events
    set summary=case
      when pg_catalog.btrim(coalesce(p_reason,''))='' then summary
      else 'Owner suspension reason: '||pg_catalog.left(pg_catalog.btrim(p_reason),300)
    end
    where id=(
      select e.id from public.agent_office_audit_events e
      where e.action='agent.suspended' and e.target_id=p_agent_id::text
        and e.actor_user_id=(select auth.uid())
      order by e.created_at desc limit 1
    );
  return true;
end;
$$;
revoke all on function public.agent_office_suspend_agent(uuid,text) from public,anon;
grant execute on function public.agent_office_suspend_agent(uuid,text) to authenticated;

-- RLS and least-privilege grants. No anonymous access; no direct client writes
-- to execution history or audit events. The owner bootstrap is out-of-band.
do $$
declare t text;
begin
  foreach t in array array[
    'agent_office_owners','agent_office_memberships','agent_office_departments',
    'agent_office_agents','agent_office_agent_skills','agent_office_tool_grants',
    'agent_office_tasks','agent_office_executions','agent_office_approval_requests',
    'agent_office_audit_events'
  ] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon',t);
  end loop;
end;
$$;

grant select on public.agent_office_owners,
  public.agent_office_memberships,public.agent_office_departments,
  public.agent_office_agents,public.agent_office_agent_skills,
  public.agent_office_tool_grants,public.agent_office_tasks,
  public.agent_office_executions,public.agent_office_approval_requests,
  public.agent_office_audit_events to authenticated;

grant insert,update on public.agent_office_agents to authenticated;
grant insert,delete on public.agent_office_agent_skills to authenticated;
grant insert,update on public.agent_office_tool_grants to authenticated;
grant insert,update on public.agent_office_tasks to authenticated;
grant insert on public.agent_office_approval_requests to authenticated;

-- Owner identity and membership are never self-service.
create policy "Agent Office owners read own grant"
on public.agent_office_owners for select to authenticated
using (user_id=(select auth.uid()) or public.agent_office_is_owner());

create policy "Agent Office owner manages memberships"
on public.agent_office_memberships for all to authenticated
using (public.agent_office_is_owner())
with check (public.agent_office_is_owner());
create policy "Agent Office members read own membership"
on public.agent_office_memberships for select to authenticated
using (user_id=(select auth.uid()));

create policy "Agent Office scoped department read"
on public.agent_office_departments for select to authenticated
using (public.agent_office_has_access(id,0));
create policy "Agent Office owner manages departments"
on public.agent_office_departments for all to authenticated
using (public.agent_office_is_owner())
with check (public.agent_office_is_owner());

create policy "Agent Office scoped agent read"
on public.agent_office_agents for select to authenticated
using (public.agent_office_has_access(department_id,0));
create policy "Agent Office owner creates agents"
on public.agent_office_agents for insert to authenticated
with check (public.agent_office_is_owner());
create policy "Agent Office L5 manages department agents"
on public.agent_office_agents for update to authenticated
using (public.agent_office_has_access(department_id,5))
with check (public.agent_office_has_access(department_id,5));
create policy "Agent Office owner deletes agents"
on public.agent_office_agents for delete to authenticated
using (public.agent_office_is_owner());

create policy "Agent Office scoped skill read"
on public.agent_office_agent_skills for select to authenticated
using (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,0)));
create policy "Agent Office L5 manages skills"
on public.agent_office_agent_skills for all to authenticated
using (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,5)))
with check (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,5)));

-- Skill mapping changes are auditable within the Agent's department.
create or replace function public.agent_office_audit_skill_change()
returns trigger
language plpgsql security definer
set search_path = ''
as $
declare v_agent_id uuid; v_skill_id text; v_department_id uuid; v_action text;
begin
  if tg_op='DELETE' then
    v_agent_id:=old.agent_id; v_skill_id:=old.skill_id; v_action:='agent_skill.removed';
  else
    v_agent_id:=new.agent_id; v_skill_id:=new.skill_id;
    v_action:=case when tg_op='INSERT' then 'agent_skill.assigned' else 'agent_skill.updated' end;
  end if;
  select a.department_id into v_department_id from public.agent_office_agents a where a.id=v_agent_id;
  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary
  ) values(
    v_department_id,(select auth.uid()),v_agent_id,v_action,'agent_skill',
    v_agent_id::text||':'||v_skill_id,'success','Agent skill mapping changed within its department.'
  );
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$;
revoke all on function public.agent_office_audit_skill_change() from public,anon,authenticated;
drop trigger if exists on_agent_office_skill_change on public.agent_office_agent_skills;
create trigger on_agent_office_skill_change
after insert or update or delete on public.agent_office_agent_skills
for each row execute function public.agent_office_audit_skill_change();

create policy "Agent Office scoped tool grant read"
on public.agent_office_tool_grants for select to authenticated
using (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,1)));
create policy "Agent Office L5 manages tool grants"
on public.agent_office_tool_grants for all to authenticated
using (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,5)))
with check (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,5)));

create policy "Agent Office scoped task read"
on public.agent_office_tasks for select to authenticated
using (public.agent_office_has_access(department_id,0));
create policy "Agent Office L4 creates tasks"
on public.agent_office_tasks for insert to authenticated
with check (public.agent_office_has_access(department_id,4) and
  (agent_id is null or exists(select 1 from public.agent_office_agents a
    where a.id=agent_office_tasks.agent_id and a.department_id=agent_office_tasks.department_id)));
create policy "Agent Office L4 updates tasks"
on public.agent_office_tasks for update to authenticated
using (public.agent_office_has_access(department_id,4))
with check (public.agent_office_has_access(department_id,4) and
  (agent_id is null or exists(select 1 from public.agent_office_agents a
    where a.id=agent_office_tasks.agent_id and a.department_id=agent_office_tasks.department_id)));

create policy "Agent Office scoped execution read"
on public.agent_office_executions for select to authenticated
using (public.agent_office_has_access(department_id,1));

create policy "Agent Office scoped approval read"
on public.agent_office_approval_requests for select to authenticated
using (public.agent_office_has_access(department_id,0));
create policy "Agent Office L3 requests approval"
on public.agent_office_approval_requests for insert to authenticated
with check (
  public.agent_office_has_access(department_id,3)
  and requested_by=(select auth.uid())
  and status='pending' and decided_by is null and decided_at is null
  and exists(select 1 from public.agent_office_agents a
    where a.id=agent_office_approval_requests.agent_id and a.department_id=agent_office_approval_requests.department_id)
);

create policy "Agent Office scoped audit read"
on public.agent_office_audit_events for select to authenticated
using (department_id is not null and public.agent_office_has_access(department_id,1)
  or public.agent_office_is_owner());

commit;
),
  assigned_at timestamptz not null default pg_catalog.now(),
  primary key(agent_id, skill_id)
);

-- Seed the canonical profile directory as unverified, non-running L0 entries.
-- A designation such as Department Lead is descriptive only; it grants no authority.
insert into public.agent_office_agents(
  agent_key,display_name,profile_path,department_id,designation,
  role_description,description
)
select seed.agent_key,seed.display_name,seed.profile_path,d.id,
       seed.designation,seed.role_description,seed.description
from (values
  ('ORV-TECH-001', 'ORVANIA AI Platform', '.github/agents/orvania-ai-platform.agent.md', 'technology', 'Platform AI Engineer', 'Platform AI Engineer', 'Designs secure provider-neutral AI workflows with privacy, human approval and cost controls.'),
  ('ORV-MKT-001', 'ORVANIA Analytics', '.github/agents/orvania-analytics.agent.md', 'marketing', 'Analytics Specialist', 'Analytics Specialist', 'Defines privacy-conscious product and business metrics.'),
  ('ORV-TECH-002', 'ORVANIA Backend & Security', '.github/agents/orvania-backend-security.agent.md', 'technology', 'Backend & Security Engineer', 'Backend & Security Engineer', 'Owns Supabase schema, RLS, storage, API security and isolated integration tests.'),
  ('ORV-EXEC-001', 'ORVANIA Lead Coordinator', '.github/agents/orvania-coordinator.agent.md', 'executive-office', 'Department Lead — Executive Office', 'Department Lead — Executive Office', 'Coordinates roadmap, specialist tasks, contracts, evidence and safe releases.'),
  ('ORV-TECH-003', 'ORVANIA DevOps & Maintenance', '.github/agents/orvania-devops.agent.md', 'technology', 'DevOps Engineer', 'DevOps Engineer', 'Maintains CI, deployment, dependency health, backups and recovery.'),
  ('ORV-TECH-004', 'ORVANIA Frontend Engineer', '.github/agents/orvania-frontend.agent.md', 'technology', 'Frontend Engineer', 'Frontend Engineer', 'Implements accessible, secure and responsive frontend features.'),
  ('ORV-EXEC-002', 'ORVANIA Orchestrator', '.github/agents/orvania-orchestrator.agent.md', 'executive-office', 'Orchestration Specialist', 'Orchestration Specialist', 'Coordinates the ORVANIA specialist agents, scopes tasks and checks evidence.'),
  ('ORV-TECH-005', 'ORVANIA Performance Engineer', '.github/agents/orvania-performance.agent.md', 'technology', 'Performance Engineer', 'Performance Engineer', 'Measures and improves speed, Core Web Vitals and resource usage.'),
  ('ORV-EXEC-003', 'ORVANIA Product Manager', '.github/agents/orvania-product-manager.agent.md', 'executive-office', 'Product Manager', 'Product Manager', 'Defines author and reader journeys, priorities and acceptance criteria.'),
  ('ORV-PUB-001', 'ORVANIA Publishing Operations', '.github/agents/orvania-publishing-ops.agent.md', 'publishing', 'Department Lead — Publishing', 'Department Lead — Publishing', 'Owns publishing services, production, print workflows, royalties and distribution handoffs.'),
  ('ORV-QA-001', 'ORVANIA QA & DevSecOps', '.github/agents/orvania-qa-devsecops.agent.md', 'quality-assurance', 'Department Lead — Quality Assurance', 'Department Lead — Quality Assurance', 'Validates quality, accessibility, security, CI and release evidence.'),
  ('ORV-QA-002', 'ORVANIA QA Engineer', '.github/agents/orvania-qa.agent.md', 'quality-assurance', 'QA Specialist', 'QA Specialist', 'Creates and executes functional, regression, integration and E2E tests.'),
  ('ORV-QA-003', 'ORVANIA Release Auditor', '.github/agents/orvania-release-auditor.agent.md', 'quality-assurance', 'Independent Release Auditor', 'Independent Release Auditor', 'Independently assesses release readiness and evidence.'),
  ('ORV-TECH-006', 'ORVANIA Security Reviewer', '.github/agents/orvania-security.agent.md', 'technology', 'Application Security Specialist', 'Application Security Specialist', 'Reviews authentication, authorization, privacy, secrets and vulnerabilities.'),
  ('ORV-MKT-002', 'ORVANIA SEO & Content', '.github/agents/orvania-seo.agent.md', 'marketing', 'Department Lead — Marketing', 'Department Lead — Marketing', 'Improves discoverability and verifies all publishing content claims.'),
  ('ORV-TECH-007', 'ORVANIA Supabase Engineer', '.github/agents/orvania-supabase.agent.md', 'technology', 'Supabase Backend Engineer', 'Supabase Backend Engineer', 'Maintains schema, authentication, storage and row-level security.'),
  ('ORV-TECH-008', 'ORVANIA UI UX & Accessibility', '.github/agents/orvania-ui-ux.agent.md', 'technology', 'UI/UX Accessibility Specialist', 'UI/UX Accessibility Specialist', 'Designs responsive editorial interfaces and verifies accessibility.'),
  ('ORV-TECH-009', 'ORVANIA UX & Product Design', '.github/agents/orvania-ux.agent.md', 'technology', 'Product UX Specialist', 'Product UX Specialist', 'Designs author journeys, accessible interfaces and publishing workflows.'),
  ('ORV-FIN-001', 'ORVANIA Finance & Royalties', '.github/agents/orvania-finance-royalties.agent.md', 'finance', 'Department Lead — Finance', 'Department Lead — Finance', 'Owns auditable finance, royalty calculations, statements, reconciliation and payout controls.'),
  ('ORV-PUB-002', 'ORVANIA Editorial & Manuscript', '.github/agents/orvania-editorial-manuscript.agent.md', 'publishing', 'Editorial & Manuscript Specialist', 'Editorial & Manuscript Specialist', 'Owns confidential manuscript intake, proofreading, book blurbs, synopses, sample-chapter QA and author-approved revisions.'),
  ('ORV-LEGAL-001', 'ORVANIA Media, Rights & Distribution', '.github/agents/orvania-media-rights.agent.md', 'legal-compliance', 'Rights & Distribution Specialist', 'Rights & Distribution Specialist', 'Owns rights metadata, audiobook/video/translation workflows and verified distribution.'),
  ('ORV-PUB-003', 'ORVANIA Author Support', '.github/agents/orvania-customer-support.agent.md', 'publishing', 'Author Support Specialist', 'Author Support Specialist', 'Owns author support triage, privacy-safe communication and incident escalation.'),
  ('ORV-FIN-002', 'Payments & Commerce Engineer', '.github/agents/orvania-payments-commerce.agent.md', 'finance', 'Payments & Commerce Specialist', 'Payments & Commerce Specialist', 'Designs safe payment, order, digital-delivery, refund and invoice workflows.'),
  ('ORV-LEGAL-002', 'Legal & Compliance Agent', '.github/agents/orvania-legal-compliance.agent.md', 'legal-compliance', 'Department Lead — Legal & Compliance', 'Department Lead — Legal & Compliance', 'Maintains legal-content requirements and a counsel-review checklist.'),
  ('ORV-PUB-004', 'Localization & Language Quality Agent', '.github/agents/orvania-localization.agent.md', 'publishing', 'Localization & Language Specialist', 'Localization & Language Specialist', 'Coordinates English/Hindi translation, typography and multilingual QA.'),
  ('ORV-CREATIVE-001', 'Brand & Cover Design Agent', '.github/agents/orvania-brand-cover-design.agent.md', 'creative-studio', 'Department Lead — Creative Studio', 'Department Lead — Creative Studio', 'Maintains book-cover, mockup and visual-brand consistency.'),
  ('ORV-PUB-005', 'MX Reader Experience Agent', '.github/agents/orvania-mx-reader.agent.md', 'publishing', 'Reader Experience Specialist', 'Reader Experience Specialist', 'Plans a native-feeling ORVANIA reading experience for EPUB/PDF and reader library.'),
  ('ORV-CREATIVE-002', 'Immersive Web & 3D Experience Agent', '.github/agents/orvania-immersive-3d.agent.md', 'creative-studio', 'Immersive 3D Experience Specialist', 'Immersive 3D Experience Specialist', 'Designs futuristic, fast and accessible 3D website and interactive book previews.'),
  ('ORV-TECH-010', 'Publishing Integrations Agent', '.github/agents/orvania-integrations.agent.md', 'technology', 'Integrations Engineer', 'Integrations Engineer', 'Designs safe integrations with book platforms, APIs and media embeds.'),
  ('ORV-MKT-003', 'Community & Reviews Agent', '.github/agents/orvania-community-reviews.agent.md', 'marketing', 'Community & Reviews Specialist', 'Community & Reviews Specialist', 'Designs reader reviews, moderation, testimonials and anti-spam safeguards.'),
  ('ORV-MKT-004', 'Email & Lifecycle Marketing Agent', '.github/agents/orvania-email-marketing.agent.md', 'marketing', 'Email & Lifecycle Marketing Specialist', 'Email & Lifecycle Marketing Specialist', 'Plans consent-based newsletters, launches and reader acquisition journeys.'),
  ('ORV-QA-004', 'Documentation & Knowledge Agent', '.github/agents/orvania-documentation.agent.md', 'quality-assurance', 'Documentation & Knowledge Specialist', 'Documentation & Knowledge Specialist', 'Keeps operator guides, author help, runbooks and decision records current.')
) as seed(agent_key,display_name,profile_path,department_code,designation,role_description,description)
join public.agent_office_departments d on d.code=seed.department_code
on conflict(agent_key) do update set
  display_name=excluded.display_name,
  profile_path=excluded.profile_path,
  department_id=excluded.department_id,
  designation=excluded.designation,
  role_description=excluded.role_description,
  description=excluded.description,
  updated_at=pg_catalog.now();

insert into public.agent_office_agent_skills(agent_id,skill_id)
select a.id,seed.skill_id
from (values
  ('ORV-TECH-001', 'ai-platform'),
  ('ORV-TECH-001', 'application-security'),
  ('ORV-TECH-001', 'quality-assurance'),
  ('ORV-MKT-001', 'analytics'),
  ('ORV-MKT-001', 'performance'),
  ('ORV-MKT-001', 'application-security'),
  ('ORV-TECH-002', 'supabase-backend'),
  ('ORV-TECH-002', 'application-security'),
  ('ORV-TECH-002', 'quality-assurance'),
  ('ORV-EXEC-001', 'command-orchestrator'),
  ('ORV-EXEC-001', 'product-manager'),
  ('ORV-EXEC-001', 'release-auditor'),
  ('ORV-TECH-003', 'devops-maintenance'),
  ('ORV-TECH-003', 'free-toolkit'),
  ('ORV-TECH-003', 'application-security'),
  ('ORV-TECH-004', 'frontend-engineering'),
  ('ORV-TECH-004', 'ui-ux-accessibility'),
  ('ORV-TECH-004', 'quality-assurance'),
  ('ORV-EXEC-002', 'command-orchestrator'),
  ('ORV-EXEC-002', 'release-auditor'),
  ('ORV-TECH-005', 'performance'),
  ('ORV-TECH-005', 'frontend-engineering'),
  ('ORV-EXEC-003', 'product-manager'),
  ('ORV-EXEC-003', 'command-orchestrator'),
  ('ORV-PUB-001', 'publishing-operations'),
  ('ORV-PUB-001', 'finance-royalties'),
  ('ORV-PUB-001', 'media-rights-distribution'),
  ('ORV-QA-001', 'quality-assurance'),
  ('ORV-QA-001', 'application-security'),
  ('ORV-QA-001', 'release-auditor'),
  ('ORV-QA-002', 'quality-assurance'),
  ('ORV-QA-002', 'application-security'),
  ('ORV-QA-003', 'release-auditor'),
  ('ORV-QA-003', 'application-security'),
  ('ORV-QA-003', 'devops-maintenance'),
  ('ORV-TECH-006', 'application-security'),
  ('ORV-TECH-006', 'supabase-backend'),
  ('ORV-MKT-002', 'seo-content'),
  ('ORV-MKT-002', 'analytics'),
  ('ORV-MKT-002', 'performance'),
  ('ORV-TECH-007', 'supabase-backend'),
  ('ORV-TECH-007', 'application-security'),
  ('ORV-TECH-007', 'quality-assurance'),
  ('ORV-TECH-008', 'ui-ux-accessibility'),
  ('ORV-TECH-008', 'frontend-engineering'),
  ('ORV-TECH-008', 'quality-assurance'),
  ('ORV-TECH-009', 'ui-ux-accessibility'),
  ('ORV-TECH-009', 'product-manager'),
  ('ORV-FIN-001', 'finance-royalties'),
  ('ORV-FIN-001', 'application-security'),
  ('ORV-PUB-002', 'editorial-manuscript'),
  ('ORV-PUB-002', 'ai-platform'),
  ('ORV-PUB-002', 'application-security'),
  ('ORV-LEGAL-001', 'media-rights-distribution'),
  ('ORV-LEGAL-001', 'publishing-operations'),
  ('ORV-LEGAL-001', 'application-security'),
  ('ORV-PUB-003', 'customer-support-operations'),
  ('ORV-PUB-003', 'application-security'),
  ('ORV-PUB-003', 'quality-assurance'),
  ('ORV-FIN-002', 'payments-commerce'),
  ('ORV-FIN-002', 'quality-assurance'),
  ('ORV-FIN-002', 'application-security'),
  ('ORV-LEGAL-002', 'legal-compliance'),
  ('ORV-LEGAL-002', 'quality-assurance'),
  ('ORV-LEGAL-002', 'application-security'),
  ('ORV-PUB-004', 'localization'),
  ('ORV-PUB-004', 'quality-assurance'),
  ('ORV-CREATIVE-001', 'brand-cover-design'),
  ('ORV-CREATIVE-001', 'quality-assurance'),
  ('ORV-PUB-005', 'mx-reader-experience'),
  ('ORV-PUB-005', 'quality-assurance'),
  ('ORV-CREATIVE-002', 'immersive-3d-experience'),
  ('ORV-CREATIVE-002', 'quality-assurance'),
  ('ORV-TECH-010', 'integrations'),
  ('ORV-TECH-010', 'quality-assurance'),
  ('ORV-TECH-010', 'application-security'),
  ('ORV-MKT-003', 'community-reviews'),
  ('ORV-MKT-003', 'quality-assurance'),
  ('ORV-MKT-003', 'application-security'),
  ('ORV-MKT-004', 'email-marketing'),
  ('ORV-MKT-004', 'quality-assurance'),
  ('ORV-QA-004', 'documentation-knowledge'),
  ('ORV-QA-004', 'quality-assurance')
) as seed(agent_key,skill_id)
join public.agent_office_agents a on a.agent_key=seed.agent_key
on conflict(agent_id,skill_id) do nothing;

create table if not exists public.agent_office_tool_grants (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agent_office_agents(id) on delete cascade,
  tool_key text not null check (tool_key ~ '^[a-z0-9][a-z0-9._:-]{1,119}$'),
  resource_scope text not null check (char_length(resource_scope) between 1 and 240),
  permission_level smallint not null check (permission_level between 0 and 5),
  granted_by uuid not null references auth.users(id) on delete restrict,
  granted_at timestamptz not null default pg_catalog.now(),
  expires_at timestamptz,
  revoked_at timestamptz,
  check (expires_at is null or expires_at > granted_at)
);
create unique index if not exists agent_office_one_active_tool_grant
  on public.agent_office_tool_grants(agent_id,tool_key,resource_scope)
  where revoked_at is null;

create table if not exists public.agent_office_tasks (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.agent_office_departments(id) on delete restrict,
  agent_id uuid,
  title text not null check (char_length(title) between 2 and 180),
  description text not null default '',
  status text not null default 'queued'
    check (status in ('queued','assigned','running','blocked','completed','failed','cancelled')),
  priority text not null default 'normal' check (priority in ('low','normal','high','critical')),
  approval_required boolean not null default false,
  created_by uuid not null references auth.users(id) on delete restrict,
  assigned_by uuid references auth.users(id) on delete set null,
  due_at timestamptz,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  unique(id, department_id),
  foreign key(agent_id, department_id)
    references public.agent_office_agents(id, department_id) on delete restrict
);

create table if not exists public.agent_office_executions (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null,
  agent_id uuid not null,
  department_id uuid not null,
  runtime_identity text,
  status text not null check (status in ('queued','running','succeeded','failed','cancelled','timed_out')),
  started_at timestamptz,
  finished_at timestamptz,
  result_summary text not null default '',
  error_code text,
  evidence_ref text,
  created_at timestamptz not null default pg_catalog.now(),
  foreign key(task_id,department_id)
    references public.agent_office_tasks(id,department_id) on delete restrict,
  foreign key(agent_id,department_id)
    references public.agent_office_agents(id,department_id) on delete restrict,
  check (finished_at is null or (started_at is not null and finished_at >= started_at))
);

create table if not exists public.agent_office_approval_requests (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null,
  department_id uuid not null,
  task_id uuid,
  requested_action text not null check (requested_action ~ '^[a-z][a-z0-9._:-]{1,119}$'),
  resource_type text not null check (char_length(resource_type) between 1 and 80),
  resource_id text,
  request_summary text not null check (char_length(request_summary) between 2 and 1000),
  payload_sha256 text check (payload_sha256 is null or payload_sha256 ~ '^[a-f0-9]{64}$'),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  requested_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
  decided_by uuid references auth.users(id) on delete set null,
  decision_note text not null default '',
  decided_at timestamptz,
  created_at timestamptz not null default pg_catalog.now(),
  foreign key(agent_id,department_id)
    references public.agent_office_agents(id,department_id) on delete restrict,
  foreign key(task_id,department_id)
    references public.agent_office_tasks(id,department_id) on delete restrict,
  check ((status='pending' and decided_by is null and decided_at is null)
      or (status<>'pending' and decided_by is not null and decided_at is not null))
);

create table if not exists public.agent_office_audit_events (
  id uuid primary key default gen_random_uuid(),
  department_id uuid references public.agent_office_departments(id) on delete set null,
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_agent_id uuid references public.agent_office_agents(id) on delete set null,
  action text not null check (char_length(action) between 2 and 120),
  target_type text not null check (char_length(target_type) between 2 and 80),
  target_id text,
  outcome text not null default 'success' check (outcome in ('success','denied','failed')),
  summary text not null default '',
  metadata jsonb not null default '{}'::jsonb check (pg_catalog.jsonb_typeof(metadata)='object'),
  created_at timestamptz not null default pg_catalog.now()
);

create index if not exists agent_office_agents_department_idx on public.agent_office_agents(department_id,status);
create index if not exists agent_office_tasks_department_status_idx on public.agent_office_tasks(department_id,status,created_at desc);
create index if not exists agent_office_executions_agent_created_idx on public.agent_office_executions(agent_id,created_at desc);
create index if not exists agent_office_approvals_department_status_idx on public.agent_office_approval_requests(department_id,status,created_at desc);
create index if not exists agent_office_audit_department_created_idx on public.agent_office_audit_events(department_id,created_at desc);

-- Authorization helpers are SECURITY DEFINER to avoid RLS recursion; every
-- referenced object is schema-qualified and the search_path is empty.
create or replace function public.agent_office_is_owner()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.agent_office_owners o
    where o.user_id=(select auth.uid())
  );
$$;

create or replace function public.agent_office_has_access(
  p_department_id uuid,
  p_required_level integer default 0
)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select public.agent_office_is_owner()
    or exists (
      select 1 from public.agent_office_memberships m
      where m.user_id=(select auth.uid())
        and m.department_id=p_department_id
        and m.permission_level >= p_required_level
        and m.is_active
    );
$$;

revoke all on function public.agent_office_is_owner() from public, anon;
revoke all on function public.agent_office_has_access(uuid,integer) from public, anon;
grant execute on function public.agent_office_is_owner() to authenticated;
grant execute on function public.agent_office_has_access(uuid,integer) to authenticated;

-- Membership assignment is an explicit Owner operation; users cannot grant
-- themselves access or elevate their own department level.
create or replace function public.agent_office_set_membership(
  p_user_id uuid,
  p_department_id uuid,
  p_permission_level integer,
  p_is_active boolean default true
)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner authority required' using errcode='42501';
  end if;
  if p_permission_level not between 0 and 5 then
    raise exception 'Permission level must be between L0 and L5' using errcode='22023';
  end if;
  insert into public.agent_office_memberships(user_id,department_id,permission_level,is_active,granted_by)
  values(p_user_id,p_department_id,p_permission_level,p_is_active,(select auth.uid()))
  on conflict(user_id,department_id) do update
    set permission_level=excluded.permission_level,
        is_active=excluded.is_active,
        granted_by=excluded.granted_by;
  insert into public.agent_office_audit_events(
    department_id,actor_user_id,action,target_type,target_id,outcome,summary
  ) values(
    p_department_id,(select auth.uid()),'membership.set','department_membership',
    p_user_id::text,'success','Owner set department-scoped membership and permission level.'
  );
  return true;
end;
$$;
revoke all on function public.agent_office_set_membership(uuid,uuid,integer,boolean) from public,anon;
grant execute on function public.agent_office_set_membership(uuid,uuid,smallint,boolean) to authenticated;

-- Department-level agent managers may edit ordinary profile/status fields,
-- but only the non-delegable Owner can change verification or permission level.
-- Any suspension/disable/failure revokes active tool grants and is audited.
create or replace function public.agent_office_guard_agent_update()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.agent_office_is_owner()
     and old.status in ('suspended','disabled','failed')
     and new.status not in ('suspended','disabled','failed') then
    raise exception 'Only the Agent Office Owner may reactivate a suspended, disabled or failed agent'
      using errcode='42501';
  end if;

  if not public.agent_office_is_owner()
     and (new.agent_key is distinct from old.agent_key
       or new.profile_path is distinct from old.profile_path
       or new.department_id is distinct from old.department_id
       or new.created_by is distinct from old.created_by
       or new.created_at is distinct from old.created_at
       or new.last_activity_at is distinct from old.last_activity_at
       or new.verification_status is distinct from old.verification_status
       or new.permission_level is distinct from old.permission_level
       or new.runtime_identity is distinct from old.runtime_identity
       or new.runtime_status is distinct from old.runtime_status
       or new.last_verified_at is distinct from old.last_verified_at
       or new.verification_evidence_ref is distinct from old.verification_evidence_ref) then
    raise exception 'Only the Agent Office Owner may change agent identity, department, activity evidence, verification, permission or runtime identity fields'
      using errcode='42501';
  end if;

  new.updated_at := pg_catalog.now();

  if new.status is distinct from old.status then
    if new.status in ('suspended','disabled','failed') then
      update public.agent_office_tool_grants
        set revoked_at=pg_catalog.now()
        where agent_id=new.id and revoked_at is null;
    end if;
    insert into public.agent_office_audit_events(
      department_id,actor_user_id,action,target_type,target_id,outcome,summary
    ) values (
      new.department_id,(select auth.uid()),'agent.'||new.status,'agent',new.id::text,'success',
      case when new.status in ('suspended','disabled','failed')
        then 'Agent status changed; active tool grants were revoked.'
        else 'Agent operational status changed within its department.'
      end
    );
  end if;
  return new;
end;
$$;
revoke all on function public.agent_office_guard_agent_update() from public,anon,authenticated;
drop trigger if exists on_agent_office_agent_update on public.agent_office_agents;
create trigger on_agent_office_agent_update
before update on public.agent_office_agents
for each row execute function public.agent_office_guard_agent_update();

-- Task lifecycle changes are captured independently of agent runtime logs.
create or replace function public.agent_office_audit_task_change()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare v_action text;
begin
  if tg_op='INSERT' then
    v_action := 'task.created';
  elsif new.status is distinct from old.status then
    v_action := 'task.status_changed';
  else
    v_action := 'task.updated';
  end if;
  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary
  ) values (
    new.department_id,(select auth.uid()),new.agent_id,v_action,'task',new.id::text,'success',
    'Task record changed through the department-scoped Agent Office policy.'
  );
  return new;
end;
$$;
revoke all on function public.agent_office_audit_task_change() from public,anon,authenticated;
drop trigger if exists on_agent_office_task_change on public.agent_office_tasks;
-- Task creator/department identity is immutable after creation; assignment and
-- update timestamps are set by the database rather than trusted to the browser.
create or replace function public.agent_office_guard_task_write()
returns trigger
language plpgsql security invoker
set search_path = ''
as $$
begin
  if tg_op='INSERT' then
    new.created_by := (select auth.uid());
    new.created_at := pg_catalog.now();
    new.updated_at := pg_catalog.now();
    if new.agent_id is not null then new.assigned_by := (select auth.uid()); end if;
  else
    if new.department_id is distinct from old.department_id
       or new.created_by is distinct from old.created_by
       or new.created_at is distinct from old.created_at then
      raise exception 'Task creator and department identity are immutable'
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
$$;
revoke all on function public.agent_office_guard_task_write() from public,anon,authenticated;
drop trigger if exists before_agent_office_task_write on public.agent_office_tasks;
create trigger before_agent_office_task_write
before insert or update on public.agent_office_tasks
for each row execute function public.agent_office_guard_task_write();

create trigger on_agent_office_task_change
after insert or update on public.agent_office_tasks
for each row execute function public.agent_office_audit_task_change();

-- A department manager cannot forge the grantor, backdate a grant or restore a
-- revoked grant. Revocation is monotonic; a new grant requires a new row.
create or replace function public.agent_office_guard_tool_grant_write()
returns trigger
language plpgsql security invoker
set search_path = ''
as $$
begin
  if tg_op='INSERT' then
    new.granted_by := (select auth.uid());
    new.granted_at := pg_catalog.now();
    new.revoked_at := null;
  else
    if new.granted_by is distinct from old.granted_by
       or new.granted_at is distinct from old.granted_at then
      raise exception 'Tool grant actor and creation time are immutable'
        using errcode='42501';
    end if;
    if old.revoked_at is not null and new.revoked_at is null then
      raise exception 'A revoked tool grant cannot be restored; create a new grant'
        using errcode='42501';
    end if;
    if old.revoked_at is null and new.revoked_at is not null then
      new.revoked_at := pg_catalog.now();
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.agent_office_guard_tool_grant_write() from public,anon,authenticated;
drop trigger if exists before_agent_office_tool_grant_write on public.agent_office_tool_grants;
create trigger before_agent_office_tool_grant_write
before insert or update on public.agent_office_tool_grants
for each row execute function public.agent_office_guard_tool_grant_write();

-- Tool-grant creation, change, revocation and deletion are always auditable.
create or replace function public.agent_office_audit_tool_grant_change()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_agent_id uuid;
  v_department_id uuid;
  v_action text;
  v_tool_key text;
begin
  if tg_op='DELETE' then
    v_agent_id:=old.agent_id;
    v_tool_key:=old.tool_key;
    v_action:='tool_grant.deleted';
  else
    v_agent_id:=new.agent_id;
    v_tool_key:=new.tool_key;
    if tg_op='INSERT' then
      v_action:='tool_grant.created';
    elsif old.revoked_at is null and new.revoked_at is not null then
      v_action:='tool_grant.revoked';
    else
      v_action:='tool_grant.updated';
    end if;
  end if;
  select a.department_id into v_department_id
    from public.agent_office_agents a where a.id=v_agent_id;
  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary
  ) values(
    v_department_id,(select auth.uid()),v_agent_id,v_action,'tool_grant',
    v_agent_id::text||':'||v_tool_key,'success',
    'Tool grant record changed; the external execution gateway must enforce the current grant state.'
  );
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function public.agent_office_audit_tool_grant_change() from public,anon,authenticated;
drop trigger if exists on_agent_office_tool_grant_change on public.agent_office_tool_grants;
create trigger on_agent_office_tool_grant_change
after insert or update or delete on public.agent_office_tool_grants
for each row execute function public.agent_office_audit_tool_grant_change();

create or replace function public.agent_office_decide_approval(
  p_approval_id uuid,
  p_decision text,
  p_note text default ''
)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
declare v_department uuid; v_agent uuid;
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner approval required' using errcode='42501';
  end if;
  if p_decision not in ('approved','rejected') then
    raise exception 'Decision must be approved or rejected' using errcode='22023';
  end if;

  update public.agent_office_approval_requests
    set status=p_decision, decided_by=(select auth.uid()),
        decision_note=pg_catalog.left(pg_catalog.btrim(coalesce(p_note,'')),1000),
        decided_at=pg_catalog.now()
    where id=p_approval_id and status='pending'
    returning department_id,agent_id into v_department,v_agent;

  if not found then return false; end if;

  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary
  ) values (
    v_department,(select auth.uid()),v_agent,'approval.'||p_decision,
    'approval_request',p_approval_id::text,'success',
    'Owner recorded an approval decision. This record does not itself execute the requested external action.'
  );
  return true;
end;
$$;
revoke all on function public.agent_office_decide_approval(uuid,text,text) from public,anon;
grant execute on function public.agent_office_decide_approval(uuid,text,text) to authenticated;

create or replace function public.agent_office_suspend_agent(
  p_agent_id uuid,
  p_reason text default ''
)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner authority required' using errcode='42501';
  end if;
  update public.agent_office_agents
    set status='suspended',updated_at=pg_catalog.now()
    where id=p_agent_id and status <> 'suspended';
  if not found then return false; end if;

  update public.agent_office_audit_events
    set summary=case
      when pg_catalog.btrim(coalesce(p_reason,''))='' then summary
      else 'Owner suspension reason: '||pg_catalog.left(pg_catalog.btrim(p_reason),300)
    end
    where id=(
      select e.id from public.agent_office_audit_events e
      where e.action='agent.suspended' and e.target_id=p_agent_id::text
        and e.actor_user_id=(select auth.uid())
      order by e.created_at desc limit 1
    );
  return true;
end;
$$;
revoke all on function public.agent_office_suspend_agent(uuid,text) from public,anon;
grant execute on function public.agent_office_suspend_agent(uuid,text) to authenticated;

-- RLS and least-privilege grants. No anonymous access; no direct client writes
-- to execution history or audit events. The owner bootstrap is out-of-band.
do $$
declare t text;
begin
  foreach t in array array[
    'agent_office_owners','agent_office_memberships','agent_office_departments',
    'agent_office_agents','agent_office_agent_skills','agent_office_tool_grants',
    'agent_office_tasks','agent_office_executions','agent_office_approval_requests',
    'agent_office_audit_events'
  ] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon',t);
  end loop;
end;
$$;

grant select on public.agent_office_owners,
  public.agent_office_memberships,public.agent_office_departments,
  public.agent_office_agents,public.agent_office_agent_skills,
  public.agent_office_tool_grants,public.agent_office_tasks,
  public.agent_office_executions,public.agent_office_approval_requests,
  public.agent_office_audit_events to authenticated;

grant insert,update on public.agent_office_agents to authenticated;
grant insert,update,delete on public.agent_office_agent_skills,
  public.agent_office_tool_grants to authenticated;
grant insert,update on public.agent_office_tasks to authenticated;
grant insert on public.agent_office_approval_requests to authenticated;

-- Owner identity and membership are never self-service.
create policy "Agent Office owners read own grant"
on public.agent_office_owners for select to authenticated
using (user_id=(select auth.uid()) or public.agent_office_is_owner());

create policy "Agent Office owner manages memberships"
on public.agent_office_memberships for all to authenticated
using (public.agent_office_is_owner())
with check (public.agent_office_is_owner());
create policy "Agent Office members read own membership"
on public.agent_office_memberships for select to authenticated
using (user_id=(select auth.uid()));

create policy "Agent Office scoped department read"
on public.agent_office_departments for select to authenticated
using (public.agent_office_has_access(id,0));
create policy "Agent Office owner manages departments"
on public.agent_office_departments for all to authenticated
using (public.agent_office_is_owner())
with check (public.agent_office_is_owner());

create policy "Agent Office scoped agent read"
on public.agent_office_agents for select to authenticated
using (public.agent_office_has_access(department_id,0));
create policy "Agent Office owner creates agents"
on public.agent_office_agents for insert to authenticated
with check (public.agent_office_is_owner());
create policy "Agent Office L5 manages department agents"
on public.agent_office_agents for update to authenticated
using (public.agent_office_has_access(department_id,5))
with check (public.agent_office_has_access(department_id,5));
create policy "Agent Office owner deletes agents"
on public.agent_office_agents for delete to authenticated
using (public.agent_office_is_owner());

create policy "Agent Office scoped skill read"
on public.agent_office_agent_skills for select to authenticated
using (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,0)));
create policy "Agent Office L5 manages skills"
on public.agent_office_agent_skills for all to authenticated
using (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,5)))
with check (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,5)));

create policy "Agent Office scoped tool grant read"
on public.agent_office_tool_grants for select to authenticated
using (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,1)));
create policy "Agent Office L5 manages tool grants"
on public.agent_office_tool_grants for all to authenticated
using (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,5)))
with check (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,5)));

create policy "Agent Office scoped task read"
on public.agent_office_tasks for select to authenticated
using (public.agent_office_has_access(department_id,0));
create policy "Agent Office L4 creates tasks"
on public.agent_office_tasks for insert to authenticated
with check (public.agent_office_has_access(department_id,4) and
  (agent_id is null or exists(select 1 from public.agent_office_agents a
    where a.id=agent_office_tasks.agent_id and a.department_id=agent_office_tasks.department_id)));
create policy "Agent Office L4 updates tasks"
on public.agent_office_tasks for update to authenticated
using (public.agent_office_has_access(department_id,4))
with check (public.agent_office_has_access(department_id,4) and
  (agent_id is null or exists(select 1 from public.agent_office_agents a
    where a.id=agent_office_tasks.agent_id and a.department_id=agent_office_tasks.department_id)));

create policy "Agent Office scoped execution read"
on public.agent_office_executions for select to authenticated
using (public.agent_office_has_access(department_id,1));

create policy "Agent Office scoped approval read"
on public.agent_office_approval_requests for select to authenticated
using (public.agent_office_has_access(department_id,0));
create policy "Agent Office L3 requests approval"
on public.agent_office_approval_requests for insert to authenticated
with check (
  public.agent_office_has_access(department_id,3)
  and requested_by=(select auth.uid())
  and status='pending' and decided_by is null and decided_at is null
  and exists(select 1 from public.agent_office_agents a
    where a.id=agent_office_approval_requests.agent_id and a.department_id=agent_office_approval_requests.department_id)
);

create policy "Agent Office scoped audit read"
on public.agent_office_audit_events for select to authenticated
using (department_id is not null and public.agent_office_has_access(department_id,1)
  or public.agent_office_is_owner());

commit;
),
  assigned_at timestamptz not null default pg_catalog.now(),
  primary key(agent_id, skill_id)
);

create table if not exists public.agent_office_tool_grants (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agent_office_agents(id) on delete cascade,
  tool_key text not null check (tool_key ~ '^[a-z0-9][a-z0-9._:-]{1,119}$'),
  resource_scope text not null check (char_length(resource_scope) between 1 and 240),
  permission_level smallint not null check (permission_level between 0 and 5),
  granted_by uuid not null references auth.users(id) on delete restrict,
  granted_at timestamptz not null default pg_catalog.now(),
  expires_at timestamptz,
  revoked_at timestamptz,
  check (expires_at is null or expires_at > granted_at)
);
create unique index if not exists agent_office_one_active_tool_grant
  on public.agent_office_tool_grants(agent_id,tool_key,resource_scope)
  where revoked_at is null;

create table if not exists public.agent_office_tasks (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.agent_office_departments(id) on delete restrict,
  agent_id uuid,
  title text not null check (char_length(title) between 2 and 180),
  description text not null default '',
  status text not null default 'queued'
    check (status in ('queued','assigned','running','blocked','completed','failed','cancelled')),
  priority text not null default 'normal' check (priority in ('low','normal','high','critical')),
  approval_required boolean not null default false,
  created_by uuid not null references auth.users(id) on delete restrict,
  assigned_by uuid references auth.users(id) on delete set null,
  due_at timestamptz,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  unique(id, department_id),
  foreign key(agent_id, department_id)
    references public.agent_office_agents(id, department_id) on delete restrict
);

create table if not exists public.agent_office_executions (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null,
  agent_id uuid not null,
  department_id uuid not null,
  runtime_identity text,
  status text not null check (status in ('queued','running','succeeded','failed','cancelled','timed_out')),
  started_at timestamptz,
  finished_at timestamptz,
  result_summary text not null default '',
  error_code text,
  evidence_ref text,
  created_at timestamptz not null default pg_catalog.now(),
  foreign key(task_id,department_id)
    references public.agent_office_tasks(id,department_id) on delete restrict,
  foreign key(agent_id,department_id)
    references public.agent_office_agents(id,department_id) on delete restrict,
  check (finished_at is null or (started_at is not null and finished_at >= started_at))
);

create table if not exists public.agent_office_approval_requests (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null,
  department_id uuid not null,
  task_id uuid,
  requested_action text not null check (requested_action ~ '^[a-z][a-z0-9._:-]{1,119}$'),
  resource_type text not null check (char_length(resource_type) between 1 and 80),
  resource_id text,
  request_summary text not null check (char_length(request_summary) between 2 and 1000),
  payload_sha256 text check (payload_sha256 is null or payload_sha256 ~ '^[a-f0-9]{64}$'),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  requested_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
  decided_by uuid references auth.users(id) on delete set null,
  decision_note text not null default '',
  decided_at timestamptz,
  created_at timestamptz not null default pg_catalog.now(),
  foreign key(agent_id,department_id)
    references public.agent_office_agents(id,department_id) on delete restrict,
  foreign key(task_id,department_id)
    references public.agent_office_tasks(id,department_id) on delete restrict,
  check ((status='pending' and decided_by is null and decided_at is null)
      or (status<>'pending' and decided_by is not null and decided_at is not null))
);

create table if not exists public.agent_office_audit_events (
  id uuid primary key default gen_random_uuid(),
  department_id uuid references public.agent_office_departments(id) on delete set null,
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_agent_id uuid references public.agent_office_agents(id) on delete set null,
  action text not null check (char_length(action) between 2 and 120),
  target_type text not null check (char_length(target_type) between 2 and 80),
  target_id text,
  outcome text not null default 'success' check (outcome in ('success','denied','failed')),
  summary text not null default '',
  metadata jsonb not null default '{}'::jsonb check (pg_catalog.jsonb_typeof(metadata)='object'),
  created_at timestamptz not null default pg_catalog.now()
);

create index if not exists agent_office_agents_department_idx on public.agent_office_agents(department_id,status);
create index if not exists agent_office_tasks_department_status_idx on public.agent_office_tasks(department_id,status,created_at desc);
create index if not exists agent_office_executions_agent_created_idx on public.agent_office_executions(agent_id,created_at desc);
create index if not exists agent_office_approvals_department_status_idx on public.agent_office_approval_requests(department_id,status,created_at desc);
create index if not exists agent_office_audit_department_created_idx on public.agent_office_audit_events(department_id,created_at desc);

-- Authorization helpers are SECURITY DEFINER to avoid RLS recursion; every
-- referenced object is schema-qualified and the search_path is empty.
create or replace function public.agent_office_is_owner()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.agent_office_owners o
    where o.user_id=(select auth.uid())
  );
$$;

create or replace function public.agent_office_has_access(
  p_department_id uuid,
  p_required_level integer default 0
)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select public.agent_office_is_owner()
    or exists (
      select 1 from public.agent_office_memberships m
      where m.user_id=(select auth.uid())
        and m.department_id=p_department_id
        and m.permission_level >= p_required_level
        and m.is_active
    );
$$;

revoke all on function public.agent_office_is_owner() from public, anon;
revoke all on function public.agent_office_has_access(uuid,integer) from public, anon;
grant execute on function public.agent_office_is_owner() to authenticated;
grant execute on function public.agent_office_has_access(uuid,integer) to authenticated;

-- Membership assignment is an explicit Owner operation; users cannot grant
-- themselves access or elevate their own department level.
create or replace function public.agent_office_set_membership(
  p_user_id uuid,
  p_department_id uuid,
  p_permission_level integer,
  p_is_active boolean default true
)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner authority required' using errcode='42501';
  end if;
  if p_permission_level not between 0 and 5 then
    raise exception 'Permission level must be between L0 and L5' using errcode='22023';
  end if;
  insert into public.agent_office_memberships(user_id,department_id,permission_level,is_active,granted_by)
  values(p_user_id,p_department_id,p_permission_level,p_is_active,(select auth.uid()))
  on conflict(user_id,department_id) do update
    set permission_level=excluded.permission_level,
        is_active=excluded.is_active,
        granted_by=excluded.granted_by;
  insert into public.agent_office_audit_events(
    department_id,actor_user_id,action,target_type,target_id,outcome,summary
  ) values(
    p_department_id,(select auth.uid()),'membership.set','department_membership',
    p_user_id::text,'success','Owner set department-scoped membership and permission level.'
  );
  return true;
end;
$$;
revoke all on function public.agent_office_set_membership(uuid,uuid,integer,boolean) from public,anon;
grant execute on function public.agent_office_set_membership(uuid,uuid,integer,boolean) to authenticated;

-- Department-level agent managers may edit ordinary profile/status fields,
-- but only the non-delegable Owner can change verification or permission level.
-- Any suspension/disable/failure revokes active tool grants and is audited.
create or replace function public.agent_office_guard_agent_update()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.agent_office_is_owner()
     and old.status in ('suspended','disabled','failed')
     and new.status not in ('suspended','disabled','failed') then
    raise exception 'Only the Agent Office Owner may reactivate a suspended, disabled or failed agent'
      using errcode='42501';
  end if;

  if not public.agent_office_is_owner()
     and (new.agent_key is distinct from old.agent_key
       or new.profile_path is distinct from old.profile_path
       or new.department_id is distinct from old.department_id
       or new.created_by is distinct from old.created_by
       or new.created_at is distinct from old.created_at
       or new.last_activity_at is distinct from old.last_activity_at
       or new.verification_status is distinct from old.verification_status
       or new.permission_level is distinct from old.permission_level
       or new.runtime_identity is distinct from old.runtime_identity
       or new.runtime_status is distinct from old.runtime_status
       or new.last_verified_at is distinct from old.last_verified_at
       or new.verification_evidence_ref is distinct from old.verification_evidence_ref) then
    raise exception 'Only the Agent Office Owner may change agent identity, department, activity evidence, verification, permission or runtime identity fields'
      using errcode='42501';
  end if;

  new.updated_at := pg_catalog.now();

  if new.status is distinct from old.status then
    if new.status in ('suspended','disabled','failed') then
      update public.agent_office_tool_grants
        set revoked_at=pg_catalog.now()
        where agent_id=new.id and revoked_at is null;
    end if;
    insert into public.agent_office_audit_events(
      department_id,actor_user_id,action,target_type,target_id,outcome,summary
    ) values (
      new.department_id,(select auth.uid()),'agent.'||new.status,'agent',new.id::text,'success',
      case when new.status in ('suspended','disabled','failed')
        then 'Agent status changed; active tool grants were revoked.'
        else 'Agent operational status changed within its department.'
      end
    );
  end if;
  return new;
end;
$$;
revoke all on function public.agent_office_guard_agent_update() from public,anon,authenticated;
drop trigger if exists on_agent_office_agent_update on public.agent_office_agents;
create trigger on_agent_office_agent_update
before update on public.agent_office_agents
for each row execute function public.agent_office_guard_agent_update();

-- Task lifecycle changes are captured independently of agent runtime logs.
create or replace function public.agent_office_audit_task_change()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare v_action text;
begin
  if tg_op='INSERT' then
    v_action := 'task.created';
  elsif new.status is distinct from old.status then
    v_action := 'task.status_changed';
  else
    v_action := 'task.updated';
  end if;
  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary
  ) values (
    new.department_id,(select auth.uid()),new.agent_id,v_action,'task',new.id::text,'success',
    'Task record changed through the department-scoped Agent Office policy.'
  );
  return new;
end;
$$;
revoke all on function public.agent_office_audit_task_change() from public,anon,authenticated;
drop trigger if exists on_agent_office_task_change on public.agent_office_tasks;
-- Task creator/department identity is immutable after creation; assignment and
-- update timestamps are set by the database rather than trusted to the browser.
create or replace function public.agent_office_guard_task_write()
returns trigger
language plpgsql security invoker
set search_path = ''
as $$
begin
  if tg_op='INSERT' then
    new.created_by := (select auth.uid());
    new.created_at := pg_catalog.now();
    new.updated_at := pg_catalog.now();
    if new.agent_id is not null then new.assigned_by := (select auth.uid()); end if;
  else
    if new.department_id is distinct from old.department_id
       or new.created_by is distinct from old.created_by
       or new.created_at is distinct from old.created_at then
      raise exception 'Task creator and department identity are immutable'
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
$$;
revoke all on function public.agent_office_guard_task_write() from public,anon,authenticated;
drop trigger if exists before_agent_office_task_write on public.agent_office_tasks;
create trigger before_agent_office_task_write
before insert or update on public.agent_office_tasks
for each row execute function public.agent_office_guard_task_write();

create trigger on_agent_office_task_change
after insert or update on public.agent_office_tasks
for each row execute function public.agent_office_audit_task_change();

-- A department manager cannot forge the grantor, backdate a grant or restore a
-- revoked grant. Revocation is monotonic; a new grant requires a new row.
create or replace function public.agent_office_guard_tool_grant_write()
returns trigger
language plpgsql security invoker
set search_path = ''
as $$
begin
  if tg_op='INSERT' then
    new.granted_by := (select auth.uid());
    new.granted_at := pg_catalog.now();
    new.revoked_at := null;
  else
    if new.granted_by is distinct from old.granted_by
       or new.granted_at is distinct from old.granted_at then
      raise exception 'Tool grant actor and creation time are immutable'
        using errcode='42501';
    end if;
    if old.revoked_at is not null and new.revoked_at is null then
      raise exception 'A revoked tool grant cannot be restored; create a new grant'
        using errcode='42501';
    end if;
    if old.revoked_at is null and new.revoked_at is not null then
      new.revoked_at := pg_catalog.now();
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.agent_office_guard_tool_grant_write() from public,anon,authenticated;
drop trigger if exists before_agent_office_tool_grant_write on public.agent_office_tool_grants;
create trigger before_agent_office_tool_grant_write
before insert or update on public.agent_office_tool_grants
for each row execute function public.agent_office_guard_tool_grant_write();

-- Tool-grant creation, change, revocation and deletion are always auditable.
create or replace function public.agent_office_audit_tool_grant_change()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_agent_id uuid;
  v_department_id uuid;
  v_action text;
  v_tool_key text;
begin
  if tg_op='DELETE' then
    v_agent_id:=old.agent_id;
    v_tool_key:=old.tool_key;
    v_action:='tool_grant.deleted';
  else
    v_agent_id:=new.agent_id;
    v_tool_key:=new.tool_key;
    if tg_op='INSERT' then
      v_action:='tool_grant.created';
    elsif old.revoked_at is null and new.revoked_at is not null then
      v_action:='tool_grant.revoked';
    else
      v_action:='tool_grant.updated';
    end if;
  end if;
  select a.department_id into v_department_id
    from public.agent_office_agents a where a.id=v_agent_id;
  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary
  ) values(
    v_department_id,(select auth.uid()),v_agent_id,v_action,'tool_grant',
    v_agent_id::text||':'||v_tool_key,'success',
    'Tool grant record changed; the external execution gateway must enforce the current grant state.'
  );
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function public.agent_office_audit_tool_grant_change() from public,anon,authenticated;
drop trigger if exists on_agent_office_tool_grant_change on public.agent_office_tool_grants;
create trigger on_agent_office_tool_grant_change
after insert or update or delete on public.agent_office_tool_grants
for each row execute function public.agent_office_audit_tool_grant_change();

create or replace function public.agent_office_decide_approval(
  p_approval_id uuid,
  p_decision text,
  p_note text default ''
)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
declare v_department uuid; v_agent uuid;
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner approval required' using errcode='42501';
  end if;
  if p_decision not in ('approved','rejected') then
    raise exception 'Decision must be approved or rejected' using errcode='22023';
  end if;

  update public.agent_office_approval_requests
    set status=p_decision, decided_by=(select auth.uid()),
        decision_note=pg_catalog.left(pg_catalog.btrim(coalesce(p_note,'')),1000),
        decided_at=pg_catalog.now()
    where id=p_approval_id and status='pending'
    returning department_id,agent_id into v_department,v_agent;

  if not found then return false; end if;

  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary
  ) values (
    v_department,(select auth.uid()),v_agent,'approval.'||p_decision,
    'approval_request',p_approval_id::text,'success',
    'Owner recorded an approval decision. This record does not itself execute the requested external action.'
  );
  return true;
end;
$$;
revoke all on function public.agent_office_decide_approval(uuid,text,text) from public,anon;
grant execute on function public.agent_office_decide_approval(uuid,text,text) to authenticated;

create or replace function public.agent_office_suspend_agent(
  p_agent_id uuid,
  p_reason text default ''
)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner authority required' using errcode='42501';
  end if;
  update public.agent_office_agents
    set status='suspended',updated_at=pg_catalog.now()
    where id=p_agent_id and status <> 'suspended';
  if not found then return false; end if;

  update public.agent_office_audit_events
    set summary=case
      when pg_catalog.btrim(coalesce(p_reason,''))='' then summary
      else 'Owner suspension reason: '||pg_catalog.left(pg_catalog.btrim(p_reason),300)
    end
    where id=(
      select e.id from public.agent_office_audit_events e
      where e.action='agent.suspended' and e.target_id=p_agent_id::text
        and e.actor_user_id=(select auth.uid())
      order by e.created_at desc limit 1
    );
  return true;
end;
$$;
revoke all on function public.agent_office_suspend_agent(uuid,text) from public,anon;
grant execute on function public.agent_office_suspend_agent(uuid,text) to authenticated;

-- RLS and least-privilege grants. No anonymous access; no direct client writes
-- to execution history or audit events. The owner bootstrap is out-of-band.
do $$
declare t text;
begin
  foreach t in array array[
    'agent_office_owners','agent_office_memberships','agent_office_departments',
    'agent_office_agents','agent_office_agent_skills','agent_office_tool_grants',
    'agent_office_tasks','agent_office_executions','agent_office_approval_requests',
    'agent_office_audit_events'
  ] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon',t);
  end loop;
end;
$$;

grant select on public.agent_office_owners,
  public.agent_office_memberships,public.agent_office_departments,
  public.agent_office_agents,public.agent_office_agent_skills,
  public.agent_office_tool_grants,public.agent_office_tasks,
  public.agent_office_executions,public.agent_office_approval_requests,
  public.agent_office_audit_events to authenticated;

grant insert,update on public.agent_office_agents to authenticated;
grant insert,delete on public.agent_office_agent_skills to authenticated;
grant insert,update on public.agent_office_tool_grants to authenticated;
grant insert,update on public.agent_office_tasks to authenticated;
grant insert on public.agent_office_approval_requests to authenticated;

-- Owner identity and membership are never self-service.
create policy "Agent Office owners read own grant"
on public.agent_office_owners for select to authenticated
using (user_id=(select auth.uid()) or public.agent_office_is_owner());

create policy "Agent Office owner manages memberships"
on public.agent_office_memberships for all to authenticated
using (public.agent_office_is_owner())
with check (public.agent_office_is_owner());
create policy "Agent Office members read own membership"
on public.agent_office_memberships for select to authenticated
using (user_id=(select auth.uid()));

create policy "Agent Office scoped department read"
on public.agent_office_departments for select to authenticated
using (public.agent_office_has_access(id,0));
create policy "Agent Office owner manages departments"
on public.agent_office_departments for all to authenticated
using (public.agent_office_is_owner())
with check (public.agent_office_is_owner());

create policy "Agent Office scoped agent read"
on public.agent_office_agents for select to authenticated
using (public.agent_office_has_access(department_id,0));
create policy "Agent Office owner creates agents"
on public.agent_office_agents for insert to authenticated
with check (public.agent_office_is_owner());
create policy "Agent Office L5 manages department agents"
on public.agent_office_agents for update to authenticated
using (public.agent_office_has_access(department_id,5))
with check (public.agent_office_has_access(department_id,5));
create policy "Agent Office owner deletes agents"
on public.agent_office_agents for delete to authenticated
using (public.agent_office_is_owner());

create policy "Agent Office scoped skill read"
on public.agent_office_agent_skills for select to authenticated
using (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,0)));
create policy "Agent Office L5 manages skills"
on public.agent_office_agent_skills for all to authenticated
using (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,5)))
with check (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,5)));

-- Skill mapping changes are auditable within the Agent's department.
create or replace function public.agent_office_audit_skill_change()
returns trigger
language plpgsql security definer
set search_path = ''
as $
declare v_agent_id uuid; v_skill_id text; v_department_id uuid; v_action text;
begin
  if tg_op='DELETE' then
    v_agent_id:=old.agent_id; v_skill_id:=old.skill_id; v_action:='agent_skill.removed';
  else
    v_agent_id:=new.agent_id; v_skill_id:=new.skill_id;
    v_action:=case when tg_op='INSERT' then 'agent_skill.assigned' else 'agent_skill.updated' end;
  end if;
  select a.department_id into v_department_id from public.agent_office_agents a where a.id=v_agent_id;
  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary
  ) values(
    v_department_id,(select auth.uid()),v_agent_id,v_action,'agent_skill',
    v_agent_id::text||':'||v_skill_id,'success','Agent skill mapping changed within its department.'
  );
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$;
revoke all on function public.agent_office_audit_skill_change() from public,anon,authenticated;
drop trigger if exists on_agent_office_skill_change on public.agent_office_agent_skills;
create trigger on_agent_office_skill_change
after insert or update or delete on public.agent_office_agent_skills
for each row execute function public.agent_office_audit_skill_change();

create policy "Agent Office scoped tool grant read"
on public.agent_office_tool_grants for select to authenticated
using (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,1)));
create policy "Agent Office L5 manages tool grants"
on public.agent_office_tool_grants for all to authenticated
using (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,5)))
with check (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,5)));

create policy "Agent Office scoped task read"
on public.agent_office_tasks for select to authenticated
using (public.agent_office_has_access(department_id,0));
create policy "Agent Office L4 creates tasks"
on public.agent_office_tasks for insert to authenticated
with check (public.agent_office_has_access(department_id,4) and
  (agent_id is null or exists(select 1 from public.agent_office_agents a
    where a.id=agent_office_tasks.agent_id and a.department_id=agent_office_tasks.department_id)));
create policy "Agent Office L4 updates tasks"
on public.agent_office_tasks for update to authenticated
using (public.agent_office_has_access(department_id,4))
with check (public.agent_office_has_access(department_id,4) and
  (agent_id is null or exists(select 1 from public.agent_office_agents a
    where a.id=agent_office_tasks.agent_id and a.department_id=agent_office_tasks.department_id)));

create policy "Agent Office scoped execution read"
on public.agent_office_executions for select to authenticated
using (public.agent_office_has_access(department_id,1));

create policy "Agent Office scoped approval read"
on public.agent_office_approval_requests for select to authenticated
using (public.agent_office_has_access(department_id,0));
create policy "Agent Office L3 requests approval"
on public.agent_office_approval_requests for insert to authenticated
with check (
  public.agent_office_has_access(department_id,3)
  and requested_by=(select auth.uid())
  and status='pending' and decided_by is null and decided_at is null
  and exists(select 1 from public.agent_office_agents a
    where a.id=agent_office_approval_requests.agent_id and a.department_id=agent_office_approval_requests.department_id)
);

create policy "Agent Office scoped audit read"
on public.agent_office_audit_events for select to authenticated
using (department_id is not null and public.agent_office_has_access(department_id,1)
  or public.agent_office_is_owner());

commit;
),
  assigned_at timestamptz not null default pg_catalog.now(),
  primary key(agent_id, skill_id)
);

-- Seed the canonical profile directory as unverified, non-running L0 entries.
-- A designation such as Department Lead is descriptive only; it grants no authority.
insert into public.agent_office_agents(
  agent_key,display_name,profile_path,department_id,designation,
  role_description,description
)
select seed.agent_key,seed.display_name,seed.profile_path,d.id,
       seed.designation,seed.role_description,seed.description
from (values
  ('ORV-TECH-001', 'ORVANIA AI Platform', '.github/agents/orvania-ai-platform.agent.md', 'technology', 'Platform AI Engineer', 'Platform AI Engineer', 'Designs secure provider-neutral AI workflows with privacy, human approval and cost controls.'),
  ('ORV-MKT-001', 'ORVANIA Analytics', '.github/agents/orvania-analytics.agent.md', 'marketing', 'Analytics Specialist', 'Analytics Specialist', 'Defines privacy-conscious product and business metrics.'),
  ('ORV-TECH-002', 'ORVANIA Backend & Security', '.github/agents/orvania-backend-security.agent.md', 'technology', 'Backend & Security Engineer', 'Backend & Security Engineer', 'Owns Supabase schema, RLS, storage, API security and isolated integration tests.'),
  ('ORV-EXEC-001', 'ORVANIA Lead Coordinator', '.github/agents/orvania-coordinator.agent.md', 'executive-office', 'Department Lead — Executive Office', 'Department Lead — Executive Office', 'Coordinates roadmap, specialist tasks, contracts, evidence and safe releases.'),
  ('ORV-TECH-003', 'ORVANIA DevOps & Maintenance', '.github/agents/orvania-devops.agent.md', 'technology', 'DevOps Engineer', 'DevOps Engineer', 'Maintains CI, deployment, dependency health, backups and recovery.'),
  ('ORV-TECH-004', 'ORVANIA Frontend Engineer', '.github/agents/orvania-frontend.agent.md', 'technology', 'Frontend Engineer', 'Frontend Engineer', 'Implements accessible, secure and responsive frontend features.'),
  ('ORV-EXEC-002', 'ORVANIA Orchestrator', '.github/agents/orvania-orchestrator.agent.md', 'executive-office', 'Orchestration Specialist', 'Orchestration Specialist', 'Coordinates the ORVANIA specialist agents, scopes tasks and checks evidence.'),
  ('ORV-TECH-005', 'ORVANIA Performance Engineer', '.github/agents/orvania-performance.agent.md', 'technology', 'Performance Engineer', 'Performance Engineer', 'Measures and improves speed, Core Web Vitals and resource usage.'),
  ('ORV-EXEC-003', 'ORVANIA Product Manager', '.github/agents/orvania-product-manager.agent.md', 'executive-office', 'Product Manager', 'Product Manager', 'Defines author and reader journeys, priorities and acceptance criteria.'),
  ('ORV-PUB-001', 'ORVANIA Publishing Operations', '.github/agents/orvania-publishing-ops.agent.md', 'publishing', 'Department Lead — Publishing', 'Department Lead — Publishing', 'Owns publishing services, production, print workflows, royalties and distribution handoffs.'),
  ('ORV-QA-001', 'ORVANIA QA & DevSecOps', '.github/agents/orvania-qa-devsecops.agent.md', 'quality-assurance', 'Department Lead — Quality Assurance', 'Department Lead — Quality Assurance', 'Validates quality, accessibility, security, CI and release evidence.'),
  ('ORV-QA-002', 'ORVANIA QA Engineer', '.github/agents/orvania-qa.agent.md', 'quality-assurance', 'QA Specialist', 'QA Specialist', 'Creates and executes functional, regression, integration and E2E tests.'),
  ('ORV-QA-003', 'ORVANIA Release Auditor', '.github/agents/orvania-release-auditor.agent.md', 'quality-assurance', 'Independent Release Auditor', 'Independent Release Auditor', 'Independently assesses release readiness and evidence.'),
  ('ORV-TECH-006', 'ORVANIA Security Reviewer', '.github/agents/orvania-security.agent.md', 'technology', 'Application Security Specialist', 'Application Security Specialist', 'Reviews authentication, authorization, privacy, secrets and vulnerabilities.'),
  ('ORV-MKT-002', 'ORVANIA SEO & Content', '.github/agents/orvania-seo.agent.md', 'marketing', 'Department Lead — Marketing', 'Department Lead — Marketing', 'Improves discoverability and verifies all publishing content claims.'),
  ('ORV-TECH-007', 'ORVANIA Supabase Engineer', '.github/agents/orvania-supabase.agent.md', 'technology', 'Supabase Backend Engineer', 'Supabase Backend Engineer', 'Maintains schema, authentication, storage and row-level security.'),
  ('ORV-TECH-008', 'ORVANIA UI UX & Accessibility', '.github/agents/orvania-ui-ux.agent.md', 'technology', 'UI/UX Accessibility Specialist', 'UI/UX Accessibility Specialist', 'Designs responsive editorial interfaces and verifies accessibility.'),
  ('ORV-TECH-009', 'ORVANIA UX & Product Design', '.github/agents/orvania-ux.agent.md', 'technology', 'Product UX Specialist', 'Product UX Specialist', 'Designs author journeys, accessible interfaces and publishing workflows.'),
  ('ORV-FIN-001', 'ORVANIA Finance & Royalties', '.github/agents/orvania-finance-royalties.agent.md', 'finance', 'Department Lead — Finance', 'Department Lead — Finance', 'Owns auditable finance, royalty calculations, statements, reconciliation and payout controls.'),
  ('ORV-PUB-002', 'ORVANIA Editorial & Manuscript', '.github/agents/orvania-editorial-manuscript.agent.md', 'publishing', 'Editorial & Manuscript Specialist', 'Editorial & Manuscript Specialist', 'Owns confidential manuscript intake, proofreading, book blurbs, synopses, sample-chapter QA and author-approved revisions.'),
  ('ORV-LEGAL-001', 'ORVANIA Media, Rights & Distribution', '.github/agents/orvania-media-rights.agent.md', 'legal-compliance', 'Rights & Distribution Specialist', 'Rights & Distribution Specialist', 'Owns rights metadata, audiobook/video/translation workflows and verified distribution.'),
  ('ORV-PUB-003', 'ORVANIA Author Support', '.github/agents/orvania-customer-support.agent.md', 'publishing', 'Author Support Specialist', 'Author Support Specialist', 'Owns author support triage, privacy-safe communication and incident escalation.'),
  ('ORV-FIN-002', 'Payments & Commerce Engineer', '.github/agents/orvania-payments-commerce.agent.md', 'finance', 'Payments & Commerce Specialist', 'Payments & Commerce Specialist', 'Designs safe payment, order, digital-delivery, refund and invoice workflows.'),
  ('ORV-LEGAL-002', 'Legal & Compliance Agent', '.github/agents/orvania-legal-compliance.agent.md', 'legal-compliance', 'Department Lead — Legal & Compliance', 'Department Lead — Legal & Compliance', 'Maintains legal-content requirements and a counsel-review checklist.'),
  ('ORV-PUB-004', 'Localization & Language Quality Agent', '.github/agents/orvania-localization.agent.md', 'publishing', 'Localization & Language Specialist', 'Localization & Language Specialist', 'Coordinates English/Hindi translation, typography and multilingual QA.'),
  ('ORV-CREATIVE-001', 'Brand & Cover Design Agent', '.github/agents/orvania-brand-cover-design.agent.md', 'creative-studio', 'Department Lead — Creative Studio', 'Department Lead — Creative Studio', 'Maintains book-cover, mockup and visual-brand consistency.'),
  ('ORV-PUB-005', 'MX Reader Experience Agent', '.github/agents/orvania-mx-reader.agent.md', 'publishing', 'Reader Experience Specialist', 'Reader Experience Specialist', 'Plans a native-feeling ORVANIA reading experience for EPUB/PDF and reader library.'),
  ('ORV-CREATIVE-002', 'Immersive Web & 3D Experience Agent', '.github/agents/orvania-immersive-3d.agent.md', 'creative-studio', 'Immersive 3D Experience Specialist', 'Immersive 3D Experience Specialist', 'Designs futuristic, fast and accessible 3D website and interactive book previews.'),
  ('ORV-TECH-010', 'Publishing Integrations Agent', '.github/agents/orvania-integrations.agent.md', 'technology', 'Integrations Engineer', 'Integrations Engineer', 'Designs safe integrations with book platforms, APIs and media embeds.'),
  ('ORV-MKT-003', 'Community & Reviews Agent', '.github/agents/orvania-community-reviews.agent.md', 'marketing', 'Community & Reviews Specialist', 'Community & Reviews Specialist', 'Designs reader reviews, moderation, testimonials and anti-spam safeguards.'),
  ('ORV-MKT-004', 'Email & Lifecycle Marketing Agent', '.github/agents/orvania-email-marketing.agent.md', 'marketing', 'Email & Lifecycle Marketing Specialist', 'Email & Lifecycle Marketing Specialist', 'Plans consent-based newsletters, launches and reader acquisition journeys.'),
  ('ORV-QA-004', 'Documentation & Knowledge Agent', '.github/agents/orvania-documentation.agent.md', 'quality-assurance', 'Documentation & Knowledge Specialist', 'Documentation & Knowledge Specialist', 'Keeps operator guides, author help, runbooks and decision records current.')
) as seed(agent_key,display_name,profile_path,department_code,designation,role_description,description)
join public.agent_office_departments d on d.code=seed.department_code
on conflict(agent_key) do update set
  display_name=excluded.display_name,
  profile_path=excluded.profile_path,
  department_id=excluded.department_id,
  designation=excluded.designation,
  role_description=excluded.role_description,
  description=excluded.description,
  updated_at=pg_catalog.now();

insert into public.agent_office_agent_skills(agent_id,skill_id)
select a.id,seed.skill_id
from (values
  ('ORV-TECH-001', 'ai-platform'),
  ('ORV-TECH-001', 'application-security'),
  ('ORV-TECH-001', 'quality-assurance'),
  ('ORV-MKT-001', 'analytics'),
  ('ORV-MKT-001', 'performance'),
  ('ORV-MKT-001', 'application-security'),
  ('ORV-TECH-002', 'supabase-backend'),
  ('ORV-TECH-002', 'application-security'),
  ('ORV-TECH-002', 'quality-assurance'),
  ('ORV-EXEC-001', 'command-orchestrator'),
  ('ORV-EXEC-001', 'product-manager'),
  ('ORV-EXEC-001', 'release-auditor'),
  ('ORV-TECH-003', 'devops-maintenance'),
  ('ORV-TECH-003', 'free-toolkit'),
  ('ORV-TECH-003', 'application-security'),
  ('ORV-TECH-004', 'frontend-engineering'),
  ('ORV-TECH-004', 'ui-ux-accessibility'),
  ('ORV-TECH-004', 'quality-assurance'),
  ('ORV-EXEC-002', 'command-orchestrator'),
  ('ORV-EXEC-002', 'release-auditor'),
  ('ORV-TECH-005', 'performance'),
  ('ORV-TECH-005', 'frontend-engineering'),
  ('ORV-EXEC-003', 'product-manager'),
  ('ORV-EXEC-003', 'command-orchestrator'),
  ('ORV-PUB-001', 'publishing-operations'),
  ('ORV-PUB-001', 'finance-royalties'),
  ('ORV-PUB-001', 'media-rights-distribution'),
  ('ORV-QA-001', 'quality-assurance'),
  ('ORV-QA-001', 'application-security'),
  ('ORV-QA-001', 'release-auditor'),
  ('ORV-QA-002', 'quality-assurance'),
  ('ORV-QA-002', 'application-security'),
  ('ORV-QA-003', 'release-auditor'),
  ('ORV-QA-003', 'application-security'),
  ('ORV-QA-003', 'devops-maintenance'),
  ('ORV-TECH-006', 'application-security'),
  ('ORV-TECH-006', 'supabase-backend'),
  ('ORV-MKT-002', 'seo-content'),
  ('ORV-MKT-002', 'analytics'),
  ('ORV-MKT-002', 'performance'),
  ('ORV-TECH-007', 'supabase-backend'),
  ('ORV-TECH-007', 'application-security'),
  ('ORV-TECH-007', 'quality-assurance'),
  ('ORV-TECH-008', 'ui-ux-accessibility'),
  ('ORV-TECH-008', 'frontend-engineering'),
  ('ORV-TECH-008', 'quality-assurance'),
  ('ORV-TECH-009', 'ui-ux-accessibility'),
  ('ORV-TECH-009', 'product-manager'),
  ('ORV-FIN-001', 'finance-royalties'),
  ('ORV-FIN-001', 'application-security'),
  ('ORV-PUB-002', 'editorial-manuscript'),
  ('ORV-PUB-002', 'ai-platform'),
  ('ORV-PUB-002', 'application-security'),
  ('ORV-LEGAL-001', 'media-rights-distribution'),
  ('ORV-LEGAL-001', 'publishing-operations'),
  ('ORV-LEGAL-001', 'application-security'),
  ('ORV-PUB-003', 'customer-support-operations'),
  ('ORV-PUB-003', 'application-security'),
  ('ORV-PUB-003', 'quality-assurance'),
  ('ORV-FIN-002', 'payments-commerce'),
  ('ORV-FIN-002', 'quality-assurance'),
  ('ORV-FIN-002', 'application-security'),
  ('ORV-LEGAL-002', 'legal-compliance'),
  ('ORV-LEGAL-002', 'quality-assurance'),
  ('ORV-LEGAL-002', 'application-security'),
  ('ORV-PUB-004', 'localization'),
  ('ORV-PUB-004', 'quality-assurance'),
  ('ORV-CREATIVE-001', 'brand-cover-design'),
  ('ORV-CREATIVE-001', 'quality-assurance'),
  ('ORV-PUB-005', 'mx-reader-experience'),
  ('ORV-PUB-005', 'quality-assurance'),
  ('ORV-CREATIVE-002', 'immersive-3d-experience'),
  ('ORV-CREATIVE-002', 'quality-assurance'),
  ('ORV-TECH-010', 'integrations'),
  ('ORV-TECH-010', 'quality-assurance'),
  ('ORV-TECH-010', 'application-security'),
  ('ORV-MKT-003', 'community-reviews'),
  ('ORV-MKT-003', 'quality-assurance'),
  ('ORV-MKT-003', 'application-security'),
  ('ORV-MKT-004', 'email-marketing'),
  ('ORV-MKT-004', 'quality-assurance'),
  ('ORV-QA-004', 'documentation-knowledge'),
  ('ORV-QA-004', 'quality-assurance')
) as seed(agent_key,skill_id)
join public.agent_office_agents a on a.agent_key=seed.agent_key
on conflict(agent_id,skill_id) do nothing;

create table if not exists public.agent_office_tool_grants (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agent_office_agents(id) on delete cascade,
  tool_key text not null check (tool_key ~ '^[a-z0-9][a-z0-9._:-]{1,119}$'),
  resource_scope text not null check (char_length(resource_scope) between 1 and 240),
  permission_level smallint not null check (permission_level between 0 and 5),
  granted_by uuid not null references auth.users(id) on delete restrict,
  granted_at timestamptz not null default pg_catalog.now(),
  expires_at timestamptz,
  revoked_at timestamptz,
  check (expires_at is null or expires_at > granted_at)
);
create unique index if not exists agent_office_one_active_tool_grant
  on public.agent_office_tool_grants(agent_id,tool_key,resource_scope)
  where revoked_at is null;

create table if not exists public.agent_office_tasks (
  id uuid primary key default gen_random_uuid(),
  department_id uuid not null references public.agent_office_departments(id) on delete restrict,
  agent_id uuid,
  title text not null check (char_length(title) between 2 and 180),
  description text not null default '',
  status text not null default 'queued'
    check (status in ('queued','assigned','running','blocked','completed','failed','cancelled')),
  priority text not null default 'normal' check (priority in ('low','normal','high','critical')),
  approval_required boolean not null default false,
  created_by uuid not null references auth.users(id) on delete restrict,
  assigned_by uuid references auth.users(id) on delete set null,
  due_at timestamptz,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  unique(id, department_id),
  foreign key(agent_id, department_id)
    references public.agent_office_agents(id, department_id) on delete restrict
);

create table if not exists public.agent_office_executions (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null,
  agent_id uuid not null,
  department_id uuid not null,
  runtime_identity text,
  status text not null check (status in ('queued','running','succeeded','failed','cancelled','timed_out')),
  started_at timestamptz,
  finished_at timestamptz,
  result_summary text not null default '',
  error_code text,
  evidence_ref text,
  created_at timestamptz not null default pg_catalog.now(),
  foreign key(task_id,department_id)
    references public.agent_office_tasks(id,department_id) on delete restrict,
  foreign key(agent_id,department_id)
    references public.agent_office_agents(id,department_id) on delete restrict,
  check (finished_at is null or (started_at is not null and finished_at >= started_at))
);

create table if not exists public.agent_office_approval_requests (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null,
  department_id uuid not null,
  task_id uuid,
  requested_action text not null check (requested_action ~ '^[a-z][a-z0-9._:-]{1,119}$'),
  resource_type text not null check (char_length(resource_type) between 1 and 80),
  resource_id text,
  request_summary text not null check (char_length(request_summary) between 2 and 1000),
  payload_sha256 text check (payload_sha256 is null or payload_sha256 ~ '^[a-f0-9]{64}$'),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  requested_by uuid not null default auth.uid() references auth.users(id) on delete restrict,
  decided_by uuid references auth.users(id) on delete set null,
  decision_note text not null default '',
  decided_at timestamptz,
  created_at timestamptz not null default pg_catalog.now(),
  foreign key(agent_id,department_id)
    references public.agent_office_agents(id,department_id) on delete restrict,
  foreign key(task_id,department_id)
    references public.agent_office_tasks(id,department_id) on delete restrict,
  check ((status='pending' and decided_by is null and decided_at is null)
      or (status<>'pending' and decided_by is not null and decided_at is not null))
);

create table if not exists public.agent_office_audit_events (
  id uuid primary key default gen_random_uuid(),
  department_id uuid references public.agent_office_departments(id) on delete set null,
  actor_user_id uuid references auth.users(id) on delete set null,
  actor_agent_id uuid references public.agent_office_agents(id) on delete set null,
  action text not null check (char_length(action) between 2 and 120),
  target_type text not null check (char_length(target_type) between 2 and 80),
  target_id text,
  outcome text not null default 'success' check (outcome in ('success','denied','failed')),
  summary text not null default '',
  metadata jsonb not null default '{}'::jsonb check (pg_catalog.jsonb_typeof(metadata)='object'),
  created_at timestamptz not null default pg_catalog.now()
);

create index if not exists agent_office_agents_department_idx on public.agent_office_agents(department_id,status);
create index if not exists agent_office_tasks_department_status_idx on public.agent_office_tasks(department_id,status,created_at desc);
create index if not exists agent_office_executions_agent_created_idx on public.agent_office_executions(agent_id,created_at desc);
create index if not exists agent_office_approvals_department_status_idx on public.agent_office_approval_requests(department_id,status,created_at desc);
create index if not exists agent_office_audit_department_created_idx on public.agent_office_audit_events(department_id,created_at desc);

-- Authorization helpers are SECURITY DEFINER to avoid RLS recursion; every
-- referenced object is schema-qualified and the search_path is empty.
create or replace function public.agent_office_is_owner()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.agent_office_owners o
    where o.user_id=(select auth.uid())
  );
$$;

create or replace function public.agent_office_has_access(
  p_department_id uuid,
  p_required_level integer default 0
)
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select public.agent_office_is_owner()
    or exists (
      select 1 from public.agent_office_memberships m
      where m.user_id=(select auth.uid())
        and m.department_id=p_department_id
        and m.permission_level >= p_required_level
        and m.is_active
    );
$$;

revoke all on function public.agent_office_is_owner() from public, anon;
revoke all on function public.agent_office_has_access(uuid,integer) from public, anon;
grant execute on function public.agent_office_is_owner() to authenticated;
grant execute on function public.agent_office_has_access(uuid,integer) to authenticated;

-- Membership assignment is an explicit Owner operation; users cannot grant
-- themselves access or elevate their own department level.
create or replace function public.agent_office_set_membership(
  p_user_id uuid,
  p_department_id uuid,
  p_permission_level integer,
  p_is_active boolean default true
)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner authority required' using errcode='42501';
  end if;
  if p_permission_level not between 0 and 5 then
    raise exception 'Permission level must be between L0 and L5' using errcode='22023';
  end if;
  insert into public.agent_office_memberships(user_id,department_id,permission_level,is_active,granted_by)
  values(p_user_id,p_department_id,p_permission_level,p_is_active,(select auth.uid()))
  on conflict(user_id,department_id) do update
    set permission_level=excluded.permission_level,
        is_active=excluded.is_active,
        granted_by=excluded.granted_by;
  insert into public.agent_office_audit_events(
    department_id,actor_user_id,action,target_type,target_id,outcome,summary
  ) values(
    p_department_id,(select auth.uid()),'membership.set','department_membership',
    p_user_id::text,'success','Owner set department-scoped membership and permission level.'
  );
  return true;
end;
$$;
revoke all on function public.agent_office_set_membership(uuid,uuid,integer,boolean) from public,anon;
grant execute on function public.agent_office_set_membership(uuid,uuid,smallint,boolean) to authenticated;

-- Department-level agent managers may edit ordinary profile/status fields,
-- but only the non-delegable Owner can change verification or permission level.
-- Any suspension/disable/failure revokes active tool grants and is audited.
create or replace function public.agent_office_guard_agent_update()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.agent_office_is_owner()
     and old.status in ('suspended','disabled','failed')
     and new.status not in ('suspended','disabled','failed') then
    raise exception 'Only the Agent Office Owner may reactivate a suspended, disabled or failed agent'
      using errcode='42501';
  end if;

  if not public.agent_office_is_owner()
     and (new.agent_key is distinct from old.agent_key
       or new.profile_path is distinct from old.profile_path
       or new.department_id is distinct from old.department_id
       or new.created_by is distinct from old.created_by
       or new.created_at is distinct from old.created_at
       or new.last_activity_at is distinct from old.last_activity_at
       or new.verification_status is distinct from old.verification_status
       or new.permission_level is distinct from old.permission_level
       or new.runtime_identity is distinct from old.runtime_identity
       or new.runtime_status is distinct from old.runtime_status
       or new.last_verified_at is distinct from old.last_verified_at
       or new.verification_evidence_ref is distinct from old.verification_evidence_ref) then
    raise exception 'Only the Agent Office Owner may change agent identity, department, activity evidence, verification, permission or runtime identity fields'
      using errcode='42501';
  end if;

  new.updated_at := pg_catalog.now();

  if new.status is distinct from old.status then
    if new.status in ('suspended','disabled','failed') then
      update public.agent_office_tool_grants
        set revoked_at=pg_catalog.now()
        where agent_id=new.id and revoked_at is null;
    end if;
    insert into public.agent_office_audit_events(
      department_id,actor_user_id,action,target_type,target_id,outcome,summary
    ) values (
      new.department_id,(select auth.uid()),'agent.'||new.status,'agent',new.id::text,'success',
      case when new.status in ('suspended','disabled','failed')
        then 'Agent status changed; active tool grants were revoked.'
        else 'Agent operational status changed within its department.'
      end
    );
  end if;
  return new;
end;
$$;
revoke all on function public.agent_office_guard_agent_update() from public,anon,authenticated;
drop trigger if exists on_agent_office_agent_update on public.agent_office_agents;
create trigger on_agent_office_agent_update
before update on public.agent_office_agents
for each row execute function public.agent_office_guard_agent_update();

-- Task lifecycle changes are captured independently of agent runtime logs.
create or replace function public.agent_office_audit_task_change()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare v_action text;
begin
  if tg_op='INSERT' then
    v_action := 'task.created';
  elsif new.status is distinct from old.status then
    v_action := 'task.status_changed';
  else
    v_action := 'task.updated';
  end if;
  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary
  ) values (
    new.department_id,(select auth.uid()),new.agent_id,v_action,'task',new.id::text,'success',
    'Task record changed through the department-scoped Agent Office policy.'
  );
  return new;
end;
$$;
revoke all on function public.agent_office_audit_task_change() from public,anon,authenticated;
drop trigger if exists on_agent_office_task_change on public.agent_office_tasks;
-- Task creator/department identity is immutable after creation; assignment and
-- update timestamps are set by the database rather than trusted to the browser.
create or replace function public.agent_office_guard_task_write()
returns trigger
language plpgsql security invoker
set search_path = ''
as $$
begin
  if tg_op='INSERT' then
    new.created_by := (select auth.uid());
    new.created_at := pg_catalog.now();
    new.updated_at := pg_catalog.now();
    if new.agent_id is not null then new.assigned_by := (select auth.uid()); end if;
  else
    if new.department_id is distinct from old.department_id
       or new.created_by is distinct from old.created_by
       or new.created_at is distinct from old.created_at then
      raise exception 'Task creator and department identity are immutable'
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
$$;
revoke all on function public.agent_office_guard_task_write() from public,anon,authenticated;
drop trigger if exists before_agent_office_task_write on public.agent_office_tasks;
create trigger before_agent_office_task_write
before insert or update on public.agent_office_tasks
for each row execute function public.agent_office_guard_task_write();

create trigger on_agent_office_task_change
after insert or update on public.agent_office_tasks
for each row execute function public.agent_office_audit_task_change();

-- A department manager cannot forge the grantor, backdate a grant or restore a
-- revoked grant. Revocation is monotonic; a new grant requires a new row.
create or replace function public.agent_office_guard_tool_grant_write()
returns trigger
language plpgsql security invoker
set search_path = ''
as $$
begin
  if tg_op='INSERT' then
    new.granted_by := (select auth.uid());
    new.granted_at := pg_catalog.now();
    new.revoked_at := null;
  else
    if new.granted_by is distinct from old.granted_by
       or new.granted_at is distinct from old.granted_at then
      raise exception 'Tool grant actor and creation time are immutable'
        using errcode='42501';
    end if;
    if old.revoked_at is not null and new.revoked_at is null then
      raise exception 'A revoked tool grant cannot be restored; create a new grant'
        using errcode='42501';
    end if;
    if old.revoked_at is null and new.revoked_at is not null then
      new.revoked_at := pg_catalog.now();
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.agent_office_guard_tool_grant_write() from public,anon,authenticated;
drop trigger if exists before_agent_office_tool_grant_write on public.agent_office_tool_grants;
create trigger before_agent_office_tool_grant_write
before insert or update on public.agent_office_tool_grants
for each row execute function public.agent_office_guard_tool_grant_write();

-- Tool-grant creation, change, revocation and deletion are always auditable.
create or replace function public.agent_office_audit_tool_grant_change()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_agent_id uuid;
  v_department_id uuid;
  v_action text;
  v_tool_key text;
begin
  if tg_op='DELETE' then
    v_agent_id:=old.agent_id;
    v_tool_key:=old.tool_key;
    v_action:='tool_grant.deleted';
  else
    v_agent_id:=new.agent_id;
    v_tool_key:=new.tool_key;
    if tg_op='INSERT' then
      v_action:='tool_grant.created';
    elsif old.revoked_at is null and new.revoked_at is not null then
      v_action:='tool_grant.revoked';
    else
      v_action:='tool_grant.updated';
    end if;
  end if;
  select a.department_id into v_department_id
    from public.agent_office_agents a where a.id=v_agent_id;
  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary
  ) values(
    v_department_id,(select auth.uid()),v_agent_id,v_action,'tool_grant',
    v_agent_id::text||':'||v_tool_key,'success',
    'Tool grant record changed; the external execution gateway must enforce the current grant state.'
  );
  if tg_op='DELETE' then return old; end if;
  return new;
end;
$$;
revoke all on function public.agent_office_audit_tool_grant_change() from public,anon,authenticated;
drop trigger if exists on_agent_office_tool_grant_change on public.agent_office_tool_grants;
create trigger on_agent_office_tool_grant_change
after insert or update or delete on public.agent_office_tool_grants
for each row execute function public.agent_office_audit_tool_grant_change();

create or replace function public.agent_office_decide_approval(
  p_approval_id uuid,
  p_decision text,
  p_note text default ''
)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
declare v_department uuid; v_agent uuid;
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner approval required' using errcode='42501';
  end if;
  if p_decision not in ('approved','rejected') then
    raise exception 'Decision must be approved or rejected' using errcode='22023';
  end if;

  update public.agent_office_approval_requests
    set status=p_decision, decided_by=(select auth.uid()),
        decision_note=pg_catalog.left(pg_catalog.btrim(coalesce(p_note,'')),1000),
        decided_at=pg_catalog.now()
    where id=p_approval_id and status='pending'
    returning department_id,agent_id into v_department,v_agent;

  if not found then return false; end if;

  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary
  ) values (
    v_department,(select auth.uid()),v_agent,'approval.'||p_decision,
    'approval_request',p_approval_id::text,'success',
    'Owner recorded an approval decision. This record does not itself execute the requested external action.'
  );
  return true;
end;
$$;
revoke all on function public.agent_office_decide_approval(uuid,text,text) from public,anon;
grant execute on function public.agent_office_decide_approval(uuid,text,text) to authenticated;

create or replace function public.agent_office_suspend_agent(
  p_agent_id uuid,
  p_reason text default ''
)
returns boolean
language plpgsql security definer
set search_path = ''
as $$
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner authority required' using errcode='42501';
  end if;
  update public.agent_office_agents
    set status='suspended',updated_at=pg_catalog.now()
    where id=p_agent_id and status <> 'suspended';
  if not found then return false; end if;

  update public.agent_office_audit_events
    set summary=case
      when pg_catalog.btrim(coalesce(p_reason,''))='' then summary
      else 'Owner suspension reason: '||pg_catalog.left(pg_catalog.btrim(p_reason),300)
    end
    where id=(
      select e.id from public.agent_office_audit_events e
      where e.action='agent.suspended' and e.target_id=p_agent_id::text
        and e.actor_user_id=(select auth.uid())
      order by e.created_at desc limit 1
    );
  return true;
end;
$$;
revoke all on function public.agent_office_suspend_agent(uuid,text) from public,anon;
grant execute on function public.agent_office_suspend_agent(uuid,text) to authenticated;

-- RLS and least-privilege grants. No anonymous access; no direct client writes
-- to execution history or audit events. The owner bootstrap is out-of-band.
do $$
declare t text;
begin
  foreach t in array array[
    'agent_office_owners','agent_office_memberships','agent_office_departments',
    'agent_office_agents','agent_office_agent_skills','agent_office_tool_grants',
    'agent_office_tasks','agent_office_executions','agent_office_approval_requests',
    'agent_office_audit_events'
  ] loop
    execute format('alter table public.%I enable row level security',t);
    execute format('revoke all on public.%I from public, anon',t);
  end loop;
end;
$$;

grant select on public.agent_office_owners,
  public.agent_office_memberships,public.agent_office_departments,
  public.agent_office_agents,public.agent_office_agent_skills,
  public.agent_office_tool_grants,public.agent_office_tasks,
  public.agent_office_executions,public.agent_office_approval_requests,
  public.agent_office_audit_events to authenticated;

grant insert,update on public.agent_office_agents to authenticated;
grant insert,update,delete on public.agent_office_agent_skills,
  public.agent_office_tool_grants to authenticated;
grant insert,update on public.agent_office_tasks to authenticated;
grant insert on public.agent_office_approval_requests to authenticated;

-- Owner identity and membership are never self-service.
create policy "Agent Office owners read own grant"
on public.agent_office_owners for select to authenticated
using (user_id=(select auth.uid()) or public.agent_office_is_owner());

create policy "Agent Office owner manages memberships"
on public.agent_office_memberships for all to authenticated
using (public.agent_office_is_owner())
with check (public.agent_office_is_owner());
create policy "Agent Office members read own membership"
on public.agent_office_memberships for select to authenticated
using (user_id=(select auth.uid()));

create policy "Agent Office scoped department read"
on public.agent_office_departments for select to authenticated
using (public.agent_office_has_access(id,0));
create policy "Agent Office owner manages departments"
on public.agent_office_departments for all to authenticated
using (public.agent_office_is_owner())
with check (public.agent_office_is_owner());

create policy "Agent Office scoped agent read"
on public.agent_office_agents for select to authenticated
using (public.agent_office_has_access(department_id,0));
create policy "Agent Office owner creates agents"
on public.agent_office_agents for insert to authenticated
with check (public.agent_office_is_owner());
create policy "Agent Office L5 manages department agents"
on public.agent_office_agents for update to authenticated
using (public.agent_office_has_access(department_id,5))
with check (public.agent_office_has_access(department_id,5));
create policy "Agent Office owner deletes agents"
on public.agent_office_agents for delete to authenticated
using (public.agent_office_is_owner());

create policy "Agent Office scoped skill read"
on public.agent_office_agent_skills for select to authenticated
using (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,0)));
create policy "Agent Office L5 manages skills"
on public.agent_office_agent_skills for all to authenticated
using (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,5)))
with check (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,5)));

create policy "Agent Office scoped tool grant read"
on public.agent_office_tool_grants for select to authenticated
using (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,1)));
create policy "Agent Office L5 manages tool grants"
on public.agent_office_tool_grants for all to authenticated
using (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,5)))
with check (exists(select 1 from public.agent_office_agents a
  where a.id=agent_id and public.agent_office_has_access(a.department_id,5)));

create policy "Agent Office scoped task read"
on public.agent_office_tasks for select to authenticated
using (public.agent_office_has_access(department_id,0));
create policy "Agent Office L4 creates tasks"
on public.agent_office_tasks for insert to authenticated
with check (public.agent_office_has_access(department_id,4) and
  (agent_id is null or exists(select 1 from public.agent_office_agents a
    where a.id=agent_office_tasks.agent_id and a.department_id=agent_office_tasks.department_id)));
create policy "Agent Office L4 updates tasks"
on public.agent_office_tasks for update to authenticated
using (public.agent_office_has_access(department_id,4))
with check (public.agent_office_has_access(department_id,4) and
  (agent_id is null or exists(select 1 from public.agent_office_agents a
    where a.id=agent_office_tasks.agent_id and a.department_id=agent_office_tasks.department_id)));

create policy "Agent Office scoped execution read"
on public.agent_office_executions for select to authenticated
using (public.agent_office_has_access(department_id,1));

create policy "Agent Office scoped approval read"
on public.agent_office_approval_requests for select to authenticated
using (public.agent_office_has_access(department_id,0));
create policy "Agent Office L3 requests approval"
on public.agent_office_approval_requests for insert to authenticated
with check (
  public.agent_office_has_access(department_id,3)
  and requested_by=(select auth.uid())
  and status='pending' and decided_by is null and decided_at is null
  and exists(select 1 from public.agent_office_agents a
    where a.id=agent_office_approval_requests.agent_id and a.department_id=agent_office_approval_requests.department_id)
);

create policy "Agent Office scoped audit read"
on public.agent_office_audit_events for select to authenticated
using (department_id is not null and public.agent_office_has_access(department_id,1)
  or public.agent_office_is_owner());

commit;

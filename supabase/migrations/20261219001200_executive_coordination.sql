-- ORVANIA Executive Office coordination records and department-scoped handoffs.
-- Owner-authored planning only in this slice. Agent runtime writes remain disabled until
-- a verified signed-runtime bridge is implemented and independently tested.

begin;

create table if not exists public.agent_office_coordination_capabilities (
  agent_id uuid primary key references public.agent_office_agents(id) on delete restrict,
  is_enabled boolean not null default false,
  granted_by uuid references auth.users(id) on delete set null,
  granted_at timestamptz,
  revoked_at timestamptz,
  check (
    (is_enabled and granted_by is not null and granted_at is not null and revoked_at is null)
    or
    (not is_enabled and revoked_at is not null)
    or
    (not is_enabled and granted_by is null and granted_at is null and revoked_at is null)
  )
);

create table if not exists public.agent_office_coordination_plans (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 3 and 180),
  objective text not null check (char_length(btrim(objective)) between 3 and 2000),
  priority text not null default 'normal' check (priority in ('low','normal','high','critical')),
  status text not null default 'draft'
    check (status in ('draft','active','completed','cancelled')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

create table if not exists public.agent_office_work_packages (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.agent_office_coordination_plans(id) on delete restrict,
  department_id uuid not null references public.agent_office_departments(id) on delete restrict,
  title text not null check (char_length(btrim(title)) between 3 and 180),
  scope_summary text not null check (char_length(btrim(scope_summary)) between 3 and 2000),
  acceptance_criteria text not null check (char_length(btrim(acceptance_criteria)) between 3 and 2000),
  priority text not null default 'normal' check (priority in ('low','normal','high','critical')),
  status text not null default 'proposed'
    check (status in ('proposed','accepted','declined','needs_information','cancelled')),
  created_by uuid not null references auth.users(id) on delete restrict,
  responded_by uuid references auth.users(id) on delete set null,
  response_note text not null default '',
  responded_at timestamptz,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  check (
    (status in ('proposed','cancelled') and responded_by is null and responded_at is null)
    or
    (status in ('accepted','declined','needs_information') and responded_by is not null and responded_at is not null)
  )
);

create table if not exists public.agent_office_work_package_dependencies (
  id uuid primary key default gen_random_uuid(),
  work_package_id uuid not null references public.agent_office_work_packages(id) on delete restrict,
  depends_on_work_package_id uuid not null references public.agent_office_work_packages(id) on delete restrict,
  dependency_type text not null check (dependency_type in ('blocks','depends_on','informs','qa_review_of')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default pg_catalog.now(),
  check (work_package_id <> depends_on_work_package_id),
  unique(work_package_id,depends_on_work_package_id,dependency_type)
);

create table if not exists public.agent_office_handoff_events (
  id uuid primary key default gen_random_uuid(),
  work_package_id uuid not null references public.agent_office_work_packages(id) on delete restrict,
  department_id uuid not null references public.agent_office_departments(id) on delete restrict,
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('proposed','accepted','declined','needs_information','cancelled')),
  note text not null default '',
  created_at timestamptz not null default pg_catalog.now()
);

create index if not exists agent_office_coordination_plans_created_idx
  on public.agent_office_coordination_plans(created_at desc);
create index if not exists agent_office_work_packages_department_status_idx
  on public.agent_office_work_packages(department_id,status,created_at desc);
create index if not exists agent_office_work_package_dependencies_source_idx
  on public.agent_office_work_package_dependencies(work_package_id);
create index if not exists agent_office_handoff_events_package_created_idx
  on public.agent_office_handoff_events(work_package_id,created_at desc);

alter table public.agent_office_coordination_capabilities enable row level security;
alter table public.agent_office_coordination_plans enable row level security;
alter table public.agent_office_work_packages enable row level security;
alter table public.agent_office_work_package_dependencies enable row level security;
alter table public.agent_office_handoff_events enable row level security;

revoke all on public.agent_office_coordination_capabilities,
  public.agent_office_coordination_plans,
  public.agent_office_work_packages,
  public.agent_office_work_package_dependencies,
  public.agent_office_handoff_events from public,anon,authenticated;

grant select on public.agent_office_coordination_capabilities,
  public.agent_office_coordination_plans,
  public.agent_office_work_packages,
  public.agent_office_work_package_dependencies,
  public.agent_office_handoff_events to authenticated;

drop policy if exists agent_office_coordination_capabilities_owner_read
  on public.agent_office_coordination_capabilities;
create policy agent_office_coordination_capabilities_owner_read
  on public.agent_office_coordination_capabilities for select to authenticated
  using (public.agent_office_is_owner());

drop policy if exists agent_office_coordination_plans_owner_read
  on public.agent_office_coordination_plans;
create policy agent_office_coordination_plans_owner_read
  on public.agent_office_coordination_plans for select to authenticated
  using (public.agent_office_is_owner());

drop policy if exists agent_office_work_packages_scoped_read
  on public.agent_office_work_packages;
create policy agent_office_work_packages_scoped_read
  on public.agent_office_work_packages for select to authenticated
  using (public.agent_office_is_owner() or public.agent_office_has_access(department_id,0));

drop policy if exists agent_office_dependencies_owner_read
  on public.agent_office_work_package_dependencies;
create policy agent_office_dependencies_owner_read
  on public.agent_office_work_package_dependencies for select to authenticated
  using (public.agent_office_is_owner());

drop policy if exists agent_office_handoff_events_scoped_read
  on public.agent_office_handoff_events;
create policy agent_office_handoff_events_scoped_read
  on public.agent_office_handoff_events for select to authenticated
  using (public.agent_office_is_owner() or public.agent_office_has_access(department_id,0));

create or replace function public.agent_office_set_coordination_capability(
  p_agent_id uuid,
  p_enabled boolean
)
returns boolean
language plpgsql security definer
set search_path = ''
as $fn$
declare v_department_id uuid;
begin
  if not public.agent_office_is_owner() then
    raise exception 'Only the Agent Office Owner may grant Executive coordination capability'
      using errcode='42501';
  end if;
  if p_enabled is null then
    raise exception 'Capability state is required' using errcode='22023';
  end if;
  select department_id into v_department_id
    from public.agent_office_agents
    where id=p_agent_id and department_id=(
      select id from public.agent_office_departments where code='executive-office'
    );
  if not found then
    raise exception 'Only a canonical Executive Office Agent may receive this capability'
      using errcode='22023';
  end if;

  insert into public.agent_office_coordination_capabilities(
    agent_id,is_enabled,granted_by,granted_at,revoked_at
  ) values (
    p_agent_id,p_enabled,
    case when p_enabled then (select auth.uid()) else null end,
    case when p_enabled then pg_catalog.now() else null end,
    case when p_enabled then null else pg_catalog.now() end
  )
  on conflict(agent_id) do update set
    is_enabled=excluded.is_enabled,
    granted_by=case when excluded.is_enabled then excluded.granted_by else public.agent_office_coordination_capabilities.granted_by end,
    granted_at=case when excluded.is_enabled then excluded.granted_at else public.agent_office_coordination_capabilities.granted_at end,
    revoked_at=excluded.revoked_at;

  insert into public.agent_office_audit_events(
    department_id,actor_user_id,action,target_type,target_id,outcome,summary,metadata
  ) values (
    v_department_id,(select auth.uid()),
    case when p_enabled then 'coordination.capability_granted' else 'coordination.capability_revoked' end,
    'agent',p_agent_id::text,'success',
    case when p_enabled then 'Owner granted coordination capability metadata; runtime execution remains disabled until signed-runtime integration.' else 'Owner revoked Executive coordination capability metadata.' end,
    pg_catalog.jsonb_build_object('agent_id',p_agent_id,'enabled',p_enabled)
  );
  return true;
end;
$fn$;

create or replace function public.agent_office_create_coordination_plan(
  p_title text,
  p_objective text,
  p_priority text default 'normal'
)
returns uuid
language plpgsql security definer
set search_path = ''
as $fn$
declare v_id uuid;
begin
  if not public.agent_office_is_owner() then
    raise exception 'Owner authority required to create a company coordination plan'
      using errcode='42501';
  end if;
  if p_title is null or char_length(btrim(p_title)) not between 3 and 180
    or p_objective is null or char_length(btrim(p_objective)) not between 3 and 2000
    or p_priority not in ('low','normal','high','critical') then
    raise exception 'Coordination plan fields are invalid' using errcode='22023';
  end if;
  insert into public.agent_office_coordination_plans(title,objective,priority,created_by)
  values(btrim(p_title),btrim(p_objective),p_priority,(select auth.uid()))
  returning id into v_id;
  insert into public.agent_office_audit_events(
    actor_user_id,action,target_type,target_id,outcome,summary
  ) values (
    (select auth.uid()),'coordination.plan_created','coordination_plan',v_id::text,
    'success','Owner created a company-level coordination plan.'
  );
  return v_id;
end;
$fn$;

create or replace function public.agent_office_create_work_package(
  p_plan_id uuid,
  p_department_id uuid,
  p_title text,
  p_scope_summary text,
  p_acceptance_criteria text
)
returns uuid
language plpgsql security definer
set search_path = ''
as $fn$
declare v_id uuid;
begin
  if not public.agent_office_is_owner() then
    raise exception 'Owner authority required to issue a department work package'
      using errcode='42501';
  end if;
  if p_title is null or char_length(btrim(p_title)) not between 3 and 180
    or p_scope_summary is null or char_length(btrim(p_scope_summary)) not between 3 and 2000
    or p_acceptance_criteria is null or char_length(btrim(p_acceptance_criteria)) not between 3 and 2000 then
    raise exception 'Work package fields are invalid' using errcode='22023';
  end if;
  if not exists(select 1 from public.agent_office_coordination_plans
    where id=p_plan_id and status in ('draft','active')) then
    raise exception 'Coordination plan is missing or inactive' using errcode='22023';
  end if;
  if not exists(select 1 from public.agent_office_departments
    where id=p_department_id and is_active) then
    raise exception 'Department is missing or inactive' using errcode='22023';
  end if;
  insert into public.agent_office_work_packages(
    plan_id,department_id,title,scope_summary,acceptance_criteria,created_by
  ) values (
    p_plan_id,p_department_id,btrim(p_title),btrim(p_scope_summary),
    btrim(p_acceptance_criteria),(select auth.uid())
  ) returning id into v_id;
  insert into public.agent_office_handoff_events(
    work_package_id,department_id,actor_user_id,action,note
  ) values (
    v_id,p_department_id,(select auth.uid()),'proposed','Owner issued this department work package.'
  );
  insert into public.agent_office_audit_events(
    department_id,actor_user_id,action,target_type,target_id,outcome,summary
  ) values (
    p_department_id,(select auth.uid()),'coordination.work_package_proposed',
    'work_package',v_id::text,'success','Owner proposed a department work package; no execution task was created.'
  );
  return v_id;
end;
$fn$;

create or replace function public.agent_office_respond_work_package(
  p_work_package_id uuid,
  p_response text,
  p_note text default ''
)
returns boolean
language plpgsql security definer
set search_path = ''
as $fn$
declare v_department_id uuid; v_status text;
begin
  if p_response not in ('accepted','declined','needs_information') then
    raise exception 'Work package response is invalid' using errcode='22023';
  end if;
  select department_id,status into v_department_id,v_status
    from public.agent_office_work_packages
    where id=p_work_package_id
    for update;
  if not found then return false; end if;
  if not public.agent_office_is_owner()
    and not public.agent_office_has_access(v_department_id,4) then
    raise exception 'Department L4 membership or Owner authority required'
      using errcode='42501';
  end if;
  if v_status not in ('proposed','needs_information') then
    raise exception 'Only proposed or clarification-requested work packages may receive a response'
      using errcode='22023';
  end if;

  update public.agent_office_work_packages
    set status=p_response,
        responded_by=(select auth.uid()),
        response_note=pg_catalog.left(pg_catalog.btrim(coalesce(p_note,'')),1000),
        responded_at=pg_catalog.now(),
        updated_at=pg_catalog.now()
    where id=p_work_package_id;

  insert into public.agent_office_handoff_events(
    work_package_id,department_id,actor_user_id,action,note
  ) values (
    p_work_package_id,v_department_id,(select auth.uid()),p_response,
    pg_catalog.left(pg_catalog.btrim(coalesce(p_note,'')),1000)
  );
  insert into public.agent_office_audit_events(
    department_id,actor_user_id,action,target_type,target_id,outcome,summary
  ) values (
    v_department_id,(select auth.uid()),'coordination.work_package_'||p_response,
    'work_package',p_work_package_id::text,'success',
    'Department membership responded to a work package; no Agent task was created or executed.'
  );
  return true;
end;
$fn$;

create or replace function public.agent_office_coordination_snapshot()
returns jsonb
language plpgsql security definer
set search_path = ''
as $fn$
declare v_result jsonb;
begin
  if not public.agent_office_is_owner() then
    raise exception 'Owner authority required for the company-wide coordination snapshot'
      using errcode='42501';
  end if;
  select pg_catalog.jsonb_build_object(
    'departments',coalesce((
      select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'department_id',d.id,'code',d.code,'name',d.name,
        'manager_agent_id',d.manager_agent_id,
        'work_packages_proposed',coalesce(w.proposed_count,0),
        'work_packages_accepted',coalesce(w.accepted_count,0),
        'work_packages_blocked',coalesce(w.needs_information_count,0)
      ) order by d.name)
      from public.agent_office_departments d
      left join lateral (
        select count(*) filter(where status='proposed') as proposed_count,
          count(*) filter(where status='accepted') as accepted_count,
          count(*) filter(where status='needs_information') as needs_information_count
        from public.agent_office_work_packages wp where wp.department_id=d.id
      ) w on true where d.is_active
    ),'[]'::jsonb),
    'plans_total',(select count(*) from public.agent_office_coordination_plans),
    'packages_total',(select count(*) from public.agent_office_work_packages)
  ) into v_result;
  return v_result;
end;
$fn$;

revoke all on function public.agent_office_set_coordination_capability(uuid,boolean) from public,anon;
revoke all on function public.agent_office_create_coordination_plan(text,text,text) from public,anon;
revoke all on function public.agent_office_create_work_package(uuid,uuid,text,text,text) from public,anon;
revoke all on function public.agent_office_respond_work_package(uuid,text,text) from public,anon;
revoke all on function public.agent_office_coordination_snapshot() from public,anon;
grant execute on function public.agent_office_set_coordination_capability(uuid,boolean) to authenticated;
grant execute on function public.agent_office_create_coordination_plan(text,text,text) to authenticated;
grant execute on function public.agent_office_create_work_package(uuid,uuid,text,text,text) to authenticated;
grant execute on function public.agent_office_respond_work_package(uuid,text,text) to authenticated;
grant execute on function public.agent_office_coordination_snapshot() to authenticated;

commit;

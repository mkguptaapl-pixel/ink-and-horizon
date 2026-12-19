-- ORVANIA L2 Agent Draft Service.
-- Draft content is private and reviewable; this migration adds no publication or external execution path.

begin;

create table if not exists public.agent_office_agent_drafts (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null,
  department_id uuid not null references public.agent_office_departments(id) on delete restrict,
  task_id uuid not null references public.agent_office_tasks(id) on delete restrict,
  draft_type text not null check (draft_type in ('article','marketing_copy','cover_brief','qa_report','other')),
  title text not null check (char_length(title) between 1 and 120),
  body text not null check (char_length(body)<=50000),
  body_sha256 text not null check (body_sha256 ~ '^[a-f0-9]{64}$'),
  status text not null default 'draft' check (status in ('draft','approved','rejected')),
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete restrict,
  review_note text not null default '' check (char_length(review_note)<=500),
  constraint agent_office_draft_agent_department_fk
    foreign key(agent_id,department_id)
    references public.agent_office_agents(id,department_id)
    on update restrict on delete restrict,
  check ((status='draft' and reviewed_at is null and reviewed_by is null)
      or (status in ('approved','rejected') and reviewed_at is not null and reviewed_by is not null))
);

create index if not exists agent_office_agent_drafts_department_created_idx
  on public.agent_office_agent_drafts(department_id,created_at desc);
create index if not exists agent_office_agent_drafts_agent_created_idx
  on public.agent_office_agent_drafts(agent_id,created_at desc);
create index if not exists agent_office_agent_drafts_task_idx
  on public.agent_office_agent_drafts(task_id);

alter table public.agent_office_agent_drafts enable row level security;
revoke all on public.agent_office_agent_drafts from public,anon,authenticated;
grant select on public.agent_office_agent_drafts to authenticated;

create policy "Agent Office scoped draft reads"
on public.agent_office_agent_drafts for select to authenticated
using (public.agent_office_is_owner() or public.agent_office_has_access(department_id,1));

create or replace function public.agent_office_set_agent_permission_level(
  p_agent_id uuid,
  p_permission_level smallint
)
returns boolean
language plpgsql security definer
set search_path = ''
as $fn$
declare v_old_level smallint; v_department_id uuid;
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner authority required to change Agent permission levels'
      using errcode='42501';
  end if;
  if p_permission_level is null or p_permission_level<0 or p_permission_level>5 then
    raise exception 'Agent permission level must be between L0 and L5' using errcode='22023';
  end if;
  select a.department_id,a.permission_level into v_department_id,v_old_level
    from public.agent_office_agents a where a.id=p_agent_id for update;
  if not found then raise exception 'Agent profile was not found' using errcode='22023'; end if;
  update public.agent_office_agents a set permission_level=p_permission_level where a.id=p_agent_id;
  insert into public.agent_office_audit_events(
    department_id,actor_user_id,action,target_type,target_id,outcome,summary,metadata
  ) values (
    v_department_id,(select auth.uid()),'agent.permission_level_changed','agent',p_agent_id::text,
    'success','Owner changed the Agent maximum permission level; this does not create a runtime or user membership.',
    pg_catalog.jsonb_build_object('previous_permission_level',v_old_level,'permission_level',p_permission_level)
  );
  return true;
end;
$fn$;
revoke all on function public.agent_office_set_agent_permission_level(uuid,smallint) from public,anon;
grant execute on function public.agent_office_set_agent_permission_level(uuid,smallint) to authenticated;

create or replace function public.agent_office_create_draft(
  p_token_hash text,
  p_task_id uuid,
  p_title text,
  p_draft_type text,
  p_body text
)
returns uuid
language plpgsql security definer
set search_path = ''
as $fn$
declare
  v_agent_id uuid;
  v_agent public.agent_office_agents%rowtype;
  v_credential public.agent_office_runtime_credentials%rowtype;
  v_task public.agent_office_tasks%rowtype;
  v_draft_id uuid;
  v_body_hash text;
begin
  if coalesce(pg_catalog.current_setting('request.jwt.claim.role',true),'')<>'service_role' then
    raise exception 'Runtime service role required' using errcode='42501';
  end if;
  if p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}$'
     or p_task_id is null
     or p_title is null or pg_catalog.char_length(pg_catalog.btrim(p_title)) not between 1 and 120
     or p_draft_type is null or p_draft_type not in ('article','marketing_copy','cover_brief','qa_report','other')
     or p_body is null or pg_catalog.char_length(p_body)>50000 then
    raise exception 'Draft fields are invalid or exceed limits' using errcode='22023';
  end if;

  select c.agent_id into v_agent_id from public.agent_office_runtime_credentials c
    where c.token_hash=p_token_hash and c.revoked_at is null and c.expires_at>pg_catalog.now();
  if not found then raise exception 'Runtime credential is invalid, expired or revoked' using errcode='42501'; end if;

  select a.* into v_agent from public.agent_office_agents a
    where a.id=v_agent_id and a.status='busy' and a.verification_status='verified'
      and a.runtime_status='healthy' and a.permission_level>=2
      and a.status not in ('suspended','disabled','failed')
    for update;
  if not found then raise exception 'Agent is not eligible for L2 draft creation' using errcode='42501'; end if;

  select c.* into v_credential from public.agent_office_runtime_credentials c
    where c.token_hash=p_token_hash and c.agent_id=v_agent_id
      and c.revoked_at is null and c.expires_at>pg_catalog.now()
    for update;
  if not found then raise exception 'Runtime credential is invalid, expired or revoked' using errcode='42501'; end if;

  select t.* into v_task from public.agent_office_tasks t
    where t.id=p_task_id and t.agent_id=v_agent.id
      and t.department_id=v_agent.department_id and t.status='running'
    for update;
  if not found then raise exception 'Draft task must be running and assigned to this Agent' using errcode='42501'; end if;

  v_body_hash:=pg_catalog.encode(public.digest(pg_catalog.convert_to(p_body,'UTF8'),'sha256'),'hex');
  insert into public.agent_office_agent_drafts(
    agent_id,department_id,task_id,draft_type,title,body,body_sha256
  ) values (
    v_agent.id,v_agent.department_id,v_task.id,p_draft_type,pg_catalog.btrim(p_title),p_body,v_body_hash
  ) returning id into v_draft_id;

  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary,metadata
  ) values (
    v_agent.department_id,null,v_agent.id,'agent.draft_created','agent_draft',v_draft_id::text,
    'success','L2+ Agent created a private draft for Owner review.',
    pg_catalog.jsonb_build_object('draft_type',p_draft_type,'task_id',v_task.id,'body_sha256',v_body_hash)
  );
  return v_draft_id;
end;
$fn$;
revoke all on function public.agent_office_create_draft(text,uuid,text,text,text)
  from public,anon,authenticated;
grant execute on function public.agent_office_create_draft(text,uuid,text,text,text) to service_role;

create or replace function public.agent_office_update_draft(
  p_token_hash text,
  p_draft_id uuid,
  p_title text,
  p_body text
)
returns uuid
language plpgsql security definer
set search_path = ''
as $fn$
declare
  v_agent_id uuid;
  v_agent public.agent_office_agents%rowtype;
  v_credential public.agent_office_runtime_credentials%rowtype;
  v_draft public.agent_office_agent_drafts%rowtype;
  v_body_hash text;
begin
  if coalesce(pg_catalog.current_setting('request.jwt.claim.role',true),'')<>'service_role' then
    raise exception 'Runtime service role required' using errcode='42501';
  end if;
  if p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}$'
     or p_draft_id is null
     or p_title is null or pg_catalog.char_length(pg_catalog.btrim(p_title)) not between 1 and 120
     or p_body is null or pg_catalog.char_length(p_body)>50000 then
    raise exception 'Draft fields are invalid or exceed limits' using errcode='22023';
  end if;

  select c.agent_id into v_agent_id from public.agent_office_runtime_credentials c
    where c.token_hash=p_token_hash and c.revoked_at is null and c.expires_at>pg_catalog.now();
  if not found then raise exception 'Runtime credential is invalid, expired or revoked' using errcode='42501'; end if;

  select a.* into v_agent from public.agent_office_agents a
    where a.id=v_agent_id and a.status='busy' and a.verification_status='verified'
      and a.runtime_status='healthy' and a.permission_level>=2
      and a.status not in ('suspended','disabled','failed')
    for update;
  if not found then raise exception 'Agent is not eligible to update drafts' using errcode='42501'; end if;

  select c.* into v_credential from public.agent_office_runtime_credentials c
    where c.token_hash=p_token_hash and c.agent_id=v_agent_id
      and c.revoked_at is null and c.expires_at>pg_catalog.now()
    for update;
  if not found then raise exception 'Runtime credential is invalid, expired or revoked' using errcode='42501'; end if;

  select d.* into v_draft from public.agent_office_agent_drafts d
    where d.id=p_draft_id and d.agent_id=v_agent.id and d.status='draft'
    for update;
  if not found then raise exception 'Draft is not editable by this Agent' using errcode='42501'; end if;
  if not exists(select 1 from public.agent_office_tasks t
    where t.id=v_draft.task_id and t.agent_id=v_agent.id and t.status='running') then
    raise exception 'Draft task is no longer running' using errcode='42501';
  end if;

  v_body_hash:=pg_catalog.encode(public.digest(pg_catalog.convert_to(p_body,'UTF8'),'sha256'),'hex');
  update public.agent_office_agent_drafts
    set title=pg_catalog.btrim(p_title),body=p_body,body_sha256=v_body_hash,updated_at=pg_catalog.now()
    where id=v_draft.id;

  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary,metadata
  ) values (
    v_agent.department_id,null,v_agent.id,'agent.draft_updated','agent_draft',v_draft.id::text,
    'success','L2+ Agent updated a private draft before Owner review.',
    pg_catalog.jsonb_build_object('body_sha256',v_body_hash)
  );
  return v_draft.id;
end;
$fn$;
revoke all on function public.agent_office_update_draft(text,uuid,text,text)
  from public,anon,authenticated;
grant execute on function public.agent_office_update_draft(text,uuid,text,text) to service_role;

create or replace function public.agent_office_review_draft(
  p_draft_id uuid,
  p_decision text,
  p_review_note text default ''
)
returns boolean
language plpgsql security definer
set search_path = ''
as $fn$
declare v_draft public.agent_office_agent_drafts%rowtype;
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner authority required to review drafts' using errcode='42501';
  end if;
  if p_draft_id is null or p_decision is null or p_decision not in ('approved','rejected')
     or pg_catalog.char_length(coalesce(p_review_note,''))>500 then
    raise exception 'Draft review decision is invalid' using errcode='22023';
  end if;
  select d.* into v_draft from public.agent_office_agent_drafts d
    where d.id=p_draft_id and d.status='draft' for update;
  if not found then raise exception 'Only a pending draft can be reviewed' using errcode='22023'; end if;

  update public.agent_office_agent_drafts
    set status=p_decision,reviewed_at=pg_catalog.now(),reviewed_by=(select auth.uid()),
        review_note=coalesce(p_review_note,'')
    where id=v_draft.id;

  insert into public.agent_office_audit_events(
    department_id,actor_user_id,action,target_type,target_id,outcome,summary,metadata
  ) values (
    v_draft.department_id,(select auth.uid()),
    'agent.draft_'||p_decision,'agent_draft',v_draft.id::text,'success',
    case when p_decision='approved'
      then 'Owner approved a draft for internal use; no publication was performed.'
      else 'Owner rejected a draft.'
    end,
    pg_catalog.jsonb_build_object('review_note',coalesce(p_review_note,''),'agent_id',v_draft.agent_id)
  );
  return true;
end;
$fn$;
revoke all on function public.agent_office_review_draft(uuid,text,text) from public,anon;
grant execute on function public.agent_office_review_draft(uuid,text,text) to authenticated;

commit;

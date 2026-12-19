-- ORVANIA: serialize tool-grant mutation and runtime-credential revocation Agent-first.
-- Authenticated grant writes are routed through a scoped SECURITY DEFINER RPC.
-- CI applies this migration only to disposable PostgreSQL.

begin;

-- Lock Agent before grant rows. L5 may manage grants only inside its own
-- department; Owner retains cross-department authority. Direct browser DML is
-- removed so the audit trigger never discovers Agent metadata after a grant
-- lock acquired by an untrusted caller.
create or replace function public.agent_office_set_tool_grant(
  p_agent_id uuid,
  p_tool_key text,
  p_resource_scope text,
  p_permission_level integer,
  p_expires_at timestamptz default null,
  p_revoke boolean default false
)
returns boolean
language plpgsql security definer
set search_path = ''
as $fn$
declare
  v_department_id uuid;
  v_status text;
  v_grant_id uuid;
begin
  if not public.agent_office_is_owner()
     and (select coalesce(
       nullif(pg_catalog.current_setting('request.jwt.claim.role',true),''),
       nullif((nullif(pg_catalog.current_setting('request.jwt.claims',true),'')::jsonb ->> 'role'),''),
       ''
     )) <> 'authenticated' then
    raise exception 'Authenticated Agent Office authority required' using errcode='42501';
  end if;

  if p_agent_id is null
     or p_tool_key is null or p_tool_key !~ '^[a-z0-9][a-z0-9._:-]{1,119}$'
     or p_resource_scope is null or pg_catalog.char_length(p_resource_scope) not between 1 and 240
     or p_permission_level not between 0 and 5
     or (p_expires_at is not null and p_expires_at <= pg_catalog.now()) then
    raise exception 'Tool grant request is invalid' using errcode='22023';
  end if;

  -- This is the first row lock in every grant mutation path.
  select a.department_id,a.status into v_department_id,v_status
  from public.agent_office_agents a
  where a.id=p_agent_id
  for update;
  if not found or v_status in ('suspended','disabled','failed') then
    raise exception 'Agent is unavailable for tool grant changes' using errcode='42501';
  end if;
  if not public.agent_office_is_owner()
     and not public.agent_office_has_access(v_department_id,5) then
    raise exception 'Department L5 or Owner authority required' using errcode='42501';
  end if;

  if p_revoke then
    select g.id into v_grant_id
    from public.agent_office_tool_grants g
    where g.agent_id=p_agent_id and g.tool_key=p_tool_key
      and g.resource_scope=p_resource_scope and g.revoked_at is null
    for update;
    if not found then return false; end if;
    update public.agent_office_tool_grants
      set revoked_at=pg_catalog.now()
      where id=v_grant_id and revoked_at is null;
    return found;
  end if;

  insert into public.agent_office_tool_grants(
    agent_id,tool_key,resource_scope,permission_level,granted_by,expires_at
  ) values (
    p_agent_id,p_tool_key,p_resource_scope,p_permission_level::smallint,
    (select auth.uid()),p_expires_at
  )
  on conflict (agent_id,tool_key,resource_scope) where revoked_at is null
  do update set permission_level=excluded.permission_level,
                expires_at=excluded.expires_at
  returning id into v_grant_id;
  return true;
end;
$fn$;

revoke all on function public.agent_office_set_tool_grant(uuid,text,text,integer,timestamptz,boolean)
  from public,anon;
grant execute on function public.agent_office_set_tool_grant(uuid,text,text,integer,timestamptz,boolean)
  to authenticated;

-- Remove all authenticated table-level/row-level grant writes. The RPC above
-- performs the same department L5/Owner authorization after taking Agent lock.
revoke insert,update,delete on public.agent_office_tool_grants from authenticated;

-- Credential revocation follows Agent -> credential -> audit ordering, matching
-- runtime ingestion and the Agent terminal-state trigger. The initial lookup
-- is deliberately unlocked; after locking Agent, the credential is re-read
-- and locked to close the race before the write.
create or replace function public.agent_office_revoke_runtime_credential(p_credential_id uuid)
returns boolean
language plpgsql security definer
set search_path = ''
as $fn$
declare
  v_agent_id uuid;
  v_confirmed_agent_id uuid;
  v_department_id uuid;
begin
  if not public.agent_office_is_owner() then
    raise exception 'Agent Office Owner authority required' using errcode='42501';
  end if;

  select c.agent_id into v_agent_id
  from public.agent_office_runtime_credentials c
  where c.id=p_credential_id;
  if not found then return false; end if;

  select a.department_id into v_department_id
  from public.agent_office_agents a
  where a.id=v_agent_id
  for update;
  if not found then return false; end if;

  select c.agent_id into v_confirmed_agent_id
  from public.agent_office_runtime_credentials c
  where c.id=p_credential_id
  for update;
  if not found or v_confirmed_agent_id is distinct from v_agent_id then
    return false;
  end if;

  update public.agent_office_runtime_credentials c
    set revoked_at=pg_catalog.now()
    where c.id=p_credential_id and c.revoked_at is null;
  if not found then return false; end if;

  insert into public.agent_office_audit_events(
    department_id,actor_user_id,actor_agent_id,action,target_type,target_id,outcome,summary
  ) values (
    v_department_id,(select auth.uid()),v_agent_id,'runtime_credential.revoked',
    'runtime_credential',p_credential_id::text,'success',
    'Owner revoked a runtime credential through the Agent-first lock path.'
  );
  return true;
end;
$fn$;
revoke all on function public.agent_office_revoke_runtime_credential(uuid) from public,anon;
grant execute on function public.agent_office_revoke_runtime_credential(uuid) to authenticated;

commit;

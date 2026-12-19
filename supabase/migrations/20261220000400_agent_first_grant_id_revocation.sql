-- ORVANIA: revoke a tool grant by immutable row ID under Agent-first locking.
-- This avoids revoking a replacement grant if the original tuple is reused.

begin;

create or replace function public.agent_office_revoke_tool_grant(p_grant_id uuid)
returns boolean
language plpgsql security definer
set search_path = ''
as $fn$
declare
  v_agent_id uuid;
  v_locked_agent_id uuid;
  v_department_id uuid;
  v_status text;
  v_grant_id uuid;
begin
  if p_grant_id is null then
    raise exception 'Tool grant ID is required' using errcode='22023';
  end if;

  -- Unlocked discovery only. The Agent is always the first row lock.
  select g.agent_id into v_agent_id
  from public.agent_office_tool_grants g
  where g.id=p_grant_id;
  if not found then return false; end if;

  select a.id,a.department_id,a.status
    into v_locked_agent_id,v_department_id,v_status
    from public.agent_office_agents a
    where a.id=v_agent_id
    for update;
  if not found or v_locked_agent_id is distinct from v_agent_id then
    return false;
  end if;
  if v_status in ('suspended','disabled','failed') then
    raise exception 'Agent is unavailable for tool grant changes' using errcode='42501';
  end if;
  if not public.agent_office_is_owner()
     and not public.agent_office_has_access(v_department_id,5) then
    raise exception 'Department L5 or Owner authority required' using errcode='42501';
  end if;

  -- Re-read and lock the exact selected grant ID after the Agent lock.
  select g.id into v_grant_id
  from public.agent_office_tool_grants g
  where g.id=p_grant_id and g.agent_id=v_agent_id and g.revoked_at is null
  for update;
  if not found then return false; end if;

  update public.agent_office_tool_grants
    set revoked_at=pg_catalog.now()
    where id=v_grant_id and agent_id=v_agent_id and revoked_at is null;
  return found;
end;
$fn$;

revoke all on function public.agent_office_revoke_tool_grant(uuid) from public,anon;
grant execute on function public.agent_office_revoke_tool_grant(uuid) to authenticated;

commit;

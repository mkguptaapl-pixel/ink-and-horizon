-- ORVANIA signed runtime request nonce protection.
-- One-use nonces prevent replay of a captured, correctly signed request.

begin;

create table if not exists public.agent_office_runtime_nonces (
  id uuid primary key default gen_random_uuid(),
  credential_id uuid not null references public.agent_office_runtime_credentials(id) on delete cascade,
  nonce uuid not null,
  created_at timestamptz not null default pg_catalog.now(),
  expires_at timestamptz not null default (pg_catalog.now()+interval '2 minutes'),
  unique(credential_id,nonce),
  check (expires_at>created_at)
);
create index if not exists agent_office_runtime_nonces_expiry_idx
  on public.agent_office_runtime_nonces(expires_at);

alter table public.agent_office_runtime_nonces enable row level security;
revoke all on public.agent_office_runtime_nonces from public,anon,authenticated,service_role;

create or replace function public.agent_office_consume_runtime_nonce(
  p_token_hash text,
  p_nonce uuid,
  p_timestamp bigint
)
returns boolean
language plpgsql security definer
set search_path = ''
as $fn$
declare
  v_agent_id uuid;
  v_credential_id uuid;
  v_consumed_id uuid;
begin
  if coalesce(pg_catalog.current_setting('request.jwt.claim.role',true),'')<>'service_role' then
    raise exception 'Runtime service role required' using errcode='42501';
  end if;
  if p_token_hash is null or p_token_hash !~ '^[a-f0-9]{64}$'
     or p_nonce is null or p_timestamp is null
     or pg_catalog.abs(pg_catalog.extract(epoch from pg_catalog.now())::bigint-p_timestamp)>60 then
    raise exception 'Runtime signed request timestamp or nonce is invalid' using errcode='22023';
  end if;

  select c.id,c.agent_id into v_credential_id,v_agent_id
  from public.agent_office_runtime_credentials c
  where c.token_hash=p_token_hash and c.revoked_at is null and c.expires_at>pg_catalog.now();
  if not found then
    raise exception 'Runtime credential is invalid, expired or revoked' using errcode='42501';
  end if;

  perform 1 from public.agent_office_agents a
    where a.id=v_agent_id and a.status not in ('suspended','disabled','failed')
    for update;
  if not found then
    raise exception 'Runtime Agent is suspended or unavailable' using errcode='42501';
  end if;

  perform 1 from public.agent_office_runtime_credentials c
    where c.id=v_credential_id and c.agent_id=v_agent_id
      and c.token_hash=p_token_hash and c.revoked_at is null and c.expires_at>pg_catalog.now()
    for update;
  if not found then
    raise exception 'Runtime credential is invalid, expired or revoked' using errcode='42501';
  end if;

  delete from public.agent_office_runtime_nonces
    where expires_at<=pg_catalog.now();

  insert into public.agent_office_runtime_nonces(credential_id,nonce)
  values(v_credential_id,p_nonce)
  on conflict(credential_id,nonce) do nothing
  returning id into v_consumed_id;

  return v_consumed_id is not null;
end;
$fn$;

revoke all on function public.agent_office_consume_runtime_nonce(text,uuid,bigint)
  from public,anon,authenticated;
grant execute on function public.agent_office_consume_runtime_nonce(text,uuid,bigint)
  to service_role;

commit;

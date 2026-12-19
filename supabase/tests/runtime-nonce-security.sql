-- ORVANIA runtime signed-request nonce/replay security tests.
-- Synthetic credentials only; ephemeral PostgreSQL.

do $$
begin
  if not has_function_privilege('service_role',
      'public.agent_office_consume_runtime_nonce(text,uuid,bigint)','EXECUTE') then
    raise exception 'Runtime service cannot consume signed-request nonces';
  end if;
  if has_function_privilege('authenticated',
      'public.agent_office_consume_runtime_nonce(text,uuid,bigint)','EXECUTE')
     or has_function_privilege('anon',
      'public.agent_office_consume_runtime_nonce(text,uuid,bigint)','EXECUTE') then
    raise exception 'Browser roles can consume runtime nonces';
  end if;
  if has_table_privilege('authenticated','public.agent_office_runtime_nonces','SELECT')
     or has_table_privilege('authenticated','public.agent_office_runtime_nonces','INSERT') then
    raise exception 'Browser roles can access the runtime nonce table';
  end if;
end;
$$;

create temporary table runtime_nonce_credential(credential_id uuid,token text,agent_id uuid);
grant select,insert on runtime_nonce_credential to authenticated,service_role;

begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
insert into runtime_nonce_credential(credential_id,token,agent_id)
select credential_id,token,(select id from public.agent_office_agents where agent_key='ORV-TECH-005')
from public.agent_office_issue_runtime_credential(
  (select id from public.agent_office_agents where agent_key='ORV-TECH-005'),
  pg_catalog.now()+interval '1 day'
);
commit;

-- First signed request consumes the nonce; a replay is rejected.
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $$
declare v_hash text; v_first boolean; v_replay boolean; v_nonce uuid:='41414141-4141-4414-8414-414141414141';
begin
  select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex')
    into v_hash from runtime_nonce_credential;
  v_first:=public.agent_office_consume_runtime_nonce(v_hash,v_nonce,
    pg_catalog.extract(epoch from pg_catalog.now())::bigint);
  v_replay:=public.agent_office_consume_runtime_nonce(v_hash,v_nonce,
    pg_catalog.extract(epoch from pg_catalog.now())::bigint);
  if v_first is distinct from true or v_replay is distinct from false then
    raise exception 'Runtime nonce consumption or replay rejection failed';
  end if;
end;
$$;
commit;

-- Timestamp outside the permitted clock-skew window is rejected.
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $$
declare v_hash text; v_denied boolean:=false;
begin
  select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex')
    into v_hash from runtime_nonce_credential;
  begin
    perform public.agent_office_consume_runtime_nonce(v_hash,
      '42424242-4242-4424-8424-424242424242',
      pg_catalog.extract(epoch from pg_catalog.now()-interval '5 minutes')::bigint);
  exception when invalid_parameter_value then
    v_denied:=true;
  end;
  if not v_denied then raise exception 'Stale signed request timestamp was accepted'; end if;
end;
$$;
commit;

-- Owner revocation immediately blocks nonce consumption.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
select public.agent_office_revoke_runtime_credential((select credential_id from runtime_nonce_credential));
commit;
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $$
declare v_hash text; v_denied boolean:=false;
begin
  select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex')
    into v_hash from runtime_nonce_credential;
  begin
    perform public.agent_office_consume_runtime_nonce(v_hash,
      '43434343-4343-4434-8434-434343434343',
      pg_catalog.extract(epoch from pg_catalog.now())::bigint);
  exception when insufficient_privilege then
    v_denied:=true;
  end;
  if not v_denied then raise exception 'Revoked runtime credential consumed a nonce'; end if;
end;
$$;
rollback;

select 'PASS' as result,
 'Signed-request nonce is service-only, one-use, timestamp-bounded and revoked-credential aware.' as verification;

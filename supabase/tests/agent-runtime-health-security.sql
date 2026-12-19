-- ORVANIA runtime freshness and event-rate-limit tests.
-- Ephemeral PostgreSQL only; synthetic Agent and credentials.

do $$
begin
  if not exists(select 1 from pg_catalog.pg_views where schemaname='public' and viewname='agent_office_runtime_health') then
    raise exception 'Runtime health view is missing';
  end if;
  if has_table_privilege('anon','public.agent_office_runtime_health','SELECT')
     or not has_table_privilege('authenticated','public.agent_office_runtime_health','SELECT') then
    raise exception 'Runtime health view grants are not least-privilege';
  end if;
end;
$$;

create temporary table runtime_health_credential(credential_id uuid,token text,agent_id uuid);
grant select,insert on runtime_health_credential to authenticated,service_role;

-- Owner issues a credential and marks a synthetic runtime's last heartbeat old.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
insert into runtime_health_credential(credential_id,token,agent_id)
select credential_id,token,(select id from public.agent_office_agents where agent_key='ORV-TECH-003')
from public.agent_office_issue_runtime_credential(
  (select id from public.agent_office_agents where agent_key='ORV-TECH-003'),
  pg_catalog.now()+interval '1 day'
);
update public.agent_office_agents
set runtime_status='healthy',last_activity_at=pg_catalog.now()-interval '10 minutes'
where id=(select agent_id from runtime_health_credential);
commit;

-- A healthy status with a heartbeat older than two minutes is reported as stale.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
do $$
begin
  if not exists(select 1 from public.agent_office_runtime_health
    where agent_id=(select agent_id from runtime_health_credential)
      and health_state='stale' and heartbeat_age_seconds>=120) then
    raise exception 'A stale runtime heartbeat was not derived correctly';
  end if;
end;
$$;
commit;

-- A fresh heartbeat changes the derived health state to healthy.
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
select public.agent_office_ingest_runtime_event(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from runtime_health_credential),
  '21212121-2121-4212-8212-212121212121','heartbeat',null,'Fresh synthetic heartbeat',''
);
commit;
do $$
begin
  if not exists(select 1 from public.agent_office_runtime_health
    where agent_id=(select agent_id from runtime_health_credential)
      and health_state='healthy' and heartbeat_age_seconds<120) then
    raise exception 'A fresh runtime heartbeat did not clear stale health';
  end if;
end;
$$;

-- Heartbeat rate limit is 120 events/minute per Agent; the 121st event is rejected.
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $$
declare v_hash text; i integer; v_limited boolean:=false;
begin
  select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex')
    into v_hash from runtime_health_credential;
  perform public.agent_office_ingest_runtime_event(
    v_hash,'22222222-2222-4222-8222-222222222222','heartbeat',null,'Rate-limit window heartbeat',''
  );
  for i in 1..118 loop
    perform public.agent_office_ingest_runtime_event(
      v_hash,pg_catalog.gen_random_uuid(),'heartbeat',null,'Synthetic rate test',''
    );
  end loop;
  begin
    perform public.agent_office_ingest_runtime_event(
      v_hash,pg_catalog.gen_random_uuid(),'heartbeat',null,'Must be rate limited',''
    );
  exception when raise_exception then
    v_limited:=true;
  end;
  if not v_limited then raise exception 'Heartbeat rate limit was not enforced'; end if;
end;
$$;
commit;

do $$
begin
  if (select count(*) from public.agent_office_runtime_events
      where agent_id=(select agent_id from runtime_health_credential)
        and event_type='heartbeat' and received_at>pg_catalog.now()-interval '1 minute')<>120 then
    raise exception 'Runtime heartbeat rate limit accepted an unexpected number of events';
  end if;
end;
$$;

select 'PASS' as result,
 'Derived stale/healthy runtime state and per-Agent heartbeat rate limit verified.' as verification;

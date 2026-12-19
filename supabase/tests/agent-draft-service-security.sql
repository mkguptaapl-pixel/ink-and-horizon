-- ORVANIA L2 Agent Draft Service security tests.
-- Synthetic Agent, runtime credential and task in ephemeral PostgreSQL only.

do $$
begin
  if not has_function_privilege('service_role',
      'public.agent_office_create_draft(text,uuid,text,text,text)','EXECUTE')
     or not has_function_privilege('service_role',
      'public.agent_office_update_draft(text,uuid,text,text)','EXECUTE') then
    raise exception 'Runtime service draft RPC privileges are missing';
  end if;
  if has_function_privilege('authenticated',
      'public.agent_office_create_draft(text,uuid,text,text,text)','EXECUTE')
     or has_function_privilege('anon',
      'public.agent_office_create_draft(text,uuid,text,text,text)','EXECUTE') then
    raise exception 'Browser roles can create Agent drafts directly';
  end if;
  if not has_function_privilege('authenticated',
      'public.agent_office_review_draft(uuid,text,text)','EXECUTE')
     or has_function_privilege('anon',
      'public.agent_office_review_draft(uuid,text,text)','EXECUTE') then
    raise exception 'Owner draft review RPC grants are incorrect';
  end if;
  if has_table_privilege('authenticated','public.agent_office_agent_drafts','INSERT')
     or has_table_privilege('authenticated','public.agent_office_agent_drafts','UPDATE')
     or has_table_privilege('authenticated','public.agent_office_agent_drafts','DELETE') then
    raise exception 'Browser roles can directly mutate Agent drafts';
  end if;
end;
$$;

create temporary table draft_test_credential(credential_id uuid,token text,agent_id uuid);
create temporary table draft_test_task(task_id uuid);
create temporary table draft_test_id(draft_id uuid);
grant select,insert on draft_test_credential,draft_test_task,draft_test_id to authenticated,service_role;

-- Owner sets L2, verifies the synthetic Agent and creates a task.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
insert into draft_test_credential(credential_id,token,agent_id)
select credential_id,token,(select id from public.agent_office_agents where agent_key='ORV-TECH-004')
from public.agent_office_issue_runtime_credential(
  (select id from public.agent_office_agents where agent_key='ORV-TECH-004'),
  pg_catalog.now()+interval '1 day'
);
select public.agent_office_set_agent_permission_level((select agent_id from draft_test_credential),2::smallint);
update public.agent_office_agents
set verification_status='verified',runtime_identity='synthetic-draft-runtime',
    runtime_status='healthy',last_verified_at=pg_catalog.now(),
    verification_evidence_ref='evidence://synthetic-draft-service'
where id=(select agent_id from draft_test_credential);
insert into public.agent_office_tasks(department_id,agent_id,title,created_by,assigned_by,approval_required)
select a.department_id,a.id,'Synthetic L2 draft task',auth.uid(),auth.uid(),false
from public.agent_office_agents a where a.id=(select agent_id from draft_test_credential);
insert into draft_test_task select id from public.agent_office_tasks where title='Synthetic L2 draft task';
commit;

-- Runtime starts the task and creates/updates a private draft using the L2 permission.
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
select public.agent_office_ingest_runtime_event(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from draft_test_credential),
  '31313131-3131-4313-8313-313131313131','heartbeat',null,'Synthetic draft heartbeat',''
);
select public.agent_office_ingest_runtime_event(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from draft_test_credential),
  '32323232-3232-4323-8323-323232323232','task_started',
  (select task_id from draft_test_task),'Synthetic draft task start',''
);
insert into draft_test_id
select public.agent_office_create_draft(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from draft_test_credential),
  (select task_id from draft_test_task),
  'Synthetic QA draft','qa_report',
  'Draft body for isolated L2 review.'
);
select public.agent_office_update_draft(
  (select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') from draft_test_credential),
  (select draft_id from draft_test_id),
  'Synthetic QA draft revised',
  'Revised draft body for isolated L2 review.'
);
commit;

do $$
begin
  if not exists(select 1 from public.agent_office_agent_drafts d
    where d.id=(select draft_id from draft_test_id)
      and d.status='draft'
      and d.title='Synthetic QA draft revised'
      and d.body_sha256=pg_catalog.encode(public.digest(pg_catalog.convert_to('Revised draft body for isolated L2 review.','UTF8'),'sha256'),'hex')) then
    raise exception 'L2 draft creation/update or body digest verification failed';
  end if;
end;
$$;

-- Owner approves the draft; approval does not publish or execute anything.
begin;
set local role authenticated;
set local request.jwt.claim.sub='66666666-6666-4666-8666-666666666666';
select public.agent_office_review_draft((select draft_id from draft_test_id),'approved','Synthetic Owner review');
select public.agent_office_set_agent_permission_level((select agent_id from draft_test_credential),1::smallint);
commit;

do $$
begin
  if not exists(select 1 from public.agent_office_agent_drafts
    where id=(select draft_id from draft_test_id) and status='approved' and reviewed_by='66666666-6666-4666-8666-666666666666') then
    raise exception 'Owner draft review was not recorded';
  end if;
  if exists(select 1 from public.agent_office_agent_drafts where status='published') then
    raise exception 'Draft service must not publish content';
  end if;
end;
$$;

-- L1 Agent cannot create a new draft even with a valid credential and running task.
begin;
set local role service_role;
set local request.jwt.claim.role='service_role';
do $$
declare v_denied boolean:=false; v_hash text; v_task uuid;
begin
  select pg_catalog.encode(public.digest(pg_catalog.convert_to(token,'UTF8'),'sha256'),'hex') into v_hash from draft_test_credential;
  select task_id into v_task from draft_test_task;
  begin
    perform public.agent_office_create_draft(v_hash,v_task,'Must be denied','qa_report','No draft permission.');
  exception when insufficient_privilege then
    v_denied:=true;
  end;
  if not v_denied then raise exception 'L1 Agent unexpectedly created a draft'; end if;
end;
$$;
rollback;

-- Non-Owner cannot elevate an Agent to L2.
begin;
set local role authenticated;
set local request.jwt.claim.sub='77777777-7777-4777-8777-777777777777';
do $$
begin
  begin
    perform public.agent_office_set_agent_permission_level(
      (select agent_id from draft_test_credential),2::smallint
    );
    raise exception 'Non-Owner unexpectedly elevated Agent permission';
  exception when insufficient_privilege then null;
  end;
end;
$$;
rollback;

select 'PASS' as result,
 'Owner-only L0-L5 assignment, L2 draft creation/update, hash integrity, Owner review, no publication and L1 denial verified.' as verification;

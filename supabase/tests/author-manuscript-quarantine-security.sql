-- Manuscript quarantine metadata, scanner gate and review role tests.
-- Runs only against ephemeral PostgreSQL fixtures in GitHub Actions.

do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname='author_manuscript_submissions' and c.relrowsecurity
  ) then raise exception 'Manuscript workflow RLS must be enabled'; end if;

  if has_table_privilege('anon','public.author_manuscript_submissions','SELECT')
     or has_table_privilege('anon','public.author_manuscript_submissions','INSERT') then
    raise exception 'Anonymous role must not access manuscript workflow metadata';
  end if;
  if not has_table_privilege('authenticated','public.author_manuscript_submissions','SELECT')
     or not has_table_privilege('authenticated','public.author_manuscript_submissions','INSERT')
     or has_table_privilege('authenticated','public.author_manuscript_submissions','UPDATE')
     or has_table_privilege('authenticated','public.author_manuscript_submissions','DELETE') then
    raise exception 'Authors and staff must have metadata read/insert only; state changes use audited RPCs';
  end if;
  if not has_column_privilege('service_role','public.author_manuscript_submissions','scan_status','UPDATE')
     or not has_column_privilege('service_role','public.author_manuscript_submissions','scanned_at','UPDATE')
     or not has_column_privilege('service_role','public.author_manuscript_submissions','scanner_name','UPDATE')
     or has_column_privilege('service_role','public.author_manuscript_submissions','review_status','UPDATE')
     or has_column_privilege('service_role','public.author_manuscript_submissions','object_path','UPDATE') then
    raise exception 'Trusted scanner role must update scan fields only, never editorial state or object paths';
  end if;
  if not exists (select 1 from pg_catalog.pg_policies where schemaname='public' and tablename='author_manuscript_submissions' and policyname='Authors create own manuscript submission metadata' and cmd='INSERT')
     or not exists (select 1 from pg_catalog.pg_policies where schemaname='public' and tablename='author_manuscript_submissions' and policyname='Authors and staff read manuscript workflow metadata' and cmd='SELECT') then
    raise exception 'Owner insert and staff metadata read policies are missing';
  end if;
  if not has_function_privilege('authenticated','public.request_orvania_manuscript_review(uuid)','EXECUTE')
     or not has_function_privilege('authenticated','public.set_orvania_manuscript_review_status(uuid,text)','EXECUTE')
     or has_function_privilege('anon','public.request_orvania_manuscript_review(uuid)','EXECUTE')
     or has_function_privilege('anon','public.set_orvania_manuscript_review_status(uuid,text)','EXECUTE')
     or not has_function_privilege('authenticated','public.mark_orvania_manuscript_deleted(uuid)','EXECUTE')
     or has_function_privilege('anon','public.mark_orvania_manuscript_deleted(uuid)','EXECUTE') then
    raise exception 'Review RPC grants are not restricted to authenticated users';
  end if;
end;
$$;

-- Author A uploads a private object and registers metadata. The initial state
-- must remain quarantined/pending and unavailable for editorial review.
begin;
set local role authenticated;
set local request.jwt.claim.sub='11111111-1111-4111-8111-111111111111';
insert into storage.objects(bucket_id,name,owner_id,metadata)
values ('author-manuscripts',
 '11111111-1111-4111-8111-111111111111/cccccccc-cccc-4ccc-8ccc-cccccccccccc-review-test.pdf',
 '11111111-1111-4111-8111-111111111111',
 '{"mimetype":"application/pdf","size":4096}'::jsonb);
insert into public.author_manuscript_submissions(
 author_account_id,auth_user_id,object_path,original_filename,file_size_bytes,declared_mime_type
)
select id,auth_user_id,
 '11111111-1111-4111-8111-111111111111/cccccccc-cccc-4ccc-8ccc-cccccccccccc-review-test.pdf',
 'review-test.pdf',4096,'application/pdf'
from public.author_accounts
where auth_user_id='11111111-1111-4111-8111-111111111111';
do $$
declare v_count integer;
begin
 select count(*) into v_count from public.author_manuscript_submissions
 where auth_user_id='11111111-1111-4111-8111-111111111111'
   and scan_status='pending' and review_status='blocked'
   and author_display_name='Author A';
 if v_count<>1 then raise exception 'New submissions must remain pending and blocked'; end if;
 if public.request_orvania_manuscript_review(
   (select id from public.author_manuscript_submissions where original_filename='review-test.pdf')
 ) then raise exception 'Author must not queue a manuscript before a clean scan'; end if;
 insert into storage.objects(bucket_id,name,owner_id,metadata)
 values ('author-manuscripts',
  '11111111-1111-4111-8111-111111111111/dddddddd-dddd-4ddd-8ddd-dddddddddddd-delete-test.pdf',
  '11111111-1111-4111-8111-111111111111',
  '{"mimetype":"application/pdf","size":512}'::jsonb);
 insert into public.author_manuscript_submissions(
  author_account_id,auth_user_id,object_path,original_filename,file_size_bytes,declared_mime_type
 )
 select id,auth_user_id,
  '11111111-1111-4111-8111-111111111111/dddddddd-dddd-4ddd-8ddd-dddddddddddd-delete-test.pdf',
  'delete-test.pdf',512,'application/pdf'
 from public.author_accounts
 where auth_user_id='11111111-1111-4111-8111-111111111111';
 delete from storage.objects
 where bucket_id='author-manuscripts'
   and name='11111111-1111-4111-8111-111111111111/dddddddd-dddd-4ddd-8ddd-dddddddddddd-delete-test.pdf';
 if not public.mark_orvania_manuscript_deleted(
  (select id from public.author_manuscript_submissions where original_filename='delete-test.pdf')
 ) then raise exception 'Author should be able to audit deletion of an unscanned submission'; end if;
 if not exists (select 1 from public.author_manuscript_submissions where original_filename='delete-test.pdf' and object_deleted_at is not null) then
   raise exception 'Deleted submission audit timestamp missing';
 end if;
end;
$$;
commit;

-- Infected submissions remain blocked for both author queue requests and staff review.
begin;
set local role authenticated;
set local request.jwt.claim.sub='11111111-1111-4111-8111-111111111111';
insert into storage.objects(bucket_id,name,owner_id,metadata)
values ('author-manuscripts',
 '11111111-1111-4111-8111-111111111111/eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee-infected-test.txt',
 '11111111-1111-4111-8111-111111111111',
 '{"mimetype":"text/plain","size":64}'::jsonb);
insert into public.author_manuscript_submissions(
 author_account_id,auth_user_id,object_path,original_filename,file_size_bytes,declared_mime_type
)
select id,auth_user_id,
 '11111111-1111-4111-8111-111111111111/eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee-infected-test.txt',
 'infected-test.txt',64,'text/plain'
from public.author_accounts
where auth_user_id='11111111-1111-4111-8111-111111111111';
commit;

begin;
set local role service_role;
update public.author_manuscript_submissions
set scan_status='infected',scanned_at=now(),scanner_name='ci-test-scanner'
where original_filename='infected-test.txt';
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub='11111111-1111-4111-8111-111111111111';
do $$
declare v_id uuid;
begin
 select id into v_id from public.author_manuscript_submissions where original_filename='infected-test.txt';
 if public.request_orvania_manuscript_review(v_id) then
   raise exception 'Infected manuscript must never enter the author review queue';
 end if;
end;
$$;
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub='44444444-4444-4444-8444-444444444444';
do $$
declare v_id uuid;
begin
 select id into v_id from public.author_manuscript_submissions where original_filename='infected-test.txt';
 if public.set_orvania_manuscript_review_status(v_id,'in_review') then
   raise exception 'Staff must not review an infected manuscript';
 end if;
end;
$$;
commit;
-- Other authors cannot see or register metadata against another author's object.
begin;
set local role authenticated;
set local request.jwt.claim.sub='22222222-2222-4222-8222-222222222222';
do $$
declare v_count integer;
begin
 select count(*) into v_count from public.author_manuscript_submissions;
 if v_count<>0 then raise exception 'Author B can see Author A manuscript metadata'; end if;
end;
$$;
commit;

-- Staff may see pending workflow metadata but cannot start review before a clean scan.
begin;
set local role authenticated;
set local request.jwt.claim.sub='44444444-4444-4444-8444-444444444444';
do $$
declare v_id uuid;
begin
 select id into v_id from public.author_manuscript_submissions where original_filename='review-test.pdf';
 if public.set_orvania_manuscript_review_status(v_id,'in_review') then
   raise exception 'Staff must not start review before a clean scan';
 end if;
end;
$$;
commit;

-- Suspended authors lose access to their own manuscript workflow metadata.
begin;
set local role authenticated;
set local request.jwt.claim.sub='33333333-3333-4333-8333-333333333333';
do $$
declare v_count integer;
begin
 select count(*) into v_count from public.author_manuscript_submissions;
 if v_count<>0 then raise exception 'Suspended author must not read manuscript metadata'; end if;
end;
$$;
commit;

-- Only a trusted server role can mark the scan clean. This fixture represents
-- a future scanner callback; no scanner is connected by this migration.
begin;
set local role service_role;
update public.author_manuscript_submissions
set scan_status='clean',scanned_at=now(),scanner_name='ci-test-scanner'
where original_filename='review-test.pdf';
commit;

-- The author can request review only after the clean result exists.
begin;
set local role authenticated;
set local request.jwt.claim.sub='11111111-1111-4111-8111-111111111111';
do $$
declare v_id uuid;
begin
 select id into v_id from public.author_manuscript_submissions where original_filename='review-test.pdf';
 if not public.request_orvania_manuscript_review(v_id) then
   raise exception 'Author should be able to queue a clean manuscript';
 end if;
end;
$$;
commit;

-- Editor can review workflow metadata after a clean scan but cannot read file bytes.
begin;
set local role authenticated;
set local request.jwt.claim.sub='44444444-4444-4444-8444-444444444444';
do $$
declare v_count integer; v_id uuid;
begin
 select count(*) into v_count from public.author_manuscript_submissions where object_deleted_at is null and original_filename='review-test.pdf';
 if v_count<>1 then raise exception 'Editor should see active workflow metadata after authorization'; end if;
 select id into v_id from public.author_manuscript_submissions where original_filename='review-test.pdf';
 if not public.set_orvania_manuscript_review_status(v_id,'in_review') then
   raise exception 'Editor should move a clean queued submission into review';
 end if;
 select count(*) into v_count from storage.objects where bucket_id='author-manuscripts';
 if v_count<>0 then raise exception 'Editor must not read private manuscript Storage objects'; end if;
end;
$$;
commit;

-- Admin can update the review metadata and the actor/timestamp are recorded.
begin;
set local role authenticated;
set local request.jwt.claim.sub='55555555-5555-4555-8555-555555555555';
do $$
declare v_id uuid;
begin
 select id into v_id from public.author_manuscript_submissions where original_filename='review-test.pdf';
 if not public.set_orvania_manuscript_review_status(v_id,'approved') then
   raise exception 'Admin should update a clean manuscript review status';
 end if;
end;
$$;
commit;

do $$
declare v_count integer;
begin
 select count(*) into v_count from public.author_manuscript_submissions
 where original_filename='review-test.pdf'
   and scan_status='clean'
   and review_status='approved'
   and reviewed_by='55555555-5555-4555-8555-555555555555'
   and reviewed_at is not null;
 if v_count<>1 then raise exception 'Review actor and timestamp audit must be recorded'; end if;
end;
$$;

-- An author cannot mark a scan clean, update workflow status, or inspect another
-- author's metadata. The authenticated role has no direct UPDATE grant.
do $$
begin
 if has_table_privilege('authenticated','public.author_manuscript_submissions','UPDATE') then
   raise exception 'Authenticated user can directly alter scanner or review state';
 end if;
end;
$$;

select 'PASS' as result,
 'Submissions begin quarantined; only service_role can set scan results; review requires clean scan; staff can update metadata but cannot read manuscript bytes; review actor/time are audited.' as verification;

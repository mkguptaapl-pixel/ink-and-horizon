\set ON_ERROR_STOP on
\ir setup.sql
\ir ../../supabase/migrations/20261216000200_manuscript_cross_row_integrity_draft.sql

-- The migration must derive author_id from the project for existing sessions.
do $$
begin
  if (select author_id from public.manuscript_upload_sessions where id='50000000-0000-4000-8000-000000000001')
     <> '20000000-0000-4000-8000-000000000001'::uuid then
    raise exception 'author_id backfill did not use project ownership';
  end if;
end $$;

-- Valid combinations remain accepted.
insert into public.manuscript_upload_sessions
(id,project_id,version_id,owner_user_id,author_id,quarantine_object_key,original_filename,declared_media_type,expected_byte_size,expires_at)
values
('50000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000002','40000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000002','quarantine/b/two/source.txt','draft.txt','text/plain',10,now()+interval '5 minutes');

-- Every mismatch below must be rejected by the intended composite FK.
do $$
begin
  begin
    insert into public.manuscript_upload_sessions
    (id,project_id,version_id,owner_user_id,author_id,quarantine_object_key,original_filename,declared_media_type,expected_byte_size,expires_at)
    values ('50000000-0000-4000-8000-000000000003','30000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000001','quarantine/a/wrong-user/source.txt','draft.txt','text/plain',10,now()+interval '5 minutes');
    raise exception 'owner-user mismatch unexpectedly accepted';
  exception when foreign_key_violation then null; end;

  begin
    insert into public.manuscript_upload_sessions
    (id,project_id,version_id,owner_user_id,author_id,quarantine_object_key,original_filename,declared_media_type,expected_byte_size,expires_at)
    values ('50000000-0000-4000-8000-000000000004','30000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000004','00000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','quarantine/a/wrong-version/source.txt','draft.txt','text/plain',10,now()+interval '5 minutes');
    raise exception 'project/version mismatch unexpectedly accepted';
  exception when foreign_key_violation then null; end;
  begin
    insert into public.manuscript_upload_sessions
    (id,project_id,version_id,owner_user_id,author_id,quarantine_object_key,original_filename,declared_media_type,expected_byte_size,expires_at)
    values ('50000000-0000-4000-8000-000000000005','30000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000002','quarantine/a/wrong-author/source.txt','draft.txt','text/plain',10,now()+interval '5 minutes');
    raise exception 'project/author mismatch unexpectedly accepted';
  exception when foreign_key_violation then null; end;


  begin
    insert into public.manuscript_processing_events
    (id,project_id,version_id,actor_kind,event_type)
    values ('60000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000002','system','mismatch');
    raise exception 'event project/version mismatch unexpectedly accepted';
  exception when foreign_key_violation then null; end;

  begin
    insert into public.manuscript_processing_events
    (id,project_id,version_id,upload_session_id,actor_kind,event_type)
    values ('60000000-0000-4000-8000-000000000003','30000000-0000-4000-8000-000000000002','40000000-0000-4000-8000-000000000002','50000000-0000-4000-8000-000000000001','system','wrong-session');
    raise exception 'event/session mismatch unexpectedly accepted';
  exception when foreign_key_violation then null; end;

  begin
    insert into public.manuscript_artifacts
    (id,project_id,version_id,artifact_kind,storage_bucket,storage_object_key,media_type,byte_size,sha256_hex)
    values ('70000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000001','40000000-0000-4000-8000-000000000002','clean_original','orvania-manuscripts-clean','clean/mismatch.txt','text/plain',10,repeat('b',64));
    raise exception 'artifact project/version mismatch unexpectedly accepted';
  exception when foreign_key_violation then null; end;

  begin
    insert into public.manuscript_processing_jobs
    (id,version_id,project_id,job_type,idempotency_key)
    values ('80000000-0000-4000-8000-000000000002','40000000-0000-4000-8000-000000000002','30000000-0000-4000-8000-000000000001','scan_validate','mismatch-job');
    raise exception 'job project/version mismatch unexpectedly accepted';
  exception when foreign_key_violation then null; end;
end $$;

select 'Manuscript cross-row integrity tests passed.' as result;

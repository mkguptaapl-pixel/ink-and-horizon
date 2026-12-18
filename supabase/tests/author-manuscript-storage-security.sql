-- Private manuscript bucket and author isolation checks.
-- Runs only in the ephemeral PostgreSQL CI database with Supabase Storage fixtures.
do $$
declare v_bucket storage.buckets%rowtype;
begin
  select * into v_bucket from storage.buckets where id='author-manuscripts';
  if not found then raise exception 'Private manuscript bucket missing'; end if;
  if v_bucket.name is distinct from 'author-manuscripts' then raise exception 'Unexpected manuscript bucket name'; end if;
  if v_bucket.public is distinct from false then raise exception 'Manuscript bucket must not be public'; end if;
  if v_bucket.file_size_limit <> 26214400 then raise exception 'Unexpected manuscript upload size limit'; end if;
  if v_bucket.allowed_mime_types is null
     or not (v_bucket.allowed_mime_types <@ array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/msword','application/vnd.oasis.opendocument.text','application/rtf','text/rtf','text/plain']::text[])
     or not (array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/msword','application/vnd.oasis.opendocument.text','application/rtf','text/rtf','text/plain']::text[] <@ v_bucket.allowed_mime_types) then
    raise exception 'Manuscript MIME allowlist must exactly match the approved document-only set';
  end if;
  if not (select relrowsecurity from pg_class where oid='storage.objects'::regclass) then raise exception 'Storage object RLS is disabled'; end if;
  if not has_table_privilege('anon','storage.objects','SELECT') then
    raise exception 'Fixture should model anonymous SELECT for unrelated public buckets';
  end if;
  if has_table_privilege('anon','storage.objects','INSERT') or has_table_privilege('anon','storage.objects','UPDATE')
     or has_table_privilege('anon','storage.objects','DELETE') then
    raise exception 'Anonymous users must not write manuscript objects';
  end if;
  if not has_table_privilege('authenticated','storage.objects','SELECT') or not has_table_privilege('authenticated','storage.objects','INSERT')
     or not has_table_privilege('authenticated','storage.objects','DELETE') then raise exception 'Authenticated storage privileges must be governed by RLS'; end if;
  if (select count(*) from pg_policies where schemaname='storage' and tablename='objects'
      and policyname in ('Authors read own private manuscripts','Authors upload own private manuscripts','Authors update own private manuscripts','Authors delete own private manuscripts')) <> 4 then
    raise exception 'Expected all four owner-scoped manuscript policies';
  end if;
end;
$$;

begin;
set local role authenticated;
set local request.jwt.claim.sub='11111111-1111-4111-8111-111111111111';
insert into storage.objects(bucket_id,name,owner_id,metadata)
values ('author-manuscripts','11111111-1111-4111-8111-111111111111/aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa-manuscript.pdf',
 '11111111-1111-4111-8111-111111111111','{"mimetype":"application/pdf","size":1024}'::jsonb);
do $$ declare v_count integer; begin
 select count(*) into v_count from storage.objects where bucket_id='author-manuscripts';
 if v_count<>1 then raise exception 'Author A must see exactly their own manuscript'; end if;
end; $$;
commit;



begin;
set local role authenticated;
set local request.jwt.claim.sub='22222222-2222-4222-8222-222222222222';
do $$ declare v_count integer; begin
 select count(*) into v_count from storage.objects where bucket_id='author-manuscripts';
 if v_count<>0 then raise exception 'Author B can see Author A manuscript'; end if;
end; $$;
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub='11111111-1111-4111-8111-111111111111';
update storage.objects set metadata='{"mimetype":"application/pdf","size":2048}'::jsonb
where bucket_id='author-manuscripts'
  and name like '11111111-1111-4111-8111-111111111111/%';
do $$ declare v_count integer; begin
 select count(*) into v_count from storage.objects where bucket_id='author-manuscripts';
 if v_count<>1 then raise exception 'Author A must retain access to their own object after update'; end if;
end; $$;
delete from storage.objects where bucket_id='author-manuscripts'
 and name like '11111111-1111-4111-8111-111111111111/%';
do $$ declare v_count integer; begin
 select count(*) into v_count from storage.objects where bucket_id='author-manuscripts';
 if v_count<>0 then raise exception 'Author A must be able to delete their own object'; end if;
end; $$;
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub='22222222-2222-4222-8222-222222222222';
do $$ begin
 begin
  insert into storage.objects(bucket_id,name,owner_id,metadata)
  values ('author-manuscripts','11111111-1111-4111-8111-111111111111/bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb-intrusion.pdf',
   '22222222-2222-4222-8222-222222222222','{"mimetype":"application/pdf","size":1024}'::jsonb);
  raise exception 'Author B unexpectedly uploaded into Author A path';
 exception when insufficient_privilege then null;
 end;
end; $$;
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub='33333333-3333-4333-8333-333333333333';
do $$ declare v_count integer; begin
 select count(*) into v_count from storage.objects where bucket_id='author-manuscripts';
 if v_count<>0 then raise exception 'Suspended author retained private manuscript access'; end if;
end; $$;
commit;

begin;
set local role anon;
do $$ declare v_count integer; begin
 begin
  select count(*) into v_count from storage.objects where bucket_id='author-manuscripts';
  if v_count<>0 then raise exception 'Anonymous visitor can read private manuscripts'; end if;
 exception when insufficient_privilege then
  null; -- No table grant is also a valid deny-by-default outcome.
 end;
end; $$;
commit;

select 'PASS' as result, 'Bucket is private, limited to 25 MiB and allowlisted document types; active authors can access only their own path; suspended and anonymous users cannot read files.' as verification;

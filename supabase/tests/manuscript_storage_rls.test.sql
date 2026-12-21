-- ORVANIA Storage RLS tests. Run only against an isolated local Supabase stack
-- with Storage enabled. This tests the storage.objects policies, not malware scanning
-- or the trusted upload-finalization service (neither exists yet).
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

insert into auth.users (id, email)
values
 ('52000000-0000-4000-8000-000000000005','storage-author-one@orvania.test'),
 ('62000000-0000-4000-8000-000000000006','storage-author-two@orvania.test');
insert into public.authors (id,name,is_public)
values
 ('82000000-0000-4000-8000-000000000008','Storage Author One',false),
 ('92000000-0000-4000-8000-000000000009','Storage Author Two',false);
insert into public.author_accounts (auth_user_id,author_id,account_status)
values
 ('52000000-0000-4000-8000-000000000005','82000000-0000-4000-8000-000000000008','active'),
 ('62000000-0000-4000-8000-000000000006','92000000-0000-4000-8000-000000000009','active');
insert into public.manuscript_projects (id,author_id,title,language,status)
values
 ('a2000000-0000-4000-8000-00000000000a','82000000-0000-4000-8000-000000000008','Storage Project One','English','draft'),
 ('b2000000-0000-4000-8000-00000000000b','92000000-0000-4000-8000-000000000009','Storage Project Two','English','draft');
insert into public.manuscript_versions
 (id,project_id,author_id,version_number,original_filename,content_type,byte_size,storage_path)
values
 ('c2000000-0000-4000-8000-00000000000c',
  'a2000000-0000-4000-8000-00000000000a',
  '82000000-0000-4000-8000-000000000008',1,'storage-draft.pdf',
  'application/pdf',2048,
  '52000000-0000-4000-8000-000000000005/a2000000-0000-4000-8000-00000000000a/c2000000-0000-4000-8000-00000000000c/storage-draft.pdf');

select ok(
 exists(select 1 from storage.buckets
        where id='manuscripts-private' and public=false
          and file_size_limit=52428800),
 'manuscript bucket exists, is private, and has a 50 MiB limit'
);
select ok(
 exists(select 1 from pg_policies
        where schemaname='storage' and tablename='objects'
          and policyname='Authors can upload reserved manuscript versions'
          and cmd='INSERT'),
 'reserved-version upload policy is installed'
);
select ok(
 exists(select 1 from pg_policies
        where schemaname='storage' and tablename='objects'
          and policyname='Authors can read only finalized manuscript versions'
          and cmd='SELECT'),
 'finalized-version read policy is installed'
);

set local role authenticated;
set local "request.jwt.claim.sub" = '52000000-0000-4000-8000-000000000005';

select lives_ok(
 $$insert into storage.objects (bucket_id,name,owner_id,metadata)
   values (
    'manuscripts-private',
    '52000000-0000-4000-8000-000000000005/a2000000-0000-4000-8000-00000000000a/c2000000-0000-4000-8000-00000000000c/storage-draft.pdf',
    '52000000-0000-4000-8000-000000000005',
    '{"mimetype":"application/pdf","size":2048}'::jsonb
   )$$,
 'active author can upload only the exact reserved object path'
);

select is(
 (select count(*)::bigint from storage.objects
  where bucket_id='manuscripts-private'),
 0::bigint,
 'author cannot read an object while its version remains reserved'
);

reset role;
update public.manuscript_versions
set upload_status='stored'
where id='c2000000-0000-4000-8000-00000000000c';

set local role authenticated;
set local "request.jwt.claim.sub" = '52000000-0000-4000-8000-000000000005';

select is(
 (select count(*)::bigint from storage.objects
  where bucket_id='manuscripts-private'),
 1::bigint,
 'author can read the object only after trusted finalization marks it stored'
);

update storage.objects
set metadata='{"mimetype":"application/pdf","size":1}'::jsonb
where bucket_id='manuscripts-private';

select is(
 (select count(*)::bigint from storage.objects
  where bucket_id='manuscripts-private'
    and metadata='{"mimetype":"application/pdf","size":2048}'::jsonb),
 1::bigint,
 'author cannot overwrite or mutate an immutable stored object'
);

delete from storage.objects where bucket_id='manuscripts-private';

select is(
 (select count(*)::bigint from storage.objects
  where bucket_id='manuscripts-private'),
 1::bigint,
 'author cannot delete an immutable stored object'
);

set local "request.jwt.claim.sub" = '62000000-0000-4000-8000-000000000006';

select is(
 (select count(*)::bigint from storage.objects
  where bucket_id='manuscripts-private'),
 0::bigint,
 'second author cannot read the first author manuscript object'
);

select throws_ok(
 $$insert into storage.objects (bucket_id,name,owner_id,metadata)
   values (
    'manuscripts-private',
    '52000000-0000-4000-8000-000000000005/a2000000-0000-4000-8000-00000000000a/c2000000-0000-4000-8000-00000000000c/forged-copy.pdf',
    '62000000-0000-4000-8000-000000000006',
    '{"mimetype":"application/pdf","size":2048}'::jsonb
   )$$,
 '42501',null,
 'second author cannot upload into the first author reservation path'
);

reset role;
select * from finish();
rollback;

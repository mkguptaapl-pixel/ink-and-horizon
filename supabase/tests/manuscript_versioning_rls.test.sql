-- ORVANIA manuscript version tenant-isolation tests.
-- Run only in the disposable local Supabase database.
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

insert into auth.users (id, email)
values
 ('51000000-0000-4000-8000-000000000005','version-author-one@orvania.test'),
 ('61000000-0000-4000-8000-000000000006','version-author-two@orvania.test');
insert into public.authors (id,name,is_public)
values
 ('81000000-0000-4000-8000-000000000008','Version Author One',false),
 ('91000000-0000-4000-8000-000000000009','Version Author Two',false);
insert into public.author_accounts (auth_user_id,author_id,account_status)
values
 ('51000000-0000-4000-8000-000000000005','81000000-0000-4000-8000-000000000008','active'),
 ('61000000-0000-4000-8000-000000000006','91000000-0000-4000-8000-000000000009','active');
insert into public.manuscript_projects (id,author_id,title,language,status)
values
 ('a1000000-0000-4000-8000-00000000000a','81000000-0000-4000-8000-000000000008','Version Project One','English','draft'),
 ('b1000000-0000-4000-8000-00000000000b','91000000-0000-4000-8000-000000000009','Version Project Two','English','draft');

set local role authenticated;
set local "request.jwt.claim.sub" = '51000000-0000-4000-8000-000000000005';

select lives_ok(
 $$insert into public.manuscript_versions
 (id,project_id,author_id,version_number,original_filename,content_type,byte_size,storage_path)
 values ('c1000000-0000-4000-8000-00000000000c',
 'a1000000-0000-4000-8000-00000000000a',
 '81000000-0000-4000-8000-000000000008',1,'draft.pdf','application/pdf',2048,
 '51000000-0000-4000-8000-000000000005/a1000000-0000-4000-8000-00000000000a/c1000000-0000-4000-8000-00000000000c/draft.pdf')$$,
 'active author can reserve a version for own draft project'
);

select is((select count(*)::bigint from public.manuscript_versions),1::bigint,
 'author can read own reserved version');

select throws_ok(
 $$insert into public.manuscript_versions
 (id,project_id,author_id,version_number,original_filename,content_type,byte_size,storage_path)
 values ('d1000000-0000-4000-8000-00000000000d',
 'b1000000-0000-4000-8000-00000000000b',
 '91000000-0000-4000-8000-000000000009',1,'other.pdf','application/pdf',2048,
 '51000000-0000-4000-8000-000000000005/b1000000-0000-4000-8000-00000000000b/d1000000-0000-4000-8000-00000000000d/other.pdf')$$,
 '42501',null,'author cannot reserve a version for another author'
);

select throws_ok(
 $$insert into public.manuscript_versions
 (id,project_id,author_id,version_number,original_filename,content_type,byte_size,storage_path)
 values ('e1000000-0000-4000-8000-00000000000e',
 'a1000000-0000-4000-8000-00000000000a',
 '81000000-0000-4000-8000-000000000008',2,'bad.exe','application/octet-stream',2048,
 '51000000-0000-4000-8000-000000000005/a1000000-0000-4000-8000-00000000000a/e1000000-0000-4000-8000-00000000000e/bad.exe')$$,
 '23514',null,'unsupported content type is rejected'
);

select throws_ok(
 $$insert into public.manuscript_versions
 (id,project_id,author_id,version_number,original_filename,content_type,byte_size,storage_path)
 values ('f1000000-0000-4000-8000-00000000000f',
 'a1000000-0000-4000-8000-00000000000a',
 '81000000-0000-4000-8000-000000000008',2,'oversize.pdf','application/pdf',52428801,
 '51000000-0000-4000-8000-000000000005/a1000000-0000-4000-8000-00000000000a/f1000000-0000-4000-8000-00000000000f/oversize.pdf')$$,
 '23514',null,'files above 50 MiB are rejected'
);

select throws_ok(
 $$insert into public.manuscript_versions
 (id,project_id,author_id,version_number,original_filename,content_type,byte_size,storage_path)
 values ('01000000-0000-4000-8000-000000000010',
 'a1000000-0000-4000-8000-00000000000a',
 '81000000-0000-4000-8000-000000000008',2,'wrong-path.pdf','application/pdf',2048,
 '61000000-0000-4000-8000-000000000006/a1000000-0000-4000-8000-00000000000a/01000000-0000-4000-8000-000000000010/wrong-path.pdf')$$,
 '42501',null,'author cannot reserve a path under another user UUID'
);

select throws_ok(
 $$update public.manuscript_versions set upload_status='stored'
   where id='c1000000-0000-4000-8000-00000000000c'$$,
 '42501',null,'author cannot self-assert that upload completed'
);

select throws_ok(
 $$delete from public.manuscript_versions
   where id='c1000000-0000-4000-8000-00000000000c'$$,
 '42501',null,'author cannot delete historical version metadata'
);

set local "request.jwt.claim.sub" = '61000000-0000-4000-8000-000000000006';
select is((select count(*)::bigint from public.manuscript_versions),0::bigint,
 'second author cannot read first author version metadata');

select throws_ok(
 $$insert into public.manuscript_versions
 (id,project_id,author_id,version_number,original_filename,content_type,byte_size,storage_path)
 values ('02000000-0000-4000-8000-000000000020',
 'a1000000-0000-4000-8000-00000000000a',
 '81000000-0000-4000-8000-000000000008',2,'foreign.pdf','application/pdf',2048,
 '61000000-0000-4000-8000-000000000006/a1000000-0000-4000-8000-00000000000a/02000000-0000-4000-8000-000000000020/foreign.pdf')$$,
 '42501',null,'second author cannot reserve first author project version');

reset role;
select throws_ok(
 $$delete from public.manuscript_projects where id='a1000000-0000-4000-8000-00000000000a'$$,
 '23503',null,'project deletion cannot cascade-delete immutable manuscript version history'
);
select throws_ok(
 $$delete from public.authors where id='81000000-0000-4000-8000-000000000008'$$,
 '23503',null,'author deletion cannot cascade-delete project manuscript version history'
);
select is((select upload_status from public.manuscript_versions
 where id='c1000000-0000-4000-8000-00000000000c'),'reserved',
 'upload status remains reserved until trusted server finalizes storage');
select * from finish();
rollback;

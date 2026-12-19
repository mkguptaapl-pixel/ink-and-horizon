\set ON_ERROR_STOP on
\ir setup.sql

-- Existing public bucket must be forced private even when its row pre-existed.
do $block$
begin
  if (select public from storage.buckets where id='orvania-manuscripts') is distinct from false then
    raise exception 'Legacy manuscript bucket remains public';
  end if;
end $block$;

-- Author A: own rows visible, Author B's private rows hidden.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
do $$
begin
  if (select count(*) from public.author_accounts) <> 1 then raise exception 'Author A can see mappings other than own'; end if;
  if (select count(*) from public.books where title = 'Author B private title') <> 0 then raise exception 'Author A can see Author B private book'; end if;
  if (select count(*) from public.manuscript_projects where id='30000000-0000-4000-8000-000000000002') <> 0 then raise exception 'Author A can see Author B project'; end if;
  if (select count(*) from public.manuscript_projects where id='30000000-0000-4000-8000-000000000001') <> 1 then raise exception 'Author A cannot see own project'; end if;
end $$;

-- Author A can create own project, but cannot assign another author's identity.
insert into public.manuscript_projects(author_id,title)
values ('20000000-0000-4000-8000-000000000001','A new project')
returning id as project_a_new_id \gset
select set_config('orvania.test.project_a_new_id', :'project_a_new_id', false);
do $$
begin
  begin
    insert into public.manuscript_projects(author_id,title)
    values ('20000000-0000-4000-8000-000000000002','forbidden cross-owner project');
    raise exception 'Cross-owner project insert unexpectedly succeeded';
  exception when insufficient_privilege then null; end;
end $$;

-- Browser Authors cannot manufacture version metadata. Only a trusted
-- quarantine/scan service may insert immutable version rows after object validation.
do $orvania_test$
begin
  begin
    insert into public.manuscript_versions
    (id,project_id,version_number,storage_path,original_filename,media_type,byte_size,uploaded_by)
    values
    ('40000000-0000-4000-8000-000000000011', current_setting('orvania.test.project_a_new_id')::uuid,1,
     '00000000-0000-4000-8000-000000000001/' || current_setting('orvania.test.project_a_new_id') || '/40000000-0000-4000-8000-000000000011/original.txt',
     'draft.txt','text/plain',10,'00000000-0000-4000-8000-000000000001');
    raise exception 'Author version metadata INSERT unexpectedly succeeded';
  exception when insufficient_privilege then null; end;
  if (select count(*) from public.manuscript_versions
      where id='40000000-0000-4000-8000-000000000011') <> 0 then
    raise exception 'Denied version metadata INSERT left a row behind';
  end if;
end $orvania_test$;

-- A pre-existing legacy object remains stored, but restrictive policy hides it.
-- Even the broad permissive fixture policy cannot bypass the restrictive deny.
do $block$
begin
  if (select count(*) from storage.objects where bucket_id='orvania-manuscripts') <> 0 then
    raise exception 'Legacy manuscript object visible to an authenticated client';
  end if;
  begin
    insert into storage.objects(bucket_id,name) values
    ('orvania-manuscripts','00000000-0000-4000-8000-000000000001/' || current_setting('orvania.test.project_a_new_id') || '/49999999-0000-4000-8000-000000000011/original.txt');
    raise exception 'Legacy direct upload unexpectedly succeeded';
  exception when insufficient_privilege then null; end;
end $block$;
reset role;

-- Anonymous browser clients are also denied access to the legacy bucket.
set role anon;
do $block$
begin
  if (select count(*) from storage.objects where bucket_id='orvania-manuscripts') <> 0 then
    raise exception 'Anonymous client can read a legacy manuscript object';
  end if;
  begin
    insert into storage.objects(bucket_id,name) values
    ('orvania-manuscripts','anonymous/forbidden/original.txt');
    raise exception 'Anonymous client can upload to the legacy manuscript bucket';
  exception when insufficient_privilege then null; end;
end $block$;
-- Dedicated quarantine and clean buckets must remain private and browser-inaccessible.
do $bucket_config$
begin
  if (select count(*) from storage.buckets
      where id in ('orvania-manuscript-quarantine','orvania-manuscripts-clean')
        and public = false and file_size_limit = 52428800) <> 2 then
    raise exception 'Dedicated manuscript buckets are missing, public, or incorrectly limited';
  end if;
end $bucket_config$;

set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
do $bucket_author$
begin
  if (select count(*) from storage.objects
      where bucket_id in ('orvania-manuscript-quarantine','orvania-manuscripts-clean')) <> 0 then
    raise exception 'Authenticated author can read dedicated manuscript bucket objects';
  end if;
  begin
    insert into storage.objects(bucket_id,name)
    values ('orvania-manuscript-quarantine','author-a/forbidden.txt');
    raise exception 'Authenticated author uploaded to quarantine bucket';
  exception when insufficient_privilege then null; end;
  begin
    insert into storage.objects(bucket_id,name)
    values ('orvania-manuscripts-clean','author-a/forbidden.txt');
    raise exception 'Authenticated author uploaded to clean bucket';
  exception when insufficient_privilege then null; end;
end $bucket_author$;
reset role;

set role anon;
do $bucket_anon$
begin
  if (select count(*) from storage.objects
      where bucket_id in ('orvania-manuscript-quarantine','orvania-manuscripts-clean')) <> 0 then
    raise exception 'Anonymous client can read dedicated manuscript bucket objects';
  end if;
  begin
    insert into storage.objects(bucket_id,name)
    values ('orvania-manuscript-quarantine','anonymous/forbidden.txt');
    raise exception 'Anonymous client uploaded to quarantine bucket';
  exception when insufficient_privilege then null; end;
  begin
    insert into storage.objects(bucket_id,name)
    values ('orvania-manuscripts-clean','anonymous/forbidden.txt');
    raise exception 'Anonymous client uploaded to clean bucket';
  exception when insufficient_privilege then null; end;
end $bucket_anon$;
reset role;

reset role;

-- Author B cannot see A's records, forge version metadata, or upload under A's project path.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false);
do $orvania_author_b$
begin
  if (select count(*) from public.manuscript_projects where id=current_setting('orvania.test.project_a_new_id')::uuid) <> 0 then
    raise exception 'Author B can see Author A project';
  end if;
  begin
    insert into public.manuscript_versions
    (id,project_id,version_number,storage_path,original_filename,media_type,byte_size,uploaded_by)
    values
    ('40000000-0000-4000-8000-000000000012', current_setting('orvania.test.project_a_new_id')::uuid,1,
     '00000000-0000-4000-8000-000000000002/' || current_setting('orvania.test.project_a_new_id') || '/40000000-0000-4000-8000-000000000012/original.txt',
     'forged-test.txt','text/plain',10,'00000000-0000-4000-8000-000000000002');
    raise exception 'Author B cross-author version metadata INSERT unexpectedly succeeded';
  exception when insufficient_privilege then null; end;
  if (select count(*) from public.manuscript_versions
      where id='40000000-0000-4000-8000-000000000012') <> 0 then
    raise exception 'Denied cross-author version metadata INSERT left a row behind';
  end if;
  begin
    insert into storage.objects(bucket_id,name) values
    ('orvania-manuscripts','00000000-0000-4000-8000-000000000001/' || current_setting('orvania.test.project_a_new_id') || '/49999999-0000-4000-8000-000000000012/original.txt');
    raise exception 'Cross-author Storage insert unexpectedly succeeded';
  exception when insufficient_privilege then null; end;
end $orvania_author_b$;
reset role;

-- Suspended accounts cannot enter the author workspace.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',false);
do $$
begin
  if (select count(*) from public.author_accounts) <> 1 then raise exception 'Suspended author should only see own mapping'; end if;
  if (select count(*) from public.manuscript_projects) <> 0 then raise exception 'Suspended author can see projects'; end if;
  begin
    insert into public.manuscript_projects(author_id,title)
    values ('20000000-0000-4000-8000-000000000003','suspended insert');
    raise exception 'Suspended author project insert unexpectedly succeeded';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

-- Editors cannot enumerate author mappings or provision them; admins can.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',false);
do $$
begin
  if (select count(*) from public.author_accounts) <> 0 then raise exception 'Editor can enumerate author mappings'; end if;
  begin
    insert into public.author_accounts(auth_user_id,author_id,account_status)
    values ('00000000-0000-4000-8000-000000000004','20000000-0000-4000-8000-000000000003','active');
    raise exception 'Editor provisioned author mapping';
  exception when insufficient_privilege then null; end;
end $$;
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',false);
do $$
begin
  if (select count(*) from public.author_accounts) <> 3 then raise exception 'Admin cannot view all author mappings'; end if;
end $$;
reset role;

select 'Supabase migration-chain and RLS integration tests passed; legacy client Storage access blocked.' as result;

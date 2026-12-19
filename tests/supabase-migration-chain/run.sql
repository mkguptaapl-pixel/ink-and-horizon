\set ON_ERROR_STOP on
\ir setup.sql

-- Browser roles must never inherit non-DML table privileges that bypass RLS.
-- Reproduce the live project's broad books ACL and postgres default ACL.
create table public.orvania_acl_probe (id integer primary key);
do $orvania_table_acl$
declare
  table_name text;
  role_name text;
begin
  foreach table_name in array array[
    'public.admin_users',
    'public.author_accounts',
    'public.authors',
    'public.books',
    'public.manuscript_projects',
    'public.manuscript_versions',
    'public.orvania_acl_probe'
  ] loop
    foreach role_name in array array['anon','authenticated'] loop
      if has_table_privilege(role_name, table_name, 'TRUNCATE') then
        raise exception '% retains TRUNCATE on %', role_name, table_name;
      end if;
      if has_table_privilege(role_name, table_name, 'REFERENCES') then
        raise exception '% retains REFERENCES on %', role_name, table_name;
      end if;
      if has_table_privilege(role_name, table_name, 'TRIGGER') then
        raise exception '% retains TRIGGER on %', role_name, table_name;
      end if;
    end loop;
  end loop;
end;
$orvania_table_acl$;


-- Anonymous catalogue reads must work without any callable SECURITY DEFINER helper.
set role anon;
do $orvania_anon_catalogue$
begin
  if (select count(*) from public.authors where id='20000000-0000-4000-8000-000000000004') <> 1 then
    raise exception 'Anonymous client cannot read a public author';
  end if;
  if (select count(*) from public.authors where id='20000000-0000-4000-8000-000000000001') <> 0 then
    raise exception 'Anonymous client can read a private author';
  end if;
  if (select count(*) from public.books where id='21000000-0000-4000-8000-000000000004') <> 1 then
    raise exception 'Anonymous client cannot read a published book';
  end if;
  if (select count(*) from public.books where status='draft') <> 0 then
    raise exception 'Anonymous client can read draft books';
  end if;
  if has_schema_privilege('anon','private','USAGE') then
    raise exception 'Anonymous client has usage on private helper schema';
  end if;
  if exists (
    select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='private' and p.proname='is_orvania_admin'
      and has_function_privilege('anon',p.oid,'EXECUTE')
  ) then
    raise exception 'Anonymous client can execute private admin helper';
  end if;
  if to_regprocedure('public.is_orvania_admin()') is not null then
    raise exception 'Legacy public admin helper remains exposed';
  end if;
end;
$orvania_anon_catalogue$;
reset role;

-- A normal author keeps public catalogue and own-book reads, but gets no staff helper access.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',false);
do $orvania_author_catalogue$
begin
  if private.is_orvania_admin() then raise exception 'Author was incorrectly treated as staff'; end if;
  if private.is_orvania_admin_only() then raise exception 'Author was incorrectly treated as admin'; end if;
  if private.is_orvania_account_manager() then raise exception 'Author was incorrectly treated as account manager'; end if;
  if (select count(*) from public.authors where id='20000000-0000-4000-8000-000000000004') <> 1 then
    raise exception 'Authenticated author cannot read public author';
  end if;
  if (select count(*) from public.authors where id='20000000-0000-4000-8000-000000000001') <> 0 then
    raise exception 'Author can read private author profile outside own policy';
  end if;
  if (select count(*) from public.books where id='21000000-0000-4000-8000-000000000004') <> 1 then
    raise exception 'Authenticated author cannot read published book';
  end if;
  if (select count(*) from public.books where id='21000000-0000-4000-8000-000000000001') <> 1 then
    raise exception 'Author cannot read own draft book';
  end if;
  if (select count(*) from public.books where id='21000000-0000-4000-8000-000000000002') <> 0 then
    raise exception 'Author can read another author draft book';
  end if;
end;
$orvania_author_catalogue$;
reset role;

-- Editor can view all catalogue records but is not an Admin/account manager.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',false);
do $orvania_editor_catalogue$
begin
  if not private.is_orvania_admin() then raise exception 'Editor staff helper should return true'; end if;
  if private.is_orvania_admin_only() then raise exception 'Editor must not pass Admin-only helper'; end if;
  if private.is_orvania_account_manager() then raise exception 'Editor must not pass account-manager helper'; end if;
  if (select count(*) from public.authors) <> 4 then raise exception 'Editor cannot read all author profiles'; end if;
  if (select count(*) from public.books) <> 4 then raise exception 'Editor cannot read all books'; end if;
end;
$orvania_editor_catalogue$;
reset role;

-- Admin can view all catalogue records and passes all three role helpers.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',false);
do $orvania_admin_catalogue$
begin
  if not private.is_orvania_admin() then raise exception 'Admin staff helper should return true'; end if;
  if not private.is_orvania_admin_only() then raise exception 'Admin-only helper should return true'; end if;
  if not private.is_orvania_account_manager() then raise exception 'Admin account-manager helper should return true'; end if;
  if (select count(*) from public.authors) <> 4 then raise exception 'Admin cannot read all author profiles'; end if;
  if (select count(*) from public.books) <> 4 then raise exception 'Admin cannot read all books'; end if;
end;
$orvania_admin_catalogue$;
reset role;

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
returning id as new_project_id \gset
select set_config('orvania.project_a_new_id', :'new_project_id', false);
do $$
begin
  begin
    insert into public.manuscript_projects(author_id,title)
    values ('20000000-0000-4000-8000-000000000002','forbidden cross-owner project');
    raise exception 'Cross-owner project insert unexpectedly succeeded';
  exception when insufficient_privilege then null; end;
end $$;

-- Browser Authors cannot manufacture version metadata. Only a trusted
-- quarantine/scan backend may insert immutable version rows after object validation.
do $orvania_test$
begin
  begin
    insert into public.manuscript_versions
    (id,project_id,version_number,storage_path,original_filename,media_type,byte_size,uploaded_by)
    values
    ('40000000-0000-4000-8000-000000000011', current_setting('orvania.project_a_new_id')::uuid,1,
     '00000000-0000-4000-8000-000000000001/' || current_setting('orvania.project_a_new_id') || '/40000000-0000-4000-8000-000000000011/original.txt',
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
    ('orvania-manuscripts','00000000-0000-4000-8000-000000000001/30000000-0000-4000-8000-000000000011/49999999-0000-4000-8000-000000000011/original.txt');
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
reset role;

-- Author B cannot see A's records or upload under A's project path.
set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',false);
do $$
begin
  if (select count(*) from public.manuscript_projects where id=current_setting('orvania.project_a_new_id')::uuid) <> 0 then raise exception 'Author B can see Author A project'; end if;
  begin
    insert into storage.objects(bucket_id,name) values
    ('orvania-manuscripts','00000000-0000-4000-8000-000000000001/' || current_setting('orvania.project_a_new_id') || '/49999999-0000-4000-8000-000000000012/original.txt');
    raise exception 'Cross-author Storage insert unexpectedly succeeded';
  exception when insufficient_privilege then null; end;
end $$;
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
declare affected integer;
begin
  if (select count(*) from public.author_accounts) <> 0 then raise exception 'Editor can enumerate author mappings'; end if;
  begin
    insert into public.author_accounts(auth_user_id,author_id,account_status)
    values ('00000000-0000-4000-8000-000000000004','20000000-0000-4000-8000-000000000003','active');
    raise exception 'Editor provisioned author mapping';
  exception when insufficient_privilege then null; end;

  delete from public.authors where id='20000000-0000-4000-8000-000000000003';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'Editor DELETE on authors must be denied'; end if;

  delete from public.books where id='21000000-0000-4000-8000-000000000003';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'Editor DELETE on books must be denied'; end if;
end $$;
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',false);
do $$
declare affected integer;
begin
  if (select count(*) from public.author_accounts) <> 3 then raise exception 'Admin cannot view all author mappings'; end if;

  delete from public.books where id='21000000-0000-4000-8000-000000000003';
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'Admin DELETE on books should be allowed'; end if;

  delete from public.authors where id='20000000-0000-4000-8000-000000000003';
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'Admin DELETE on authors should be allowed'; end if;
end $$;
reset role;

do $$
begin
  if exists (select 1 from public.authors where id='20000000-0000-4000-8000-000000000003') then
    raise exception 'Admin DELETE did not remove author row';
  end if;
  if exists (select 1 from public.books where id='21000000-0000-4000-8000-000000000003') then
    raise exception 'Admin DELETE did not remove book row';
  end if;
end $$;

select 'Supabase migration-chain and RLS integration tests passed; legacy client Storage access blocked.' as result;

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

-- Append-only author version insert is constrained to own project/path/user.
insert into public.manuscript_versions
(id,project_id,version_number,storage_path,original_filename,media_type,byte_size,uploaded_by)
values
('40000000-0000-4000-8000-000000000011', :'new_project_id',1,
 '00000000-0000-4000-8000-000000000001/' || current_setting('orvania.project_a_new_id') || '/40000000-0000-4000-8000-000000000011/original.txt',
 'draft.txt','text/plain',10,'00000000-0000-4000-8000-000000000001');
do $$
begin
  begin
    update public.manuscript_versions set original_filename='tampered.txt'
    where id='40000000-0000-4000-8000-000000000011';
    raise exception 'Author version update unexpectedly succeeded';
  exception when insufficient_privilege then null; end;
end $$;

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


-- Public enquiry data and rate-limit RPC are never directly accessible to browser roles.
set role anon;
do $enquiry_anon$
begin
  begin
    perform count(*) from public.public_enquiries;
    raise exception 'Anonymous role can read public enquiries';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.public_enquiries(author_name,author_email,book_title,publishing_type,privacy_consented_at)
    values ('Attacker','attacker@example.test','Forbidden','Ebook',now());
    raise exception 'Anonymous role can insert public enquiries';
  exception when insufficient_privilege then null; end;
  begin
    perform public.consume_public_enquiry_rate_limit(repeat('a',64));
    raise exception 'Anonymous role can execute the rate-limit RPC';
  exception when insufficient_privilege then null; end;
end
$enquiry_anon$;
reset role;

set role authenticated;
do $enquiry_authenticated$
begin
  begin
    perform count(*) from public.public_enquiries;
    raise exception 'Authenticated browser role can read public enquiries';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.public_enquiries(author_name,author_email,book_title,publishing_type,privacy_consented_at)
    values ('Attacker','attacker@example.test','Forbidden','Ebook',now());
    raise exception 'Authenticated browser role can insert public enquiries';
  exception when insufficient_privilege then null; end;
  begin
    perform public.consume_public_enquiry_rate_limit(repeat('b',64));
    raise exception 'Authenticated browser role can execute the rate-limit RPC';
  exception when insufficient_privilege then null; end;
end
$enquiry_authenticated$;
reset role;

-- The server-only service role can insert, and the database enforces five attempts per 15 minutes.
set role service_role;
do $enquiry_service$
declare allowed boolean;
begin
  insert into public.public_enquiries(author_name,author_email,book_title,publishing_type,privacy_consented_at)
  values ('Test Author','test@example.test','Test Book','Print book',now());

  for i in 1..5 loop
    allowed := public.consume_public_enquiry_rate_limit(repeat('c',64));
    if not allowed then raise exception 'Rate limit blocked one of the first five requests'; end if;
  end loop;
  allowed := public.consume_public_enquiry_rate_limit(repeat('c',64));
  if allowed then raise exception 'Rate limit did not block the sixth request'; end if;
end
$enquiry_service$;
reset role;

select 'Supabase migration-chain, RLS, public enquiry access and rate-limit tests passed; legacy client Storage access blocked.' as result;

-- Public enquiry inbox: only Admin can read PII or update the workflow status.
-- The broad permissive fixture policies above must not bypass restrictive guards.
set role anon;
do $enquiry_inbox_anon$
begin
  begin
    perform count(*) from public.public_enquiries;
    raise exception 'Anonymous role can read enquiry inbox';
  exception when insufficient_privilege then null; end;
  begin
    update public.public_enquiries set status='closed';
    raise exception 'Anonymous role can update enquiry status';
  exception when insufficient_privilege then null; end;
end
$enquiry_inbox_anon$;
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',false);
do $enquiry_inbox_editor$
declare affected integer;
begin
  if (select count(*) from public.public_enquiries) <> 0 then
    raise exception 'Editor can read author enquiry PII despite restrictive policy';
  end if;

  update public.public_enquiries set status='closed';
  get diagnostics affected = row_count;
  if affected <> 0 then
    raise exception 'Editor changed enquiry status despite restrictive policy';
  end if;

  begin
    update public.public_enquiries set author_email='changed@example.test';
    raise exception 'Editor has column-level permission to alter enquiry PII';
  exception when insufficient_privilege then null; end;
end
$enquiry_inbox_editor$;
reset role;

set role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000005',false);
do $enquiry_inbox_admin$
declare affected integer;
begin
  if (select count(*) from public.public_enquiries) <> 1 then
    raise exception 'Admin cannot read the enquiry inbox';
  end if;

  update public.public_enquiries set status='in_review'
  where author_email='test@example.test';
  get diagnostics affected = row_count;
  if affected <> 1 then
    raise exception 'Admin cannot update enquiry workflow status';
  end if;

  begin
    update public.public_enquiries set author_email='changed@example.test';
    raise exception 'Admin browser role can alter immutable enquiry PII';
  exception when insufficient_privilege then null; end;
end
$enquiry_inbox_admin$;
reset role;

do $enquiry_inbox_final$
begin
  if (select status from public.public_enquiries where author_email='test@example.test') <> 'in_review' then
    raise exception 'Admin enquiry status change was not persisted';
  end if;
  if (select author_email from public.public_enquiries where book_title='Test Book') <> 'test@example.test' then
    raise exception 'Enquiry contact details changed unexpectedly';
  end if;
end
$enquiry_inbox_final$;

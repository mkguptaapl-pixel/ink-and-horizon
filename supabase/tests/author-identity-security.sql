-- Author identity and own-workspace RLS checks.
-- Runs only in the ephemeral PostgreSQL service created by CI.

do $$
declare
  v_rls boolean;
begin
  select c.relrowsecurity into v_rls
  from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
  where n.nspname='public' and c.relname='author_accounts';
  if coalesce(v_rls,false) is not true then raise exception 'author_accounts RLS is not enabled'; end if;

  if has_table_privilege('anon','public.author_accounts','SELECT')
     or has_table_privilege('anon','public.author_accounts','INSERT')
     or has_table_privilege('anon','public.author_accounts','UPDATE')
     or has_table_privilege('anon','public.author_accounts','DELETE') then
    raise exception 'Anonymous role must not access author_accounts';
  end if;
  if not has_table_privilege('authenticated','public.author_accounts','SELECT')
     or not has_table_privilege('authenticated','public.author_accounts','INSERT')
     or not has_table_privilege('authenticated','public.author_accounts','UPDATE')
     or not has_table_privilege('authenticated','public.author_accounts','DELETE') then
    raise exception 'Authenticated role needs RLS-governed privileges for author-account administration';
  end if;
  if has_function_privilege('anon','public.is_orvania_account_manager()','EXECUTE') then
    raise exception 'Anonymous role must not execute is_orvania_account_manager';
  end if;
  if has_function_privilege('anon','public.is_orvania_admin()','EXECUTE') then
    raise exception 'Anonymous role must not execute is_orvania_admin';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname='public' and tablename='authors'
      and policyname='Public can read visible authors' and cmd='SELECT'
      and roles @> array['anon','authenticated']::name[]
      and coalesce(qual,'') like '%is_public%'
      and coalesce(qual,'') not like '%is_orvania_admin%'
  ) then
    raise exception 'Public author visibility must not depend on an anonymous SECURITY DEFINER call';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname='public' and tablename='authors'
      and policyname='Admins can read all authors' and cmd='SELECT'
      and roles @> array['authenticated']::name[]
      and coalesce(qual,'') like '%is_orvania_admin%'
  ) then
    raise exception 'Authenticated staff must retain private author-profile access';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname='public' and tablename='books'
      and policyname='Public can read published books' and cmd='SELECT'
      and roles @> array['anon','authenticated']::name[]
      and coalesce(qual,'') like '%published%'
      and coalesce(qual,'') not like '%is_orvania_admin%'
  ) then
    raise exception 'Public book catalogue policy must not depend on the admin helper';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname='public' and tablename='books'
      and policyname='Admins can read all books' and cmd='SELECT'
      and roles @> array['authenticated']::name[]
      and coalesce(qual,'') like '%is_orvania_admin%'
  ) then
    raise exception 'Authenticated staff must retain private book access';
  end if;
  if not has_function_privilege('authenticated','public.is_orvania_account_manager()','EXECUTE') then
    raise exception 'Authenticated role is missing account-manager function execution';
  end if;

  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname='public' and tablename='author_accounts'
      and policyname='Authors can read own account mapping'
      and cmd='SELECT'
      and coalesce(qual,'') like '%auth.uid%'
      and coalesce(qual,'') like '%is_orvania_account_manager%'
  ) then raise exception 'Own-account mapping SELECT policy missing'; end if;

  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname='public' and tablename='author_accounts'
      and policyname='Admins can insert author account mappings' and cmd='INSERT'
  ) or not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname='public' and tablename='author_accounts'
      and policyname='Admins can update author account mappings' and cmd='UPDATE'
  ) or not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname='public' and tablename='author_accounts'
      and policyname='Admins can delete author account mappings' and cmd='DELETE'
  ) then
    raise exception 'Administrator author-account management policies are missing';
  end if;

  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname='public' and tablename='authors'
      and policyname='Authors can read their own profile' and cmd='SELECT'
  ) then raise exception 'Own private author-profile policy missing'; end if;

  if not exists (
    select 1 from pg_catalog.pg_trigger t
    join pg_catalog.pg_class c on c.oid=t.tgrelid
    join pg_catalog.pg_namespace n on n.oid=c.relnamespace
    where n.nspname='auth' and c.relname='users'
      and t.tgname='on_orvania_author_signup' and not t.tgisinternal
  ) then raise exception 'Author signup trigger missing'; end if;

  if not exists (select 1 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname='authors' and c.relrowsecurity)
     or not exists (select 1 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname='books' and c.relrowsecurity) then
    raise exception 'RLS must remain enabled on authors and books';
  end if;

  if not exists (select 1 from pg_catalog.pg_policies where schemaname='public' and tablename='books' and policyname='Authors can read own books' and cmd='SELECT') then
    raise exception 'Author-owned book read policy is missing';
  end if;
  if exists (select 1 from pg_catalog.pg_policies where schemaname='public' and tablename='books' and policyname in ('Authors can create their own books','Authors can update their own books','Authors can delete their own books')) then
    raise exception 'Authors must not create, publish, update or delete catalogue books in this release';
  end if;
end;
$$;

-- A signup with account_type=author gets a private profile. A staff account
-- without that marker does not get an author mapping or any staff privileges.
insert into auth.users(id,raw_user_meta_data) values
 ('11111111-1111-4111-8111-111111111111','{"full_name":"Author A","account_type":"author"}'),
 ('22222222-2222-4222-8222-222222222222','{"full_name":"Author B","account_type":"author"}'),
 ('33333333-3333-4333-8333-333333333333','{"full_name":"Suspended Author","account_type":"author"}'),
 ('44444444-4444-4444-8444-444444444444','{"full_name":"Staff Editor","account_type":"staff"}'),
 ('55555555-5555-4555-8555-555555555555','{"full_name":"Staff Admin","account_type":"staff"}');

insert into public.admin_users(user_id,role) values
 ('44444444-4444-4444-8444-444444444444','editor'),
 ('55555555-5555-4555-8555-555555555555','admin');

do $$
declare
  v_count integer;
begin
  select count(*) into v_count from public.author_accounts;
  if v_count <> 3 then raise exception 'Expected exactly 3 author mappings, got %',v_count; end if;
  if exists (select 1 from public.author_accounts where auth_user_id='44444444-4444-4444-8444-444444444444') then
    raise exception 'Staff identity must not receive an author mapping';
  end if;
  if exists (select 1 from public.authors a join public.author_accounts aa on aa.author_id=a.id where aa.auth_user_id='11111111-1111-4111-8111-111111111111' and a.is_public) then
    raise exception 'New author profile must be private by default';
  end if;
end;
$$;

insert into public.books(title,author_id,genre,status)
select 'Author A private draft',author_id,'Fiction','draft'
from public.author_accounts where auth_user_id='11111111-1111-4111-8111-111111111111';
insert into public.books(title,author_id,genre,status)
select 'Author B private draft',author_id,'Poetry','draft'
from public.author_accounts where auth_user_id='22222222-2222-4222-8222-222222222222';
insert into public.books(title,author_id,genre,status)
select 'Suspended author private draft',author_id,'Fiction','draft'
from public.author_accounts where auth_user_id='33333333-3333-4333-8333-333333333333';
insert into public.books(title,author_id,genre,status) values ('Public catalogue title',null,'Fiction','published');

update public.author_accounts set account_status='suspended'
where auth_user_id='33333333-3333-4333-8333-333333333333';

begin;
set local role authenticated;
set local request.jwt.claim.sub='11111111-1111-4111-8111-111111111111';
do $$
declare v_count integer;
begin
 select count(*) into v_count from public.author_accounts;
 if v_count<>1 then raise exception 'Author A should see only one account mapping'; end if;
 select count(*) into v_count from public.books where status='draft';
 if v_count<>1 then raise exception 'Author A should see only their own draft'; end if;
 select count(*) into v_count from public.authors;
 if v_count<>1 then raise exception 'Author A should see only their private profile'; end if;
end;
$$;
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub='22222222-2222-4222-8222-222222222222';
do $$
declare v_count integer;
begin
 select count(*) into v_count from public.books where status='draft';
 if v_count<>1 then raise exception 'Author B should see only their own draft'; end if;
end;
$$;
commit;

begin;
set local role authenticated;
set local request.jwt.claim.sub='33333333-3333-4333-8333-333333333333';
do $$
declare v_count integer;
begin
 select count(*) into v_count from public.books where status='draft';
 if v_count<>0 then raise exception 'Suspended author must not see private drafts'; end if;
 select count(*) into v_count from public.books where status='published';
 if v_count<>1 then raise exception 'Suspended author should retain public catalogue visibility'; end if;
end;
$$;
commit;

begin;
set local role anon;
do $$
declare v_count integer;
begin
 select count(*) into v_count from public.books;
 if v_count<>1 then raise exception 'Anonymous visitor must see published catalogue only'; end if;
end;
$$;
commit;

select 'PASS' as result,
 'Signup creates private author profiles; staff are not auto-provisioned as authors; each author sees only their own private records; suspended accounts lose private workspace access.' as verification;

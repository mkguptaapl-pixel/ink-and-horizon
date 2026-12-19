-- Administrator authorization helper execution and anonymous catalogue checks.
-- Ephemeral PostgreSQL CI only.
-- Verify anonymous/public execution is removed while authenticated RLS execution remains.

do $$
declare
  v_name text;
  v_oid oid;
  v_required text[] := array['is_orvania_admin','is_orvania_account_manager'];
  v_optional text[] := array['is_orvania_admin_only'];
  v_config text[];
begin
  foreach v_name in array v_required || v_optional loop
    select p.oid,p.proconfig into v_oid,v_config
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public'
      and p.proname=v_name
      and pg_catalog.pg_get_function_identity_arguments(p.oid)='';

    if v_oid is null then
      if v_name = any(v_required) then
        raise exception 'Required helper public.%() is missing',v_name;
      end if;
      continue;
    end if;

    if not (select p.prosecdef from pg_catalog.pg_proc p where p.oid=v_oid) then
      raise exception 'Expected public.%() to remain SECURITY DEFINER',v_name;
    end if;
    if has_function_privilege('anon',v_oid,'EXECUTE') then
      raise exception 'Anonymous/PUBLIC execution must be revoked for public.%()',v_name;
    end if;
    if not has_function_privilege('authenticated',v_oid,'EXECUTE') then
      raise exception 'Authenticated execution must remain available for public.%()',v_name;
    end if;
    if not coalesce('search_path=""'=any(v_config),false) then
      raise exception 'Empty search_path must be pinned for public.%(); got %',v_name,v_config;
    end if;
  end loop;
end;
$$;

-- Assert that the authenticated policies still use the administrator helper,
-- while anon receives narrowly scoped public-only policies.
do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname='public' and tablename='authors'
      and policyname='Public can read visible authors'
      and roles=array['authenticated']::name[]
      and coalesce(qual,'') like '%is_orvania_admin%'
  ) then
    raise exception 'Authenticated author visibility/admin policy is missing or incorrect';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname='public' and tablename='authors'
      and policyname='Anonymous can read visible authors'
      and roles=array['anon']::name[]
      and coalesce(qual,'') like '%is_public%'
      and coalesce(qual,'') not like '%is_orvania_admin%'
  ) then
    raise exception 'Anonymous author policy must expose only public authors without admin helper';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname='public' and tablename='books'
      and policyname='Public can read published books'
      and roles=array['authenticated']::name[]
      and coalesce(qual,'') like '%is_orvania_admin%'
  ) then
    raise exception 'Authenticated book visibility/admin policy is missing or incorrect';
  end if;
  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname='public' and tablename='books'
      and policyname='Anonymous can read published books'
      and roles=array['anon']::name[]
      and coalesce(qual,'') like '%published%'
      and coalesce(qual,'') not like '%is_orvania_admin%'
  ) then
    raise exception 'Anonymous book policy must expose only published books without admin helper';
  end if;
end;
$$;

-- Exercise the public read path as anon, not just policy metadata.
insert into public.authors (name,is_public)
values ('ORVANIA CI Public Author',true),('ORVANIA CI Private Author',false);
insert into public.books (title,status)
values ('ORVANIA CI Published Book','published'),('ORVANIA CI Draft Book','draft');

set role anon;
do $$
begin
  if (select count(*) from public.authors where name like 'ORVANIA CI % Author') <> 1 then
    raise exception 'Anonymous author read must return only the public author fixture';
  end if;
  if (select count(*) from public.books where title like 'ORVANIA CI % Book') <> 1 then
    raise exception 'Anonymous book read must return only the published book fixture';
  end if;
end;
$$;
reset role;

select 'PASS' as result,
 'Admin helpers deny anon execution; authenticated policies retain admin checks; anonymous catalogue reads expose only public authors and published books.' as verification;

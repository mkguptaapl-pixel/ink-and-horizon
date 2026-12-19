-- Administrator authorization helper execution checks. Ephemeral PostgreSQL CI only.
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
    if has_function_privilege('anon',v_oid,'EXECUTE')
       or has_function_privilege('public',v_oid,'EXECUTE') then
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

select 'PASS' as result,
 'Tracked admin authorization helpers deny anonymous execution, retain authenticated RLS execution, and pin an empty search_path; optional legacy helper is hardened when present.' as verification;

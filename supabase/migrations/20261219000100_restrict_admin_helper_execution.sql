-- ORVANIA PUBLISHING: restrict administrator authorization helpers to signed-in users.
-- The two tracked helpers are required. is_orvania_admin_only() is an optional
-- legacy helper found on the hosted test project but is not part of the
-- repository's baseline schema; harden it when present, without inventing it.
-- Preserve authenticated execution required by RLS policies and staff RPCs.

begin;

do $$
declare
  v_name text;
  v_oid oid;
  v_required text[] := array['is_orvania_admin','is_orvania_account_manager'];
  v_optional text[] := array['is_orvania_admin_only'];
begin
  foreach v_name in array v_required || v_optional loop
    select p.oid into v_oid
    from pg_catalog.pg_proc p
    join pg_catalog.pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public'
      and p.proname=v_name
      and pg_catalog.pg_get_function_identity_arguments(p.oid)=''
      and p.prosecdef;

    if v_oid is null and v_name = any(v_required) then
      raise exception 'Required zero-argument SECURITY DEFINER helper public.%() was not found; refusing partial hardening.',v_name;
    elsif v_oid is null then
      continue;
    end if;

    execute pg_catalog.format('alter function public.%I() set search_path = %L',v_name,'');
    execute pg_catalog.format('revoke all on function public.%I() from public, anon',v_name);
    execute pg_catalog.format('grant execute on function public.%I() to authenticated',v_name);
    execute pg_catalog.format(
      'comment on function public.%I() is %L',
      v_name,
      'ORVANIA authorization helper. Execution is restricted to authenticated sessions; used by authenticated RLS policies.'
    );
  end loop;
end;
$$;

commit;

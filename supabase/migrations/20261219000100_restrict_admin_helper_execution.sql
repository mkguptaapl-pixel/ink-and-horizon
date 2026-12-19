-- ORVANIA PUBLISHING: restrict administrator authorization helpers to signed-in users.
-- These SECURITY DEFINER helpers are used by authenticated RLS policies and RPCs.
-- Anonymous callers have no legitimate need to execute them directly.
-- This migration does not change the policies or staff role semantics.

begin;

do $$
declare
  v_name text;
begin
  foreach v_name in array array[
    'is_orvania_admin',
    'is_orvania_admin_only',
    'is_orvania_account_manager'
  ] loop
    if not exists (
      select 1
      from pg_catalog.pg_proc p
      join pg_catalog.pg_namespace n on n.oid = p.pronamespace
      where n.nspname = 'public'
        and p.proname = v_name
        and pg_catalog.pg_get_function_identity_arguments(p.oid) = ''
        and p.prosecdef
    ) then
      raise exception 'Expected zero-argument SECURITY DEFINER helper public.%() was not found; refusing partial hardening.', v_name;
    end if;
  end loop;
end;
$$;

-- Pin the search path and remove inherited/anonymous execution. Explicitly
-- preserve the authenticated grants needed by RLS policies and staff RPCs.
alter function public.is_orvania_admin() set search_path = '';
alter function public.is_orvania_admin_only() set search_path = '';
alter function public.is_orvania_account_manager() set search_path = '';

revoke all on function public.is_orvania_admin() from public, anon;
revoke all on function public.is_orvania_admin_only() from public, anon;
revoke all on function public.is_orvania_account_manager() from public, anon;

grant execute on function public.is_orvania_admin() to authenticated;
grant execute on function public.is_orvania_admin_only() to authenticated;
grant execute on function public.is_orvania_account_manager() to authenticated;

comment on function public.is_orvania_admin() is
  'ORVANIA admin/editor authorization helper. Execution is restricted to authenticated sessions; used by authenticated RLS policies.';
comment on function public.is_orvania_admin_only() is
  'ORVANIA admin-only authorization helper. Execution is restricted to authenticated sessions.';
comment on function public.is_orvania_account_manager() is
  'ORVANIA author-account manager authorization helper. Execution is restricted to authenticated sessions.';

commit;

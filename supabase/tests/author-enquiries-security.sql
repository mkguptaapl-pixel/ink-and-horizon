-- ORVANIA author-enquiry access verification
-- Run only after the author-enquiry migration has been applied to ORVANIA-IP-TEST.
-- This script is read-only and raises an exception if a security expectation fails.

do $$
declare
  v_rls_enabled boolean;
begin
  select c.relrowsecurity
    into v_rls_enabled
  from pg_catalog.pg_class c
  join pg_catalog.pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public'
    and c.relname = 'author_enquiries';

  if coalesce(v_rls_enabled, false) is not true then
    raise exception 'FAIL: RLS is not enabled on public.author_enquiries';
  end if;

  if has_table_privilege('anon', 'public.author_enquiries', 'SELECT')
     or has_table_privilege('anon', 'public.author_enquiries', 'INSERT')
     or has_table_privilege('anon', 'public.author_enquiries', 'UPDATE')
     or has_table_privilege('anon', 'public.author_enquiries', 'DELETE') then
    raise exception 'FAIL: anon has an unexpected table privilege on author_enquiries';
  end if;

  if has_table_privilege('authenticated', 'public.author_enquiries', 'INSERT')
     or has_table_privilege('authenticated', 'public.author_enquiries', 'DELETE') then
    raise exception 'FAIL: authenticated has unexpected INSERT or DELETE privileges';
  end if;

  if not has_table_privilege('authenticated', 'public.author_enquiries', 'SELECT') then
    raise exception 'FAIL: authenticated is missing SELECT for the staff inbox';
  end if;

  if not has_column_privilege('authenticated', 'public.author_enquiries', 'status', 'UPDATE') then
    raise exception 'FAIL: authenticated is missing status-only UPDATE';
  end if;

  if has_column_privilege('authenticated', 'public.author_enquiries', 'author_email', 'UPDATE')
     or has_column_privilege('authenticated', 'public.author_enquiries', 'book_title', 'UPDATE')
     or has_column_privilege('authenticated', 'public.author_enquiries', 'summary', 'UPDATE') then
    raise exception 'FAIL: authenticated can update enquiry content instead of status only';
  end if;

  if not has_table_privilege('service_role', 'public.author_enquiries', 'INSERT') then
    raise exception 'FAIL: service_role cannot insert from the Edge Function';
  end if;

  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename = 'author_enquiries'
      and policyname = 'ORVANIA staff can read author enquiries'
      and cmd = 'SELECT'
      and 'authenticated' = any(roles)
      and coalesce(qual, '') like '%is_orvania_admin%'
  ) then
    raise exception 'FAIL: admin/editor SELECT RLS policy is missing or incorrect';
  end if;

  if not exists (
    select 1 from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename = 'author_enquiries'
      and policyname = 'ORVANIA staff can update enquiry status'
      and cmd = 'UPDATE'
      and 'authenticated' = any(roles)
      and coalesce(qual, '') like '%is_orvania_admin%'
      and coalesce(with_check, '') like '%is_orvania_admin%'
  ) then
    raise exception 'FAIL: admin/editor UPDATE RLS policy is missing or incorrect';
  end if;

  if exists (
    select 1 from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename = 'author_enquiries'
      and ('anon' = any(roles) or 'public' = any(roles))
  ) then
    raise exception 'FAIL: a public/anon RLS policy exists on author_enquiries';
  end if;


  if has_table_privilege('anon', 'public.author_enquiry_rate_limits', 'SELECT')
     or has_table_privilege('authenticated', 'public.author_enquiry_rate_limits', 'SELECT')
     or has_table_privilege('service_role', 'public.author_enquiry_rate_limits', 'SELECT') then
    raise exception 'FAIL: direct access to the private rate-limit table is unexpectedly granted';
  end if;

  if has_function_privilege(
    'anon',
    'public.consume_author_enquiry_rate_limit(text, integer, integer)',
    'EXECUTE'
  ) or has_function_privilege(
    'authenticated',
    'public.consume_author_enquiry_rate_limit(text, integer, integer)',
    'EXECUTE'
  ) then
    raise exception 'FAIL: public roles can execute the private rate-limit function';
  end if;

  if not has_function_privilege(
    'service_role',
    'public.consume_author_enquiry_rate_limit(text, integer, integer)',
    'EXECUTE'
  ) then
    raise exception 'FAIL: Edge Function service_role cannot execute the rate-limit function';
  end if;
end;
$$;

select
  'PASS' as result,
  'author_enquiries has RLS; anon cannot access it; authenticated staff have SELECT and status-only UPDATE; service_role can insert and apply rate limits.' as verification;

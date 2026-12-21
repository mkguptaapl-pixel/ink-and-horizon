-- Run AFTER 20261221000100_phase1_commercial_workflow.sql in a disposable project.
-- Assertions fail closed by raising an exception. This script creates or changes no data.

do $$
declare
  t text;
  required_tables text[] := array[
    'author_accounts',
    'publishing_quote_requests',
    'publishing_quote_request_rate_limits',
    'publishing_quotes',
    'publishing_orders',
    'publishing_invoices',
    'publishing_payment_attempts',
    'publishing_payment_webhook_events'
  ];
begin
  foreach t in array required_tables loop
    if to_regclass('public.' || t) is null then
      raise exception 'Required table public.% is missing', t;
    end if;
    if not exists (
      select 1 from pg_class c
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = t and c.relrowsecurity
    ) then
      raise exception 'Row-level security is not enabled on public.%', t;
    end if;
    if has_table_privilege('anon', 'public.' || t, 'SELECT')
       or has_table_privilege('anon', 'public.' || t, 'INSERT')
       or has_table_privilege('anon', 'public.' || t, 'UPDATE')
       or has_table_privilege('anon', 'public.' || t, 'DELETE') then
      raise exception 'Anonymous role has direct privileges on public.%', t;
    end if;
  end loop;

  foreach t in array array[
    'publishing_quote_requests',
    'publishing_quotes',
    'publishing_orders',
    'publishing_invoices',
    'publishing_payment_attempts'
  ] loop
    if has_table_privilege('authenticated', 'public.' || t, 'INSERT')
       or has_table_privilege('authenticated', 'public.' || t, 'UPDATE')
       or has_table_privilege('authenticated', 'public.' || t, 'DELETE') then
      raise exception 'Authenticated browser role can mutate public.%', t;
    end if;
    if not has_table_privilege('authenticated', 'public.' || t, 'SELECT') then
      raise exception 'Authenticated role lacks intended read privilege on public.%', t;
    end if;
  end loop;

  if has_table_privilege('authenticated', 'public.publishing_quote_requests', 'INSERT')
     or has_table_privilege('authenticated', 'public.publishing_quote_requests', 'UPDATE')
     or has_table_privilege('authenticated', 'public.publishing_quote_requests', 'DELETE') then
    raise exception 'Authenticated browser role must not submit or mutate quote requests directly';
  end if;

  if has_table_privilege('authenticated', 'public.publishing_payment_webhook_events', 'SELECT')
     or has_table_privilege('authenticated', 'public.publishing_payment_webhook_events', 'INSERT')
     or has_table_privilege('authenticated', 'public.publishing_payment_webhook_events', 'UPDATE')
     or has_table_privilege('authenticated', 'public.publishing_payment_webhook_events', 'DELETE') then
    raise exception 'Authenticated role must have no privileges on webhook idempotency ledger';
  end if;

  if has_table_privilege('authenticated', 'public.publishing_quote_request_rate_limits', 'SELECT')
     or has_table_privilege('authenticated', 'public.publishing_quote_request_rate_limits', 'INSERT')
     or has_table_privilege('authenticated', 'public.publishing_quote_request_rate_limits', 'UPDATE')
     or has_table_privilege('authenticated', 'public.publishing_quote_request_rate_limits', 'DELETE') then
    raise exception 'Authenticated role must have no access to rate-limit digests';
  end if;

  if has_function_privilege('anon', 'public.consume_publishing_quote_request_rate_limit(text)', 'EXECUTE')
     or has_function_privilege('authenticated', 'public.consume_publishing_quote_request_rate_limit(text)', 'EXECUTE') then
    raise exception 'Browser roles must not execute the rate-limit RPC';
  end if;

  if not has_function_privilege('service_role', 'public.consume_publishing_quote_request_rate_limit(text)', 'EXECUTE') then
    raise exception 'Service role must execute the rate-limit RPC';
  end if;

  if has_table_privilege('authenticated', 'public.author_accounts', 'INSERT')
     or has_table_privilege('authenticated', 'public.author_accounts', 'UPDATE')
     or has_table_privilege('authenticated', 'public.author_accounts', 'DELETE') then
    raise exception 'Authenticated role must not provision or change author mappings';
  end if;

  if has_function_privilege('anon', 'public.admin_mark_publishing_quote_sent(uuid)', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.admin_mark_publishing_quote_sent(uuid)', 'EXECUTE') then
    raise exception 'Only authenticated users may invoke the admin quote-send RPC';
  end if;

  if has_function_privilege('anon', 'public.author_accept_publishing_quote(uuid)', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.author_accept_publishing_quote(uuid)', 'EXECUTE') then
    raise exception 'Only authenticated users may invoke the author quote acceptance RPC';
  end if;

  if has_function_privilege('anon', 'public.admin_create_publishing_invoice_draft(uuid,text,timestamptz)', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.admin_create_publishing_invoice_draft(uuid,text,timestamptz)', 'EXECUTE')
     or has_function_privilege('anon', 'public.admin_issue_publishing_invoice(uuid)', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.admin_issue_publishing_invoice(uuid)', 'EXECUTE') then
    raise exception 'Only authenticated users may invoke invoice admin RPCs';
  end if;

  if has_function_privilege('anon', 'public.author_prepare_razorpay_payment(uuid,text)', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.author_prepare_razorpay_payment(uuid,text)', 'EXECUTE')
     or has_function_privilege('anon', 'public.author_confirm_razorpay_checkout(uuid,text)', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.author_confirm_razorpay_checkout(uuid,text)', 'EXECUTE')
     or has_function_privilege('authenticated', 'public.process_razorpay_payment_webhook(text,text,text,text,text,bigint,text)', 'EXECUTE')
     or not has_function_privilege('service_role', 'public.process_razorpay_payment_webhook(text,text,text,text,text,bigint,text)', 'EXECUTE') then
    raise exception 'Razorpay payment RPC permissions are not restricted to author/service roles';
  end if;

  if has_function_privilege('anon', 'public.author_prepare_razorpay_payment(uuid,text)', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.author_prepare_razorpay_payment(uuid,text)', 'EXECUTE')
     or has_function_privilege('anon', 'public.author_confirm_razorpay_checkout(uuid,text)', 'EXECUTE')
     or not has_function_privilege('authenticated', 'public.author_confirm_razorpay_checkout(uuid,text)', 'EXECUTE')
     or has_function_privilege('authenticated', 'public.process_razorpay_payment_webhook(text,text,text,text,text,bigint,text)', 'EXECUTE')
     or not has_function_privilege('service_role', 'public.process_razorpay_payment_webhook(text,text,text,text,text,bigint,text)', 'EXECUTE') then
    raise exception 'Razorpay payment RPC permissions are not restricted to author/service roles';
  end if;

  if has_function_privilege('anon', 'public.is_orvania_account_manager()', 'EXECUTE') then
    raise exception 'Anonymous role can execute the account-manager helper';
  end if;

  if not exists (
    select 1 from pg_trigger
    where tgname = 'publishing_orders_validate_accepted_quote'
      and not tgisinternal
  ) or not exists (
    select 1 from pg_trigger
    where tgname = 'publishing_invoices_validate_order'
      and not tgisinternal
  ) or not exists (
    select 1 from pg_trigger
    where tgname = 'publishing_payment_attempts_validate_invoice'
      and not tgisinternal
  ) or not exists (
    select 1 from pg_trigger
    where tgname = 'publishing_payment_attempts_status_transition'
      and not tgisinternal
  ) then
    raise exception 'Required commercial integrity/status triggers are missing';
  end if;

  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.publishing_quotes'::regclass
      and conname = 'publishing_quotes_total_paise_check'
  ) and not exists (
    select 1 from pg_attribute
    where attrelid = 'public.publishing_quotes'::regclass
      and attname = 'total_paise' and attgenerated = 's'
  ) then
    raise exception 'Quote total must be database-generated';
  end if;
end;
$$;

-- Review these RLS policies manually as well; a successful privilege check alone
-- does not prove that row ownership expressions behave correctly for real users.
select schemaname, tablename, policyname, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
  and tablename in (
    'author_accounts',
    'publishing_quote_requests',
    'publishing_quotes',
    'publishing_orders',
    'publishing_invoices',
    'publishing_payment_attempts',
    'publishing_payment_webhook_events'
  )
order by tablename, policyname;

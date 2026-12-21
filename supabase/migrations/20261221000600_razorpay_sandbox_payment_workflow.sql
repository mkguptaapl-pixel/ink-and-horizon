-- ORVANIA Phase 1: author-scoped Razorpay TEST checkout and verified webhook settlement.
-- No live keys or production database changes are included.
begin;

create unique index if not exists publishing_payment_attempts_one_active_per_invoice_idx
  on public.publishing_payment_attempts(invoice_id)
  where status in ('created', 'authorized');

create or replace function public.author_prepare_razorpay_payment(
  p_invoice_id uuid,
  p_provider_order_id text
)
returns table (
  payment_attempt_id uuid,
  razorpay_order_id text,
  amount_paise bigint,
  currency text
)
language plpgsql
security definer
set search_path = ''
as $prepare$
declare
  v_author_id uuid;
  v_invoice public.publishing_invoices%rowtype;
  v_order public.publishing_orders%rowtype;
  v_existing public.publishing_payment_attempts%rowtype;
  v_attempt_id uuid;
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  if p_invoice_id is null then raise exception 'invoice reference is required'; end if;
  if p_provider_order_id is null or p_provider_order_id !~ '^order_[A-Za-z0-9]{5,40}$' then
    raise exception 'invalid Razorpay order reference';
  end if;

  select aa.author_id into v_author_id
  from public.author_accounts aa
  where aa.auth_user_id = (select auth.uid())
    and aa.account_status = 'active';
  if v_author_id is null then raise exception 'active author account required'; end if;

  select * into v_invoice
  from public.publishing_invoices
  where id = p_invoice_id
  for update;
  if not found or v_invoice.status <> 'issued' then
    raise exception 'only an issued invoice can be paid';
  end if;

  select * into v_order
  from public.publishing_orders
  where id = v_invoice.order_id
  for update;
  if not found or v_order.author_id <> v_author_id or v_order.status <> 'awaiting_payment' then
    raise exception 'invoice is not payable by this author';
  end if;
  if v_invoice.currency <> 'INR' or v_invoice.total_paise <= 0 then
    raise exception 'invoice amount or currency is not supported';
  end if;

  select * into v_existing
  from public.publishing_payment_attempts
  where invoice_id = v_invoice.id
    and status in ('created', 'authorized')
  order by created_at desc
  limit 1
  for update;

  if found then
    return query select v_existing.id, v_existing.provider_order_id,
      v_existing.amount_paise, v_existing.currency;
    return;
  end if;

  insert into public.publishing_payment_attempts (
    order_id, invoice_id, provider, provider_order_id, currency, amount_paise, status
  ) values (
    v_order.id, v_invoice.id, 'razorpay', p_provider_order_id,
    v_invoice.currency, v_invoice.total_paise, 'created'
  ) returning id into v_attempt_id;

  return query select v_attempt_id, p_provider_order_id, v_invoice.total_paise, v_invoice.currency;
end;
$prepare$;

create or replace function public.author_confirm_razorpay_checkout(
  p_payment_attempt_id uuid,
  p_provider_order_id text
)
returns text
language plpgsql
security definer
set search_path = ''
as $confirm$
declare
  v_author_id uuid;
  v_attempt public.publishing_payment_attempts%rowtype;
begin
  if auth.uid() is null then raise exception 'authentication required'; end if;
  select aa.author_id into v_author_id
  from public.author_accounts aa
  where aa.auth_user_id = (select auth.uid()) and aa.account_status = 'active';
  if v_author_id is null then raise exception 'active author account required'; end if;

  select pa.* into v_attempt
  from public.publishing_payment_attempts pa
  join public.publishing_orders po on po.id = pa.order_id
  where pa.id = p_payment_attempt_id
    and pa.provider_order_id = p_provider_order_id
    and po.author_id = v_author_id
  for update of pa;
  if not found then raise exception 'payment attempt is unavailable'; end if;

  if v_attempt.status = 'captured' then return 'captured'; end if;
  if v_attempt.status = 'authorized' then return 'authorized'; end if;
  if v_attempt.status <> 'created' then raise exception 'payment attempt is not awaiting checkout confirmation'; end if;

  update public.publishing_payment_attempts
  set status = 'authorized', updated_at = now()
  where id = v_attempt.id;
  return 'authorized';
end;
$confirm$;

create or replace function public.process_razorpay_payment_webhook(
  p_event_id text,
  p_payload_sha256 text,
  p_event_type text,
  p_provider_order_id text,
  p_provider_payment_id text,
  p_amount_paise bigint,
  p_currency text
)
returns text
language plpgsql
security definer
set search_path = ''
as $webhook$
declare
  v_event_id uuid;
  v_attempt public.publishing_payment_attempts%rowtype;
  v_now timestamptz := now();
begin
  if p_event_id is null or char_length(p_event_id) not between 1 and 160 then
    raise exception 'invalid webhook event id';
  end if;
  if p_payload_sha256 is null or p_payload_sha256 !~ '^[a-f0-9]{64}$' then
    raise exception 'invalid webhook payload digest';
  end if;
  if p_event_type is null or p_event_type not in ('payment.captured', 'payment.failed') then
    raise exception 'unsupported webhook event';
  end if;
  if p_provider_order_id is null or p_provider_order_id !~ '^order_[A-Za-z0-9]{5,40}$' then
    raise exception 'invalid provider order reference';
  end if;
  if p_provider_payment_id is null or char_length(p_provider_payment_id) not between 1 and 100 then
    raise exception 'invalid provider payment reference';
  end if;
  if p_amount_paise is null or p_amount_paise <= 0 or p_currency is distinct from 'INR' then
    raise exception 'invalid payment amount or currency';
  end if;

  insert into public.publishing_payment_webhook_events (
    provider, provider_event_id, payload_sha256, signature_verified_at, processing_status
  ) values ('razorpay', p_event_id, p_payload_sha256, v_now, 'processing')
  on conflict (provider, provider_event_id) do nothing
  returning id into v_event_id;

  if v_event_id is null then
    if exists (
      select 1 from public.publishing_payment_webhook_events
      where provider = 'razorpay' and provider_event_id = p_event_id
        and payload_sha256 = p_payload_sha256
    ) then return 'duplicate'; end if;
    raise exception 'webhook event id was reused with a different payload';
  end if;

  select * into v_attempt
  from public.publishing_payment_attempts
  where provider = 'razorpay'
    and provider_order_id = p_provider_order_id
  for update;
  if not found then raise exception 'payment attempt not found'; end if;
  if v_attempt.amount_paise <> p_amount_paise or v_attempt.currency <> p_currency then
    raise exception 'webhook payment does not match the approved invoice amount';
  end if;

  if p_event_type = 'payment.captured' then
    if v_attempt.status = 'captured' then
      if v_attempt.provider_payment_id <> p_provider_payment_id then
        raise exception 'provider order was captured by a different payment reference';
      end if;
    else
      update public.publishing_payment_attempts
      set status = 'captured',
          provider_payment_id = p_provider_payment_id,
          captured_at = v_now,
          updated_at = v_now
      where id = v_attempt.id;
    end if;

    update public.publishing_invoices
    set status = 'paid', paid_at = coalesce(paid_at, v_now), updated_at = v_now
    where id = v_attempt.invoice_id and status = 'issued';
    if not found and not exists (
      select 1 from public.publishing_invoices
      where id = v_attempt.invoice_id and status = 'paid'
    ) then raise exception 'invoice is not in an issuable payment state'; end if;

    update public.publishing_orders
    set status = 'paid', updated_at = v_now
    where id = v_attempt.order_id and status = 'awaiting_payment';
    if not found and not exists (
      select 1 from public.publishing_orders
      where id = v_attempt.order_id and status = 'paid'
    ) then raise exception 'order is not in a payable state'; end if;
  else
    if v_attempt.status in ('created', 'authorized') then
      update public.publishing_payment_attempts
      set status = 'failed', updated_at = v_now
      where id = v_attempt.id;
    end if;
  end if;

  update public.publishing_payment_webhook_events
  set processing_status = 'processed', processed_at = v_now
  where id = v_event_id;

  return 'processed';
end;
$webhook$;

-- A checkout payment may fail and then be retried against the same provider order.
create or replace function public.enforce_commercial_status_transition()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  allowed boolean := false;
begin
  if new.status is not distinct from old.status then return new; end if;
  if tg_table_name = 'publishing_quotes' then
    allowed := (old.status = 'draft' and new.status in ('sent', 'withdrawn'))
      or (old.status = 'sent' and new.status in ('accepted', 'rejected', 'expired', 'withdrawn'));
  elsif tg_table_name = 'publishing_orders' then
    allowed := (old.status = 'awaiting_payment' and new.status in ('paid', 'cancelled'))
      or (old.status = 'paid' and new.status in ('in_production', 'refunded'))
      or (old.status = 'in_production' and new.status = 'quality_review')
      or (old.status = 'quality_review' and new.status in ('in_production', 'delivered'));
  elsif tg_table_name = 'publishing_invoices' then
    allowed := (old.status = 'draft' and new.status in ('issued', 'void'))
      or (old.status = 'issued' and new.status in ('paid', 'void'));
  elsif tg_table_name = 'publishing_payment_attempts' then
    allowed := (old.status = 'created' and new.status in ('authorized', 'captured', 'failed'))
      or (old.status = 'authorized' and new.status in ('captured', 'failed'))
      or (old.status = 'failed' and new.status = 'captured')
      or (old.status = 'captured' and new.status = 'refunded');
  end if;
  if not allowed then
    raise exception 'Invalid status transition on %: % -> %', tg_table_name, old.status, new.status;
  end if;
  return new;
end;
$$;

revoke all on function public.author_prepare_razorpay_payment(uuid,text) from public, anon;
revoke all on function public.author_confirm_razorpay_checkout(uuid,text) from public, anon;
revoke all on function public.process_razorpay_payment_webhook(text,text,text,text,text,bigint,text) from public, anon, authenticated;
grant execute on function public.author_prepare_razorpay_payment(uuid,text) to authenticated;
grant execute on function public.author_confirm_razorpay_checkout(uuid,text) to authenticated;
grant execute on function public.process_razorpay_payment_webhook(text,text,text,text,text,bigint,text) to service_role;

commit;

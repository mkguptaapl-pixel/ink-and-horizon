-- Synthetic integration tests for the Phase 1 commercial workflow.
-- Run after the bootstrap, migration and security assertion scripts in isolated CI.

insert into auth.users (id, email) values
  ('00000000-0000-4000-8000-000000000001', 'admin@example.test'),
  ('00000000-0000-4000-8000-000000000002', 'editor@example.test'),
  ('00000000-0000-4000-8000-000000000011', 'author-a@example.test'),
  ('00000000-0000-4000-8000-000000000012', 'author-b@example.test'),
  ('00000000-0000-4000-8000-000000000013', 'suspended@example.test');

insert into public.admin_users (user_id, role) values
  ('00000000-0000-4000-8000-000000000001', 'admin'),
  ('00000000-0000-4000-8000-000000000002', 'editor');

insert into public.authors (id, name) values
  ('10000000-0000-4000-8000-000000000011', 'Synthetic Author A'),
  ('10000000-0000-4000-8000-000000000012', 'Synthetic Author B'),
  ('10000000-0000-4000-8000-000000000013', 'Synthetic Suspended Author');

insert into public.author_accounts (auth_user_id, author_id, account_status) values
  ('00000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000011', 'active'),
  ('00000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000000000012', 'active'),
  ('00000000-0000-4000-8000-000000000013', '10000000-0000-4000-8000-000000000013', 'suspended');

insert into public.publishing_quote_requests
  (id, author_id, author_name, author_email, book_title, publishing_format, privacy_consented_at)
values
  ('20000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000011', 'Synthetic Author A', 'author-a@example.test', 'Synthetic eBook', 'ebook', now()),
  ('20000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000000000012', 'Synthetic Author B', 'author-b@example.test', 'Synthetic Audiobook', 'audiobook', now());

insert into public.publishing_quote_requests
  (id, author_id, author_name, author_email, book_title, publishing_format, privacy_consented_at)
values
  ('20000000-0000-4000-8000-000000000014', '10000000-0000-4000-8000-000000000011', 'Synthetic Author A', 'author-a@example.test', 'Synthetic Sent Quote', 'ebook', now());

insert into public.publishing_quotes
  (id, request_id, author_id, quote_number, subtotal_paise, tax_paise, scope, terms, status, sent_at)
values
  ('30000000-0000-4000-8000-000000000013', '20000000-0000-4000-8000-000000000014', '10000000-0000-4000-8000-000000000011', 'ORV-Q-0003', 30000, 5400, '[{"item":"eBook conversion"}]', 'Acceptance test terms', 'sent', now());
insert into public.publishing_quote_requests
  (id, author_id, author_name, author_email, book_title, publishing_format, privacy_consented_at)
values
  ('20000000-0000-4000-8000-000000000015', '10000000-0000-4000-8000-000000000011', 'Synthetic Author A', 'author-a@example.test', 'Synthetic Draft To Send', 'ebook', now());

insert into public.publishing_quotes
  (id, request_id, author_id, quote_number, subtotal_paise, tax_paise, scope, terms, status, expires_at, created_by)
values
  ('30000000-0000-4000-8000-000000000014', '20000000-0000-4000-8000-000000000015', '10000000-0000-4000-8000-000000000011', 'ORV-Q-0004', 40000, 7200, '[{"item":"eBook conversion"}]', 'Manual send workflow terms', 'draft', now() + interval '20 days', '00000000-0000-4000-8000-000000000001');

insert into public.publishing_quotes
  (id, request_id, author_id, quote_number, subtotal_paise, tax_paise, scope, terms, status, sent_at, accepted_at)
values
  ('30000000-0000-4000-8000-000000000011', '20000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000011', 'ORV-Q-0001', 10000, 1800, '[{"item":"eBook formatting"}]', 'Synthetic test terms', 'accepted', now(), now()),
  ('30000000-0000-4000-8000-000000000012', '20000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000000000012', 'ORV-Q-0002', 20000, 3600, '[{"item":"Audiobook production"}]', 'Synthetic test terms', 'accepted', now(), now());

insert into public.publishing_orders
  (id, quote_id, author_id, order_number, subtotal_paise, tax_paise, accepted_quote_snapshot)
values
  ('40000000-0000-4000-8000-000000000011',
   '30000000-0000-4000-8000-000000000011',
   '10000000-0000-4000-8000-000000000011',
   'ORV-O-0001', 10000, 1800,
   '{"quote_id":"30000000-0000-4000-8000-000000000011","quote_number":"ORV-Q-0001","currency":"INR","subtotal_paise":10000,"tax_paise":1800,"total_paise":11800,"scope":[{"item":"eBook formatting"}],"terms":"Synthetic test terms"}');

insert into public.publishing_invoices
  (id, order_id, invoice_number, subtotal_paise, tax_paise, recipient_snapshot, status, issued_at)
values
  ('50000000-0000-4000-8000-000000000011',
   '40000000-0000-4000-8000-000000000011',
   'ORV-I-0001', 10000, 1800,
   '{"name":"Synthetic Author A","email":"author-a@example.test"}',
   'issued', now());

insert into public.publishing_payment_attempts
  (id, order_id, invoice_id, provider_order_id, amount_paise)
values
  ('60000000-0000-4000-8000-000000000011',
   '40000000-0000-4000-8000-000000000011',
   '50000000-0000-4000-8000-000000000011',
   'order_test_orvania_0001', 11800);

-- An authorised editor can create a draft for an unlinked public enquiry.
insert into public.publishing_quote_requests
  (id, author_name, author_email, book_title, publishing_format, privacy_consented_at)
values
  ('20000000-0000-4000-8000-000000000013', 'Synthetic New Author', 'new-author@example.test', 'Synthetic Draft Quote', 'both', now());

begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
do $quote_draft_test$
declare v_quote_id uuid; v_author_id uuid; v_count integer;
begin
  v_quote_id := public.admin_create_publishing_quote_draft(
    '20000000-0000-4000-8000-000000000013',
    'ORV-Q-DRAFT-001', 500000, 90000,
    '[{"item":"eBook formatting"},{"item":"Audiobook production"}]'::jsonb,
    'Synthetic terms for automated tests', now() + interval '30 days'
  );
  select count(*) into v_count from public.publishing_quotes
    where id = v_quote_id and status = 'draft' and total_paise = 590000;
  if v_count <> 1 then raise exception 'Admin draft quote was not saved correctly'; end if;
  select author_id into v_author_id from public.publishing_quote_requests
    where id = '20000000-0000-4000-8000-000000000013';
  if v_author_id is null then raise exception 'Draft quote did not assign an internal author profile'; end if;
  if exists (select 1 from public.publishing_orders where quote_id = v_quote_id) then
    raise exception 'Draft quote must not create an order';
  end if;
end;
$quote_draft_test$;
rollback;

-- An ordinary authenticated author cannot create an admin quote draft.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000011', true);
do $quote_draft_denial$
begin
  begin
    perform public.admin_create_publishing_quote_draft(
      '20000000-0000-4000-8000-000000000011',
      'ORV-Q-DENY-001', 500000, 0, '[{"item":"Not allowed"}]'::jsonb, '', null
    );
    raise exception 'Expected non-admin quote creation to be denied';
  exception when others then
    if sqlerrm <> 'forbidden' then raise; end if;
  end;
end;
$quote_draft_denial$;
rollback;


-- Admin/editor can mark an existing draft as formally sent after external email delivery.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
do $admin_send_quote_test$
declare v_sent_at timestamptz; v_count integer;
begin
  v_sent_at := public.admin_mark_publishing_quote_sent('30000000-0000-4000-8000-000000000014');
  if v_sent_at is null then raise exception 'Admin send RPC did not return sent_at'; end if;
  select count(*) into v_count from public.publishing_quotes
    where id = '30000000-0000-4000-8000-000000000014' and status = 'sent' and sent_at = v_sent_at
      and sent_by = '00000000-0000-4000-8000-000000000002';
  if v_count <> 1 then raise exception 'Quote was not marked sent'; end if;
  select count(*) into v_count from public.publishing_quote_requests
    where id = '20000000-0000-4000-8000-000000000015' and status = 'quoted';
  if v_count <> 1 then raise exception 'Quote request status was not advanced to quoted'; end if;
end;
$admin_send_quote_test$;
commit;

-- Ordinary authors cannot invoke the admin send RPC.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000011', true);
do $author_send_denial$
begin
  begin
    perform public.admin_mark_publishing_quote_sent('30000000-0000-4000-8000-000000000014');
    raise exception 'Expected author quotation-send attempt to be denied';
  exception when others then
    if sqlerrm <> 'forbidden' then raise; end if;
  end;
end;
$author_send_denial$;
rollback;

-- Author A can accept a formally sent quote; acceptance creates an order snapshot, not an invoice/payment.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000011', true);
do $author_accept_test$
declare v_order_id uuid; v_count integer;
begin
  v_order_id := public.author_accept_publishing_quote('30000000-0000-4000-8000-000000000013');
  select count(*) into v_count from public.publishing_quotes
    where id = '30000000-0000-4000-8000-000000000013' and status = 'accepted' and accepted_at is not null;
  if v_count <> 1 then raise exception 'Author acceptance did not update the sent quote'; end if;
  select count(*) into v_count from public.publishing_orders
    where id = v_order_id and quote_id = '30000000-0000-4000-8000-000000000013'
      and status = 'awaiting_payment' and total_paise = 35400;
  if v_count <> 1 then raise exception 'Acceptance did not create the matching awaiting-payment order'; end if;
  if exists (select 1 from public.publishing_invoices where order_id = v_order_id)
     or exists (select 1 from public.publishing_payment_attempts where order_id = v_order_id) then
    raise exception 'Quote acceptance must not issue an invoice or create a payment attempt';
  end if;
end;
$author_accept_test$;
commit;

-- Admin/editor creates an invoice draft only after the author accepts the quote.
-- The draft is private; deliberate issuance makes it visible to the owning author.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
do $invoice_draft_test$
declare v_invoice_id uuid; v_count integer;
begin
  v_invoice_id := public.admin_create_publishing_invoice_draft(
    (select id from public.publishing_orders where quote_id = '30000000-0000-4000-8000-000000000013'),
    'ORV-I-DRAFT-001', now() + interval '15 days'
  );
  select count(*) into v_count from public.publishing_invoices
    where id = v_invoice_id and status = 'draft' and total_paise = 35400
      and recipient_snapshot->>'author_email' = 'author-a@example.test'
      and recipient_snapshot->>'book_title' = 'Synthetic Sent Quote';
  if v_count <> 1 then raise exception 'Invoice draft snapshot or amount is incorrect'; end if;
end;
$invoice_draft_test$;
commit;

-- An ordinary author cannot see an unissued invoice draft.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000011', true);
do $invoice_private_test$
declare v_count integer;
begin
  select count(*) into v_count from public.publishing_invoices where invoice_number = 'ORV-I-DRAFT-001';
  if v_count <> 0 then raise exception 'Invoice drafts must remain private until issued'; end if;
end;
$invoice_private_test$;
rollback;

-- Only an admin/editor can issue the draft; after issuance the author can read it.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
do $invoice_issue_test$
declare v_invoice_id uuid; v_issued_at timestamptz;
begin
  select id into v_invoice_id from public.publishing_invoices where invoice_number = 'ORV-I-DRAFT-001';
  v_issued_at := public.admin_issue_publishing_invoice(v_invoice_id);
  if v_issued_at is null or not exists (
    select 1 from public.publishing_invoices
    where id = v_invoice_id and status = 'issued' and issued_at = v_issued_at
  ) then raise exception 'Invoice was not formally issued'; end if;
end;
$invoice_issue_test$;
commit;

begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000011', true);
do $invoice_author_visibility$
declare v_count integer;
begin
  select count(*) into v_count from public.publishing_invoices where invoice_number = 'ORV-I-DRAFT-001';
  if v_count <> 1 then raise exception 'Author must see own issued invoice'; end if;
end;
$invoice_author_visibility$;
rollback;

-- Ordinary authors cannot invoke invoice administration RPCs.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000011', true);
do $invoice_admin_denial$
begin
  begin
    perform public.admin_issue_publishing_invoice('50000000-0000-4000-8000-000000000011');
    raise exception 'Expected author invoice issuance to be denied';
  exception when others then
    if sqlerrm <> 'forbidden' then raise; end if;
  end;
end;
$invoice_admin_denial$;
rollback;

-- Author A can prepare exactly one active Razorpay sandbox attempt for an issued invoice.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000011', true);
do $payment_prepare_test$
declare v_first record; v_again record;
begin
  select * into v_first from public.author_prepare_razorpay_payment(
    (select id from public.publishing_invoices where invoice_number = 'ORV-I-DRAFT-001'),
    'order_test_orvania_0002'
  );
  select * into v_again from public.author_prepare_razorpay_payment(
    (select id from public.publishing_invoices where invoice_number = 'ORV-I-DRAFT-001'),
    'order_test_orvania_0003'
  );
  if v_first.payment_attempt_id is null or v_first.amount_paise <> 35400
     or v_first.razorpay_order_id <> 'order_test_orvania_0002' then
    raise exception 'Payment attempt did not snapshot the issued invoice amount';
  end if;
  if v_again.payment_attempt_id <> v_first.payment_attempt_id
     or v_again.razorpay_order_id <> v_first.razorpay_order_id then
    raise exception 'Repeated checkout preparation must reuse the active attempt';
  end if;
  if public.author_confirm_razorpay_checkout(v_first.payment_attempt_id, v_first.razorpay_order_id) <> 'authorized'
     or public.author_confirm_razorpay_checkout(v_first.payment_attempt_id, v_first.razorpay_order_id) <> 'authorized' then
    raise exception 'Verified checkout confirmation must be idempotently authorised';
  end if;
end;
$payment_prepare_test$;
commit;

-- A different author cannot prepare payment for Author A's invoice.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000012', true);
do $payment_owner_denial$
begin
  begin
    perform * from public.author_prepare_razorpay_payment(
      '50000000-0000-4000-8000-000000000011',
      'order_test_orvania_0004'
    );
    raise exception 'Expected cross-author payment preparation to be denied';
  exception when others then
    if sqlerrm <> 'only an issued invoice can be paid' and sqlerrm <> 'invoice is not payable by this author' then raise; end if;
  end;
end;
$payment_owner_denial$;
rollback;

-- Only the signed webhook service role can settle a payment; duplicate event IDs are idempotent.
begin;
set local role service_role;
do $payment_webhook_test$
declare v_result text; v_count integer;
begin
  begin
    perform public.process_razorpay_payment_webhook(
      'evt_orvania_wrong_amount_0002', repeat('b', 64), 'payment.captured',
      'order_test_orvania_0002', 'pay_test_orvania_0002', 35401, 'INR'
    );
    raise exception 'Expected mismatched webhook amount to be rejected';
  exception when others then
    if position('does not match the approved invoice amount' in sqlerrm) = 0 then raise; end if;
  end;
  v_result := public.process_razorpay_payment_webhook(
    'evt_orvania_capture_0002', repeat('a', 64), 'payment.captured',
    'order_test_orvania_0002', 'pay_test_orvania_0002', 35400, 'INR'
  );
  if v_result <> 'processed' then raise exception 'Capture event was not processed'; end if;
  v_result := public.process_razorpay_payment_webhook(
    'evt_orvania_capture_0002', repeat('a', 64), 'payment.captured',
    'order_test_orvania_0002', 'pay_test_orvania_0002', 35400, 'INR'
  );
  if v_result <> 'duplicate' then raise exception 'Duplicate webhook event was not ignored'; end if;
  select count(*) into v_count from public.publishing_payment_attempts
    where provider_order_id = 'order_test_orvania_0002' and status = 'captured'
      and provider_payment_id = 'pay_test_orvania_0002' and amount_paise = 35400;
  if v_count <> 1 then raise exception 'Payment attempt was not captured'; end if;
  select count(*) into v_count from public.publishing_invoices
    where invoice_number = 'ORV-I-DRAFT-001' and status = 'paid' and paid_at is not null;
  if v_count <> 1 then raise exception 'Invoice was not marked paid'; end if;
  select count(*) into v_count from public.publishing_orders
    where quote_id = '30000000-0000-4000-8000-000000000013' and status = 'paid';
  if v_count <> 1 then raise exception 'Order was not marked paid'; end if;
end;
$payment_webhook_test$;
commit;

-- Author B cannot accept Author A's quote.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000012', true);
do $author_accept_denial$
begin
  begin
    perform public.author_accept_publishing_quote('30000000-0000-4000-8000-000000000013');
    raise exception 'Expected cross-author quote acceptance to be denied';
  exception when others then
    if sqlerrm <> 'quote is unavailable' then raise; end if;
  end;
end;
$author_accept_denial$;
rollback;

-- Atomic rate limiter permits five submissions and rejects the sixth in one window.
do $limit_test$
declare
  allowed boolean;
  i integer;
begin
  for i in 1..5 loop
    select public.consume_publishing_quote_request_rate_limit(repeat('b', 64)) into allowed;
    if not allowed then raise exception 'Rate limiter rejected an allowed request'; end if;
  end loop;
  select public.consume_publishing_quote_request_rate_limit(repeat('b', 64)) into allowed;
  if allowed then raise exception 'Rate limiter allowed a sixth request in the same window'; end if;
end;
$limit_test$;

-- Cross-row checks: bad order/invoice/payment snapshots must fail closed.
do $$
begin
  begin
    insert into public.publishing_orders
      (quote_id, author_id, order_number, subtotal_paise, tax_paise, accepted_quote_snapshot)
    values
      ('30000000-0000-4000-8000-000000000012',
       '10000000-0000-4000-8000-000000000012',
       'ORV-O-BAD1', 19999, 3600,
       '{"quote_id":"30000000-0000-4000-8000-000000000012","quote_number":"ORV-Q-0002","currency":"INR","subtotal_paise":19999,"tax_paise":3600,"total_paise":23599,"scope":[{"item":"Audiobook production"}],"terms":"Synthetic test terms"}');
    raise exception 'Expected mismatched order amount to be rejected';
  exception when others then
    if sqlstate <> 'P0001' or position('Order amount, currency and author must match the accepted quote' in sqlerrm) = 0 then raise; end if;
  end;

  begin
    insert into public.publishing_invoices
      (order_id, invoice_number, subtotal_paise, tax_paise, recipient_snapshot)
    values
      ('40000000-0000-4000-8000-000000000011',
       'ORV-I-BAD1', 9999, 1800, '{"name":"Synthetic Author A"}');
    raise exception 'Expected mismatched invoice amount to be rejected';
  exception when others then
    if sqlstate <> 'P0001' or position('Invoice amounts and currency must match the order' in sqlerrm) = 0 then raise; end if;
  end;

  begin
    insert into public.publishing_payment_attempts
      (order_id, invoice_id, provider_order_id, amount_paise)
    values
      ('40000000-0000-4000-8000-000000000011',
       '50000000-0000-4000-8000-000000000011',
       'order_test_orvania_bad_amount', 11799);
    raise exception 'Expected mismatched payment amount to be rejected';
  exception when others then
    if sqlstate <> 'P0001' or position('Payment amount and currency must match the issued invoice' in sqlerrm) = 0 then raise; end if;
  end;

  begin
    update public.publishing_quotes
    set subtotal_paise = subtotal_paise + 1
    where id = '30000000-0000-4000-8000-000000000011';
    raise exception 'Expected accepted quote snapshot to be immutable';
  exception when others then
    if sqlstate <> 'P0001' or position('A sent quote snapshot is immutable' in sqlerrm) = 0 then raise; end if;
  end;

  begin
    update public.publishing_orders
    set status = 'delivered'
    where id = '40000000-0000-4000-8000-000000000011';
    raise exception 'Expected invalid order status transition to be rejected';
  exception when others then
    if sqlstate <> 'P0001' or position('Invalid status transition on publishing_orders' in sqlerrm) = 0 then raise; end if;
  end;
end;
$$;

-- Valid payment and fulfilment state transitions.
update public.publishing_payment_attempts
set status = 'authorized'
where id = '60000000-0000-4000-8000-000000000011';

update public.publishing_payment_attempts
set status = 'captured',
    provider_payment_id = 'pay_test_orvania_0001',
    captured_at = now()
where id = '60000000-0000-4000-8000-000000000011';

update public.publishing_invoices
set status = 'paid', paid_at = now()
where id = '50000000-0000-4000-8000-000000000011';

update public.publishing_orders
set status = 'paid'
where id = '40000000-0000-4000-8000-000000000011';

update public.publishing_orders set status = 'in_production'
where id = '40000000-0000-4000-8000-000000000011';
update public.publishing_orders set status = 'quality_review'
where id = '40000000-0000-4000-8000-000000000011';
update public.publishing_orders set status = 'delivered'
where id = '40000000-0000-4000-8000-000000000011';

insert into public.publishing_payment_webhook_events
  (provider_event_id, payload_sha256, signature_verified_at)
values ('event_test_orvania_0001', repeat('a', 64), now());

do $$
begin
  begin
    insert into public.publishing_payment_webhook_events
      (provider_event_id, payload_sha256, signature_verified_at)
    values ('event_test_orvania_0001', repeat('a', 64), now());
    raise exception 'Expected duplicate webhook event to be rejected';
  exception when unique_violation then
    null;
  end;
end;
$$;

-- Active author A sees only A's own commercial rows.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000011', true);
do $$
declare n integer;
begin
  select count(*) into n from public.publishing_quotes;
  if n <> 3 then raise exception 'Author A expected 3 quotes, saw %', n; end if;
  select count(*) into n from public.publishing_orders;
  if n <> 2 then raise exception 'Author A expected 2 orders, saw %', n; end if;
  select count(*) into n from public.publishing_invoices;
  if n <> 2 then raise exception 'Author A expected 2 invoices (issued only), saw %', n; end if;
  select count(*) into n from public.publishing_payment_attempts;
  if n <> 1 then raise exception 'Author A expected 1 payment attempt, saw %', n; end if;
  select count(*) into n from public.author_accounts;
  if n <> 1 then raise exception 'Author A expected only own account mapping, saw %', n; end if;
end;
$$;
rollback;

-- Active author B sees only B's quote and no A order/invoice/payment.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000012', true);
do $$
declare n integer;
begin
  select count(*) into n from public.publishing_quotes;
  if n <> 1 then raise exception 'Author B expected 1 quote, saw %', n; end if;
  select count(*) into n from public.publishing_orders;
  if n <> 0 then raise exception 'Author B must not see Author A orders'; end if;
  select count(*) into n from public.publishing_invoices;
  if n <> 0 then raise exception 'Author B must not see Author A invoices'; end if;
  select count(*) into n from public.publishing_payment_attempts;
  if n <> 0 then raise exception 'Author B must not see Author A payment attempts'; end if;
end;
$$;
rollback;

-- Suspended author has no private commercial access.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000013', true);
do $$
declare n integer;
begin
  select count(*) into n from public.publishing_quotes;
  if n <> 0 then raise exception 'Suspended author must not see private quotes'; end if;
  select count(*) into n from public.publishing_orders;
  if n <> 0 then raise exception 'Suspended author must not see private orders'; end if;
end;
$$;
rollback;

-- Editor can read commercial records but cannot enumerate/provision author mappings.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', true);
do $$
declare n integer;
begin
  select count(*) into n from public.publishing_quotes;
  if n <> 4 then raise exception 'Editor expected all 4 quotes, saw %', n; end if;
  select count(*) into n from public.author_accounts;
  if n <> 0 then raise exception 'Editor must not enumerate author mappings'; end if;
end;
$$;
rollback;

-- Admin can read all commercial records and manage account mapping visibility.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', true);
do $$
declare n integer;
begin
  select count(*) into n from public.publishing_quotes;
  if n <> 4 then raise exception 'Admin expected all 4 quotes, saw %', n; end if;
  select count(*) into n from public.author_accounts;
  if n <> 3 then raise exception 'Admin expected 3 author mappings, saw %', n; end if;
  select count(*) into n from public.publishing_quote_requests;
  if n <> 5 then raise exception 'Admin expected 5 quote requests, saw %', n; end if;
end;
$$;
rollback;

reset role;

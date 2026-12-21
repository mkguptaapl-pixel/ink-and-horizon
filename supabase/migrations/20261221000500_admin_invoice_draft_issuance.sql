-- ORVANIA Phase 1: admin-created invoice drafts and deliberate issuance.
-- Drafts remain private to admins; authors can read only issued/paid invoices.
begin;

drop policy if exists "Authors can read own publishing invoices" on public.publishing_invoices;
create policy "Authors can read own issued publishing invoices"
on public.publishing_invoices for select to authenticated
using (
  status in ('issued', 'paid')
  and exists (
    select 1
    from public.publishing_orders po
    join public.author_accounts aa on aa.author_id = po.author_id
    where po.id = publishing_invoices.order_id
      and aa.auth_user_id = (select auth.uid())
      and aa.account_status = 'active'
  )
);

create or replace function public.admin_create_publishing_invoice_draft(
  p_order_id uuid,
  p_invoice_number text,
  p_due_at timestamptz default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $invoice$
declare
  v_order public.publishing_orders%rowtype;
  v_quote public.publishing_quotes%rowtype;
  v_request public.publishing_quote_requests%rowtype;
  v_invoice_id uuid;
begin
  if auth.uid() is null or not public.is_orvania_admin() then
    raise exception 'forbidden';
  end if;
  if p_order_id is null then raise exception 'invalid order reference'; end if;
  if p_invoice_number is null or p_invoice_number !~ '^[A-Za-z0-9][A-Za-z0-9_-]{3,39}$' then
    raise exception 'invalid invoice number';
  end if;
  if p_due_at is not null and p_due_at <= now() then
    raise exception 'due date must be in the future';
  end if;

  select * into v_order
  from public.publishing_orders
  where id = p_order_id
  for update;
  if not found or v_order.status <> 'awaiting_payment' then
    raise exception 'order is unavailable for invoicing';
  end if;
  if exists (select 1 from public.publishing_invoices where order_id = p_order_id) then
    raise exception 'an invoice already exists for this order';
  end if;

  select * into v_quote from public.publishing_quotes where id = v_order.quote_id;
  if not found or v_quote.status <> 'accepted' then
    raise exception 'order does not reference an accepted quote';
  end if;
  select * into v_request from public.publishing_quote_requests where id = v_quote.request_id;
  if not found then raise exception 'author billing contact is unavailable'; end if;

  insert into public.publishing_invoices (
    order_id, invoice_number, currency, subtotal_paise, tax_paise,
    recipient_snapshot, status, due_at
  ) values (
    v_order.id, p_invoice_number, v_order.currency, v_order.subtotal_paise, v_order.tax_paise,
    jsonb_build_object(
      'author_name', v_request.author_name,
      'author_email', v_request.author_email,
      'book_title', v_request.book_title
    ),
    'draft', p_due_at
  ) returning id into v_invoice_id;

  return v_invoice_id;
end;
$invoice$;

create or replace function public.admin_issue_publishing_invoice(p_invoice_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $issue$
declare
  v_invoice public.publishing_invoices%rowtype;
  v_issued_at timestamptz;
begin
  if auth.uid() is null or not public.is_orvania_admin() then
    raise exception 'forbidden';
  end if;
  if p_invoice_id is null then raise exception 'invalid invoice reference'; end if;

  select * into v_invoice
  from public.publishing_invoices
  where id = p_invoice_id
  for update;
  if not found then raise exception 'invoice is unavailable'; end if;
  if v_invoice.status <> 'draft' then raise exception 'only a draft invoice can be issued'; end if;
  if v_invoice.due_at is not null and v_invoice.due_at <= now() then
    raise exception 'invoice due date must be in the future';
  end if;

  v_issued_at := now();
  update public.publishing_invoices
     set status = 'issued', issued_at = v_issued_at, updated_at = v_issued_at
   where id = p_invoice_id;
  return v_issued_at;
end;
$issue$;

revoke all on function public.admin_create_publishing_invoice_draft(uuid,text,timestamptz) from public, anon;
revoke all on function public.admin_issue_publishing_invoice(uuid) from public, anon;
grant execute on function public.admin_create_publishing_invoice_draft(uuid,text,timestamptz) to authenticated;
grant execute on function public.admin_issue_publishing_invoice(uuid) to authenticated;

commit;

-- ORVANIA Phase 1: author acceptance of an explicitly sent quote.
-- Acceptance creates an awaiting-payment order snapshot only; it does not issue an invoice or collect payment.
begin;

drop policy if exists "Authors can read own publishing quotes" on public.publishing_quotes;
create policy "Authors can read own sent publishing quotes"
on public.publishing_quotes for select to authenticated
using (
  status in ('sent', 'accepted')
  and exists (
    select 1 from public.author_accounts aa
    where aa.auth_user_id = (select auth.uid())
      and aa.author_id = publishing_quotes.author_id
      and aa.account_status = 'active'
  )
);

create or replace function public.author_accept_publishing_quote(p_quote_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $accept$
declare
  v_author_id uuid;
  v_quote public.publishing_quotes%rowtype;
  v_order_id uuid;
  v_order_number text;
  v_snapshot jsonb;
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;

  select aa.author_id into v_author_id
  from public.author_accounts aa
  where aa.auth_user_id = (select auth.uid())
    and aa.account_status = 'active';

  if v_author_id is null then
    raise exception 'active author account required';
  end if;

  select * into v_quote
  from public.publishing_quotes
  where id = p_quote_id and author_id = v_author_id
  for update;

  if not found then
    raise exception 'quote is unavailable';
  end if;
  if v_quote.status <> 'sent' then
    raise exception 'only a sent quote can be accepted';
  end if;
  if v_quote.expires_at is not null and v_quote.expires_at <= now() then
    raise exception 'quote has expired; contact ORVANIA for a revised quote';
  end if;

  v_snapshot := jsonb_build_object(
    'quote_id', v_quote.id::text,
    'quote_number', v_quote.quote_number,
    'currency', v_quote.currency,
    'subtotal_paise', v_quote.subtotal_paise,
    'tax_paise', v_quote.tax_paise,
    'total_paise', v_quote.total_paise,
    'scope', v_quote.scope,
    'terms', v_quote.terms
  );

  update public.publishing_quotes
  set status = 'accepted', accepted_at = now(), updated_at = now()
  where id = v_quote.id;

  v_order_number := 'ORV-O-' || to_char(now() at time zone 'UTC', 'YYMMDD')
    || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

  insert into public.publishing_orders (
    quote_id, author_id, order_number, currency,
    subtotal_paise, tax_paise, accepted_quote_snapshot
  ) values (
    v_quote.id, v_author_id, v_order_number, v_quote.currency,
    v_quote.subtotal_paise, v_quote.tax_paise, v_snapshot
  ) returning id into v_order_id;

  return v_order_id;
end;
$accept$;

revoke all on function public.author_accept_publishing_quote(uuid) from public, anon;
grant execute on function public.author_accept_publishing_quote(uuid) to authenticated;

commit;

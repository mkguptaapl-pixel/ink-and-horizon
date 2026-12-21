-- ORVANIA Phase 1: create a draft quote from an authorised admin action.
-- This function is transactional and never sends a quote or creates an order/payment.
begin;

create or replace function public.admin_create_publishing_quote_draft(
  p_request_id uuid,
  p_quote_number text,
  p_subtotal_paise bigint,
  p_tax_paise bigint,
  p_scope jsonb,
  p_terms text,
  p_expires_at timestamptz default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $quote$
declare
  v_request public.publishing_quote_requests%rowtype;
  v_author_id uuid;
  v_quote_id uuid;
begin
  if auth.uid() is null or not public.is_orvania_admin() then
    raise exception 'forbidden';
  end if;

  if p_quote_number is null or p_quote_number !~ '^[A-Za-z0-9][A-Za-z0-9_-]{3,39}$' then
    raise exception 'invalid quote number';
  end if;
  if p_subtotal_paise is null or p_subtotal_paise <= 0 or p_subtotal_paise > 100000000000 then
    raise exception 'invalid subtotal';
  end if;
  if p_tax_paise is null or p_tax_paise < 0 or p_tax_paise > 100000000000 then
    raise exception 'invalid tax';
  end if;
  if p_scope is null or jsonb_typeof(p_scope) <> 'array'
     or jsonb_array_length(p_scope) < 1 or jsonb_array_length(p_scope) > 30 then
    raise exception 'invalid quote scope';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_scope) as scope_item(value)
    where jsonb_typeof(scope_item.value) <> 'object'
       or length(btrim(coalesce(scope_item.value->>'item',''))) not between 1 and 180
  ) then
    raise exception 'invalid scope item';
  end if;
  if p_terms is null or length(p_terms) > 5000 then
    raise exception 'invalid terms';
  end if;
  if p_expires_at is not null and p_expires_at <= now() then
    raise exception 'expiry must be in the future';
  end if;

  select * into v_request
  from public.publishing_quote_requests
  where id = p_request_id
  for update;

  if not found or v_request.status in ('quoted','closed','withdrawn') then
    raise exception 'request is unavailable for quoting';
  end if;
  if exists (select 1 from public.publishing_quotes where request_id = p_request_id) then
    raise exception 'a quote already exists for this request';
  end if;

  v_author_id := v_request.author_id;
  if v_author_id is null then
    insert into public.authors(name, is_public)
    values (v_request.author_name, false)
    returning id into v_author_id;

    update public.publishing_quote_requests
       set author_id = v_author_id, status = 'in_review', updated_at = now()
     where id = p_request_id;
  end if;

  insert into public.publishing_quotes(
    request_id, author_id, quote_number, subtotal_paise, tax_paise,
    scope, terms, status, expires_at, created_by
  ) values (
    p_request_id, v_author_id, p_quote_number, p_subtotal_paise, p_tax_paise,
    p_scope, p_terms, 'draft', p_expires_at, auth.uid()
  ) returning id into v_quote_id;

  return v_quote_id;
end;
$quote$;

revoke all on function public.admin_create_publishing_quote_draft(uuid,text,bigint,bigint,jsonb,text,timestamptz) from public, anon;
grant execute on function public.admin_create_publishing_quote_draft(uuid,text,bigint,bigint,jsonb,text,timestamptz) to authenticated;

commit;

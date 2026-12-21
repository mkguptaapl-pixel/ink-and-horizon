-- ORVANIA Phase 1: authorised admin marks a reviewed draft as formally sent.
-- This records the business action only; it does not deliver email.
begin;

alter table public.publishing_quotes
  add column if not exists sent_by uuid references auth.users(id) on delete set null;

create or replace function public.admin_mark_publishing_quote_sent(p_quote_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $send$
declare
  v_quote public.publishing_quotes%rowtype;
  v_sent_at timestamptz;
begin
  if auth.uid() is null or not public.is_orvania_admin() then
    raise exception 'forbidden';
  end if;
  if p_quote_id is null then
    raise exception 'invalid quote reference';
  end if;

  select * into v_quote
  from public.publishing_quotes
  where id = p_quote_id
  for update;

  if not found then
    raise exception 'quote is unavailable';
  end if;
  if v_quote.status <> 'draft' then
    raise exception 'only a draft quote can be marked sent';
  end if;
  if v_quote.expires_at is not null and v_quote.expires_at <= now() then
    raise exception 'quote has expired; revise it before sending';
  end if;

  v_sent_at := now();
  update public.publishing_quotes
     set status = 'sent', sent_at = v_sent_at, sent_by = auth.uid(), updated_at = v_sent_at
   where id = p_quote_id;

  update public.publishing_quote_requests
     set status = 'quoted', updated_at = v_sent_at
   where id = v_quote.request_id;

  return v_sent_at;
end;
$send$;

revoke all on function public.admin_mark_publishing_quote_sent(uuid) from public, anon;
grant execute on function public.admin_mark_publishing_quote_sent(uuid) to authenticated;

commit;

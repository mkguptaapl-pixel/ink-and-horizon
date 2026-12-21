-- Roll back 20261221000600_razorpay_sandbox_payment_workflow.sql.
begin;
drop function if exists public.author_confirm_razorpay_checkout(uuid,text);
drop function if exists public.process_razorpay_payment_webhook(text,text,text,text,text,bigint,text);
drop function if exists public.author_prepare_razorpay_payment(uuid,text);
drop index if exists public.publishing_payment_attempts_one_active_per_invoice_idx;
-- Restore the original payment transition rules.
create or replace function public.enforce_commercial_status_transition()
returns trigger language plpgsql set search_path = '' as $$
declare allowed boolean := false;
begin
  if new.status is not distinct from old.status then return new; end if;
  if tg_table_name = 'publishing_quotes' then
    allowed := (old.status = 'draft' and new.status in ('sent','withdrawn'))
      or (old.status = 'sent' and new.status in ('accepted','rejected','expired','withdrawn'));
  elsif tg_table_name = 'publishing_orders' then
    allowed := (old.status = 'awaiting_payment' and new.status in ('paid','cancelled'))
      or (old.status = 'paid' and new.status in ('in_production','refunded'))
      or (old.status = 'in_production' and new.status = 'quality_review')
      or (old.status = 'quality_review' and new.status in ('in_production','delivered'));
  elsif tg_table_name = 'publishing_invoices' then
    allowed := (old.status = 'draft' and new.status in ('issued','void'))
      or (old.status = 'issued' and new.status in ('paid','void'));
  elsif tg_table_name = 'publishing_payment_attempts' then
    allowed := (old.status = 'created' and new.status in ('authorized','captured','failed'))
      or (old.status = 'authorized' and new.status in ('captured','failed'))
      or (old.status = 'captured' and new.status = 'refunded');
  end if;
  if not allowed then raise exception 'Invalid status transition on %: % -> %', tg_table_name, old.status, new.status; end if;
  return new;
end;
$$;
commit;

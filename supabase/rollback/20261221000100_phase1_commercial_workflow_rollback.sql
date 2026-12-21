-- MANUAL ROLLBACK for 20261221000100_phase1_commercial_workflow.sql.
-- Use only in the same disposable database where the migration was tested.
-- This removes all data in these newly-created workflow tables.

begin;

drop trigger if exists publishing_quotes_immutable_snapshot on public.publishing_quotes;
drop trigger if exists publishing_orders_immutable_snapshot on public.publishing_orders;
drop trigger if exists publishing_invoices_immutable_snapshot on public.publishing_invoices;
drop trigger if exists publishing_orders_validate_accepted_quote on public.publishing_orders;
drop trigger if exists publishing_invoices_validate_order on public.publishing_invoices;
drop trigger if exists publishing_payment_attempts_validate_invoice on public.publishing_payment_attempts;
drop trigger if exists publishing_quotes_status_transition on public.publishing_quotes;
drop trigger if exists publishing_orders_status_transition on public.publishing_orders;
drop trigger if exists publishing_invoices_status_transition on public.publishing_invoices;
drop trigger if exists publishing_payment_attempts_status_transition on public.publishing_payment_attempts;

drop function if exists public.enforce_commercial_status_transition();
drop function if exists public.validate_payment_attempt_invoice();
drop function if exists public.validate_invoice_against_order();
drop function if exists public.validate_order_from_accepted_quote();
drop function if exists public.prevent_sent_quote_snapshot_mutation();
drop function if exists public.prevent_order_snapshot_mutation();
drop function if exists public.prevent_issued_invoice_snapshot_mutation();
drop function if exists public.consume_publishing_quote_request_rate_limit(text);
drop function if exists public.is_orvania_account_manager();

drop table if exists public.publishing_payment_webhook_events;
drop table if exists public.publishing_quote_request_rate_limits;
drop table if exists public.publishing_payment_attempts;
drop table if exists public.publishing_invoices;
drop table if exists public.publishing_orders;
drop table if exists public.publishing_quotes;
drop table if exists public.publishing_quote_requests;
drop table if exists public.author_accounts;

commit;

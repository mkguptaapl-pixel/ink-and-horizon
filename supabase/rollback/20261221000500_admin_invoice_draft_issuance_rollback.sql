-- Roll back 20261221000500_admin_invoice_draft_issuance.sql.
begin;
drop function if exists public.admin_issue_publishing_invoice(uuid);
drop function if exists public.admin_create_publishing_invoice_draft(uuid,text,timestamptz);
drop policy if exists "Authors can read own issued publishing invoices" on public.publishing_invoices;
create policy "Authors can read own publishing invoices"
on public.publishing_invoices for select to authenticated
using (exists (
  select 1
  from public.publishing_orders po
  join public.author_accounts aa on aa.author_id = po.author_id
  where po.id = publishing_invoices.order_id
    and aa.auth_user_id = (select auth.uid())
    and aa.account_status = 'active'
));
commit;

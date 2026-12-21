-- Roll back 20261221000300_author_quote_acceptance.sql.
begin;
drop function if exists public.author_accept_publishing_quote(uuid);
drop policy if exists "Authors can read own sent publishing quotes" on public.publishing_quotes;
create policy "Authors can read own publishing quotes"
on public.publishing_quotes for select to authenticated
using (exists (
  select 1 from public.author_accounts aa
  where aa.auth_user_id = (select auth.uid())
    and aa.author_id = publishing_quotes.author_id
    and aa.account_status = 'active'
));
commit;

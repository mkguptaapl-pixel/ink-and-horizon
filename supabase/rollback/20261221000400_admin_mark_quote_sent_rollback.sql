-- Roll back 20261221000400_admin_mark_quote_sent.sql.
begin;
drop function if exists public.admin_mark_publishing_quote_sent(uuid);
commit;

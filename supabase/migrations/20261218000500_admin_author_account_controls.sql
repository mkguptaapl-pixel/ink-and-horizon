-- ORVANIA PUBLISHING: administrator author-account controls and audit trail.
-- Apply after author identity migration. Validate only in disposable Supabase first.

begin;

alter table public.author_accounts
  add column if not exists updated_at timestamptz not null default now(),
  add column if not exists account_status_updated_by uuid references auth.users(id) on delete set null,
  add column if not exists account_status_updated_at timestamptz;

create or replace function public.audit_orvania_author_account_status()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.account_status is distinct from old.account_status then
    new.account_status_updated_by := (select auth.uid());
    new.account_status_updated_at := pg_catalog.now();
    new.updated_at := pg_catalog.now();
  end if;
  return new;
end;
$$;

revoke all on function public.audit_orvania_author_account_status() from public,anon,authenticated;
drop trigger if exists on_orvania_author_account_status_update on public.author_accounts;
create trigger on_orvania_author_account_status_update
before update of account_status on public.author_accounts
for each row execute function public.audit_orvania_author_account_status();

commit;

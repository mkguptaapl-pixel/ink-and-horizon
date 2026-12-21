-- ORVANIA Phase 1 commercial workflow foundation.
-- eBook and audiobook publishing only. Additive draft; NOT applied to any database.
-- Requires the existing public.authors, public.admin_users and public.is_orvania_admin()
-- objects from supabase-schema.sql. Apply only to a disposable Supabase project after
-- the verification script and security review pass. No browser role can mutate records.

begin;

-- One private mapping per Auth user and one Auth user per author profile.
create table if not exists public.author_accounts (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users(id) on delete cascade,
  author_id uuid not null unique references public.authors(id) on delete restrict,
  account_status text not null default 'invited'
    check (account_status in ('invited', 'active', 'suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.is_orvania_account_manager()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admin_users
    where user_id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_orvania_account_manager() from public, anon;
grant execute on function public.is_orvania_account_manager() to authenticated;

alter table public.author_accounts enable row level security;
drop policy if exists "Authors can read own account mapping" on public.author_accounts;
create policy "Authors can read own account mapping"
on public.author_accounts for select to authenticated
using (
  auth_user_id = (select auth.uid())
  or public.is_orvania_account_manager()
);

revoke all on table public.author_accounts from public, anon, authenticated;
grant select on table public.author_accounts to authenticated;
grant all on table public.author_accounts to service_role;

-- Public enquiry intake is deliberately separate from authenticated commercial records.
-- A server-side Edge Function will validate and insert these requests with service_role.
create table if not exists public.publishing_quote_requests (
  id uuid primary key default gen_random_uuid(),
  author_id uuid references public.authors(id) on delete set null,
  author_name text not null check (char_length(btrim(author_name)) between 2 and 100),
  author_email text not null check (
    char_length(author_email) between 5 and 254
    and author_email = lower(btrim(author_email))
    and author_email ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
  ),
  book_title text not null check (char_length(btrim(book_title)) between 1 and 180),
  publishing_format text not null
    check (publishing_format in ('ebook', 'audiobook', 'both')),
  project_brief text not null default '' check (char_length(project_brief) <= 2000),
  privacy_consented_at timestamptz not null,
  status text not null default 'new'
    check (status in ('new', 'in_review', 'quoted', 'closed', 'withdrawn')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists publishing_quote_requests_status_created_idx
  on public.publishing_quote_requests(status, created_at desc);
create index if not exists publishing_quote_requests_author_created_idx
  on public.publishing_quote_requests(author_id, created_at desc)
  where author_id is not null;

create table if not exists public.publishing_quote_request_rate_limits (
  key_hash text primary key check (key_hash ~ '^[a-f0-9]{64}$'),
  window_started_at timestamptz not null,
  request_count integer not null check (request_count >= 0)
);

alter table public.publishing_quote_request_rate_limits enable row level security;
revoke all on table public.publishing_quote_request_rate_limits from public, anon, authenticated;
grant all on table public.publishing_quote_request_rate_limits to service_role;

create or replace function public.consume_publishing_quote_request_rate_limit(p_key_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $limit$
declare
  v_count integer;
begin
  if p_key_hash is null or p_key_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'invalid rate-limit key';
  end if;

  insert into public.publishing_quote_request_rate_limits as limits
    (key_hash, window_started_at, request_count)
  values
    (p_key_hash, now(), 1)
  on conflict (key_hash) do update
    set window_started_at = case
          when limits.window_started_at <= now() - interval '15 minutes' then now()
          else limits.window_started_at
        end,
        request_count = case
          when limits.window_started_at <= now() - interval '15 minutes' then 1
          else limits.request_count + 1
        end
  returning request_count into v_count;

  delete from public.publishing_quote_request_rate_limits
   where window_started_at < now() - interval '1 day';

  return v_count <= 5;
end;
$limit$;

revoke all on function public.consume_publishing_quote_request_rate_limit(text) from public, anon, authenticated;
grant execute on function public.consume_publishing_quote_request_rate_limit(text) to service_role;

create table if not exists public.publishing_quotes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.publishing_quote_requests(id) on delete restrict,
  author_id uuid not null references public.authors(id) on delete restrict,
  quote_number text not null unique check (char_length(quote_number) between 4 and 40),
  currency text not null default 'INR' check (currency = 'INR'),
  subtotal_paise bigint not null check (subtotal_paise > 0),
  tax_paise bigint not null default 0 check (tax_paise >= 0),
  total_paise bigint generated always as (subtotal_paise + tax_paise) stored,
  scope jsonb not null check (jsonb_typeof(scope) = 'array' and jsonb_array_length(scope) > 0),
  terms text not null default '' check (char_length(terms) <= 5000),
  status text not null default 'draft'
    check (status in ('draft', 'sent', 'accepted', 'rejected', 'expired', 'withdrawn')),
  expires_at timestamptz,
  sent_at timestamptz,
  accepted_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, author_id),
  check (status <> 'sent' or sent_at is not null),
  check (status <> 'accepted' or (accepted_at is not null and sent_at is not null))
);

create index if not exists publishing_quotes_author_created_idx
  on public.publishing_quotes(author_id, created_at desc);
create index if not exists publishing_quotes_status_created_idx
  on public.publishing_quotes(status, created_at desc);

create table if not exists public.publishing_orders (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null unique references public.publishing_quotes(id) on delete restrict,
  author_id uuid not null references public.authors(id) on delete restrict,
  order_number text not null unique check (char_length(order_number) between 4 and 40),
  currency text not null default 'INR' check (currency = 'INR'),
  subtotal_paise bigint not null check (subtotal_paise > 0),
  tax_paise bigint not null default 0 check (tax_paise >= 0),
  total_paise bigint generated always as (subtotal_paise + tax_paise) stored,
  accepted_quote_snapshot jsonb not null
    check (jsonb_typeof(accepted_quote_snapshot) = 'object'),
  status text not null default 'awaiting_payment'
    check (status in ('awaiting_payment', 'paid', 'in_production', 'quality_review', 'delivered', 'cancelled', 'refunded')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists publishing_orders_author_created_idx
  on public.publishing_orders(author_id, created_at desc);
create index if not exists publishing_orders_status_created_idx
  on public.publishing_orders(status, created_at desc);

create table if not exists public.publishing_invoices (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.publishing_orders(id) on delete restrict,
  invoice_number text not null unique check (char_length(invoice_number) between 4 and 40),
  currency text not null default 'INR' check (currency = 'INR'),
  subtotal_paise bigint not null check (subtotal_paise > 0),
  tax_paise bigint not null default 0 check (tax_paise >= 0),
  total_paise bigint generated always as (subtotal_paise + tax_paise) stored,
  recipient_snapshot jsonb not null check (jsonb_typeof(recipient_snapshot) = 'object'),
  status text not null default 'draft' check (status in ('draft', 'issued', 'paid', 'void')),
  issued_at timestamptz,
  due_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, order_id),
  check (status not in ('issued', 'paid') or issued_at is not null),
  check (status <> 'paid' or paid_at is not null)
);

create table if not exists public.publishing_payment_attempts (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.publishing_orders(id) on delete restrict,
  invoice_id uuid not null,
  provider text not null default 'razorpay' check (provider = 'razorpay'),
  provider_order_id text not null unique check (char_length(provider_order_id) between 1 and 100),
  provider_payment_id text unique,
  currency text not null default 'INR' check (currency = 'INR'),
  amount_paise bigint not null check (amount_paise > 0),
  status text not null default 'created'
    check (status in ('created', 'authorized', 'captured', 'failed', 'refunded')),
  captured_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'captured' or (provider_payment_id is not null and captured_at is not null)),
  constraint publishing_payment_attempts_invoice_order_fk
    foreign key (invoice_id, order_id)
    references public.publishing_invoices(id, order_id) on delete restrict
);

create index if not exists publishing_payment_attempts_order_created_idx
  on public.publishing_payment_attempts(order_id, created_at desc);

-- Store verified event metadata and a digest, never raw webhook bodies or secrets.
create table if not exists public.publishing_payment_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'razorpay' check (provider = 'razorpay'),
  provider_event_id text not null check (char_length(provider_event_id) between 1 and 160),
  payload_sha256 text not null check (payload_sha256 ~ '^[a-f0-9]{64}$'),
  signature_verified_at timestamptz not null,
  processing_status text not null default 'received'
    check (processing_status in ('received', 'processing', 'processed', 'failed')),
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  last_error_code text check (last_error_code is null or char_length(last_error_code) <= 80),
  unique(provider, provider_event_id),
  check (processing_status <> 'processed' or processed_at is not null)
);

-- Once a quote is sent, its commercial snapshot cannot be silently edited.
create or replace function public.prevent_sent_quote_snapshot_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status <> 'draft' and (
    new.request_id is distinct from old.request_id
    or new.author_id is distinct from old.author_id
    or new.quote_number is distinct from old.quote_number
    or new.currency is distinct from old.currency
    or new.subtotal_paise is distinct from old.subtotal_paise
    or new.tax_paise is distinct from old.tax_paise
    or new.scope is distinct from old.scope
    or new.terms is distinct from old.terms
    or new.expires_at is distinct from old.expires_at
  ) then
    raise exception 'A sent quote snapshot is immutable; issue a revised quote instead';
  end if;
  return new;
end;
$$;

create trigger publishing_quotes_immutable_snapshot
before update on public.publishing_quotes
for each row execute function public.prevent_sent_quote_snapshot_mutation();

-- Orders and issued invoice snapshots are immutable; only workflow/payment state may move.
create or replace function public.prevent_order_snapshot_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.quote_id is distinct from old.quote_id
    or new.author_id is distinct from old.author_id
    or new.order_number is distinct from old.order_number
    or new.currency is distinct from old.currency
    or new.subtotal_paise is distinct from old.subtotal_paise
    or new.tax_paise is distinct from old.tax_paise
    or new.accepted_quote_snapshot is distinct from old.accepted_quote_snapshot
  then
    raise exception 'An order snapshot is immutable';
  end if;
  return new;
end;
$$;

create trigger publishing_orders_immutable_snapshot
before update on public.publishing_orders
for each row execute function public.prevent_order_snapshot_mutation();

create or replace function public.prevent_issued_invoice_snapshot_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status <> 'draft' and (
    new.order_id is distinct from old.order_id
    or new.invoice_number is distinct from old.invoice_number
    or new.currency is distinct from old.currency
    or new.subtotal_paise is distinct from old.subtotal_paise
    or new.tax_paise is distinct from old.tax_paise
    or new.recipient_snapshot is distinct from old.recipient_snapshot
    or new.issued_at is distinct from old.issued_at
    or new.due_at is distinct from old.due_at
  ) then
    raise exception 'An issued invoice snapshot is immutable; issue a credit note or replacement instead';
  end if;
  return new;
end;
$$;

create trigger publishing_invoices_immutable_snapshot
before update on public.publishing_invoices
for each row execute function public.prevent_issued_invoice_snapshot_mutation();

-- Cross-row integrity and legal state transitions are enforced in the database,
-- even when trusted server code is changed or a webhook is retried.
create or replace function public.validate_order_from_accepted_quote()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  q public.publishing_quotes%rowtype;
begin
  select * into q
  from public.publishing_quotes
  where id = new.quote_id
  for update;

  if not found or q.status <> 'accepted' then
    raise exception 'An order can only be created from an accepted quote';
  end if;
  if new.author_id is distinct from q.author_id
    or new.currency is distinct from q.currency
    or new.subtotal_paise is distinct from q.subtotal_paise
    or new.tax_paise is distinct from q.tax_paise
    or (new.subtotal_paise + new.tax_paise) is distinct from q.total_paise
  then
    raise exception 'Order amount, currency and author must match the accepted quote';
  end if;
  if new.accepted_quote_snapshot->>'quote_id' is distinct from q.id::text
    or new.accepted_quote_snapshot->>'quote_number' is distinct from q.quote_number
    or new.accepted_quote_snapshot->>'currency' is distinct from q.currency
    or new.accepted_quote_snapshot->>'subtotal_paise' is distinct from q.subtotal_paise::text
    or new.accepted_quote_snapshot->>'tax_paise' is distinct from q.tax_paise::text
    or new.accepted_quote_snapshot->>'total_paise' is distinct from q.total_paise::text
    or new.accepted_quote_snapshot->'scope' is distinct from q.scope
    or new.accepted_quote_snapshot->>'terms' is distinct from q.terms
  then
    raise exception 'Order must preserve the complete accepted quote snapshot';
  end if;
  return new;
end;
$$;

create trigger publishing_orders_validate_accepted_quote
before insert on public.publishing_orders
for each row execute function public.validate_order_from_accepted_quote();

create or replace function public.validate_invoice_against_order()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  o public.publishing_orders%rowtype;
begin
  select * into o
  from public.publishing_orders
  where id = new.order_id
  for update;

  if not found or o.status <> 'awaiting_payment' then
    raise exception 'An invoice can only be created for an order awaiting payment';
  end if;
  if new.currency is distinct from o.currency
    or new.subtotal_paise is distinct from o.subtotal_paise
    or new.tax_paise is distinct from o.tax_paise
    or (new.subtotal_paise + new.tax_paise) is distinct from o.total_paise
  then
    raise exception 'Invoice amounts and currency must match the order';
  end if;
  return new;
end;
$$;

create trigger publishing_invoices_validate_order
before insert on public.publishing_invoices
for each row execute function public.validate_invoice_against_order();

create or replace function public.validate_payment_attempt_invoice()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  i public.publishing_invoices%rowtype;
begin
  select * into i
  from public.publishing_invoices
  where id = new.invoice_id and order_id = new.order_id
  for update;

  if not found then
    raise exception 'Payment attempt invoice must belong to the same order';
  end if;
  if new.currency is distinct from i.currency
    or new.amount_paise is distinct from i.total_paise
  then
    raise exception 'Payment amount and currency must match the issued invoice';
  end if;
  if tg_op = 'INSERT' and i.status <> 'issued' then
    raise exception 'A payment attempt requires an issued invoice';
  end if;
  if tg_op = 'UPDATE' and (
    new.order_id is distinct from old.order_id
    or new.invoice_id is distinct from old.invoice_id
    or new.provider is distinct from old.provider
    or new.provider_order_id is distinct from old.provider_order_id
    or new.currency is distinct from old.currency
    or new.amount_paise is distinct from old.amount_paise
  ) then
    raise exception 'Payment attempt amount and provider order snapshot are immutable';
  end if;
  return new;
end;
$$;

create trigger publishing_payment_attempts_validate_invoice
before insert or update on public.publishing_payment_attempts
for each row execute function public.validate_payment_attempt_invoice();

create or replace function public.enforce_commercial_status_transition()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  allowed boolean := false;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  if tg_table_name = 'publishing_quotes' then
    allowed :=
      (old.status = 'draft' and new.status in ('sent', 'withdrawn'))
      or (old.status = 'sent' and new.status in ('accepted', 'rejected', 'expired', 'withdrawn'));
  elsif tg_table_name = 'publishing_orders' then
    allowed :=
      (old.status = 'awaiting_payment' and new.status in ('paid', 'cancelled'))
      or (old.status = 'paid' and new.status in ('in_production', 'refunded'))
      or (old.status = 'in_production' and new.status = 'quality_review')
      or (old.status = 'quality_review' and new.status in ('in_production', 'delivered'));
  elsif tg_table_name = 'publishing_invoices' then
    allowed :=
      (old.status = 'draft' and new.status in ('issued', 'void'))
      or (old.status = 'issued' and new.status in ('paid', 'void'));
  elsif tg_table_name = 'publishing_payment_attempts' then
    allowed :=
      (old.status = 'created' and new.status in ('authorized', 'captured', 'failed'))
      or (old.status = 'authorized' and new.status in ('captured', 'failed'))
      or (old.status = 'captured' and new.status = 'refunded');
  end if;

  if not allowed then
    raise exception 'Invalid status transition on %: % -> %',
      tg_table_name, old.status, new.status;
  end if;
  return new;
end;
$$;

create trigger publishing_quotes_status_transition
before update of status on public.publishing_quotes
for each row execute function public.enforce_commercial_status_transition();
create trigger publishing_orders_status_transition
before update of status on public.publishing_orders
for each row execute function public.enforce_commercial_status_transition();
create trigger publishing_invoices_status_transition
before update of status on public.publishing_invoices
for each row execute function public.enforce_commercial_status_transition();
create trigger publishing_payment_attempts_status_transition
before update of status on public.publishing_payment_attempts
for each row execute function public.enforce_commercial_status_transition();

-- Every table is private. Browser clients get read-only access to the rows they own;
-- trusted server functions use service_role for all writes and webhook processing.
alter table public.publishing_quote_requests enable row level security;
alter table public.publishing_quotes enable row level security;
alter table public.publishing_orders enable row level security;
alter table public.publishing_invoices enable row level security;
alter table public.publishing_payment_attempts enable row level security;
alter table public.publishing_payment_webhook_events enable row level security;

create policy "Admins can read publishing quote requests"
on public.publishing_quote_requests for select to authenticated
using (public.is_orvania_admin());

create policy "Admins can read all publishing quotes"
on public.publishing_quotes for select to authenticated
using (public.is_orvania_admin());
create policy "Authors can read own publishing quotes"
on public.publishing_quotes for select to authenticated
using (exists (
  select 1 from public.author_accounts aa
  where aa.auth_user_id = (select auth.uid())
    and aa.author_id = publishing_quotes.author_id
    and aa.account_status = 'active'
));

create policy "Admins can read all publishing orders"
on public.publishing_orders for select to authenticated
using (public.is_orvania_admin());
create policy "Authors can read own publishing orders"
on public.publishing_orders for select to authenticated
using (exists (
  select 1 from public.author_accounts aa
  where aa.auth_user_id = (select auth.uid())
    and aa.author_id = publishing_orders.author_id
    and aa.account_status = 'active'
));

create policy "Admins can read all publishing invoices"
on public.publishing_invoices for select to authenticated
using (public.is_orvania_admin());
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

create policy "Admins can read all publishing payment attempts"
on public.publishing_payment_attempts for select to authenticated
using (public.is_orvania_admin());
create policy "Authors can read own publishing payment attempts"
on public.publishing_payment_attempts for select to authenticated
using (exists (
  select 1 from public.author_accounts aa
  where aa.auth_user_id = (select auth.uid())
    and aa.account_status = 'active'
    and aa.author_id = (
      select po.author_id from public.publishing_orders po
      where po.id = publishing_payment_attempts.order_id
    )
));

revoke all on table public.publishing_quote_requests,
  public.publishing_quotes,
  public.publishing_orders,
  public.publishing_invoices,
  public.publishing_payment_attempts,
  public.publishing_payment_webhook_events
from public, anon, authenticated;

grant select on table public.publishing_quote_requests,
  public.publishing_quotes,
  public.publishing_orders,
  public.publishing_invoices,
  public.publishing_payment_attempts
to authenticated;

grant all on table public.publishing_quote_requests,
  public.publishing_quotes,
  public.publishing_orders,
  public.publishing_invoices,
  public.publishing_payment_attempts,
  public.publishing_payment_webhook_events,
  public.author_accounts
to service_role;

comment on table public.author_accounts is
  'Private Auth-user to author-profile mapping. Authors can read only their own mapping; only trusted service role provisions or changes mappings.';
comment on table public.publishing_quote_requests is
  'Private Phase 1 eBook/audiobook quote enquiries. Insert and workflow access are server-side only.';
comment on table public.publishing_quotes is
  'Written INR quote snapshots. Authors and authorised staff can read; all mutations are server-side only.';
comment on table public.publishing_orders is
  'Accepted quote converted into an immutable commercial order snapshot. Writes are server-side only.';
comment on table public.publishing_invoices is
  'Invoice snapshots tied one-to-one to an order. Tax/legal invoice fields require India GST review before production.';
comment on table public.publishing_payment_attempts is
  'Razorpay INR payment attempts. Status must be advanced only after verified server-side provider responses/webhooks.';
comment on table public.publishing_payment_webhook_events is
  'Idempotency ledger for signature-verified webhook events; stores payload digest, not raw payload or secrets.';

commit;
),
  window_started_at timestamptz not null,
  request_count integer not null check (request_count >= 0)
);

alter table public.publishing_quote_request_rate_limits enable row level security;
revoke all on table public.publishing_quote_request_rate_limits from public, anon, authenticated;
grant all on table public.publishing_quote_request_rate_limits to service_role;

create or replace function public.consume_publishing_quote_request_rate_limit(p_key_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $limit$
declare
  v_count integer;
begin
  if p_key_hash is null or p_key_hash !~ '^[a-f0-9]{64}
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.publishing_quote_requests(id) on delete restrict,
  author_id uuid not null references public.authors(id) on delete restrict,
  quote_number text not null unique check (char_length(quote_number) between 4 and 40),
  currency text not null default 'INR' check (currency = 'INR'),
  subtotal_paise bigint not null check (subtotal_paise > 0),
  tax_paise bigint not null default 0 check (tax_paise >= 0),
  total_paise bigint generated always as (subtotal_paise + tax_paise) stored,
  scope jsonb not null check (jsonb_typeof(scope) = 'array' and jsonb_array_length(scope) > 0),
  terms text not null default '' check (char_length(terms) <= 5000),
  status text not null default 'draft'
    check (status in ('draft', 'sent', 'accepted', 'rejected', 'expired', 'withdrawn')),
  expires_at timestamptz,
  sent_at timestamptz,
  accepted_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, author_id),
  check (status <> 'sent' or sent_at is not null),
  check (status <> 'accepted' or (accepted_at is not null and sent_at is not null))
);

create index if not exists publishing_quotes_author_created_idx
  on public.publishing_quotes(author_id, created_at desc);
create index if not exists publishing_quotes_status_created_idx
  on public.publishing_quotes(status, created_at desc);

create table if not exists public.publishing_orders (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null unique references public.publishing_quotes(id) on delete restrict,
  author_id uuid not null references public.authors(id) on delete restrict,
  order_number text not null unique check (char_length(order_number) between 4 and 40),
  currency text not null default 'INR' check (currency = 'INR'),
  subtotal_paise bigint not null check (subtotal_paise > 0),
  tax_paise bigint not null default 0 check (tax_paise >= 0),
  total_paise bigint generated always as (subtotal_paise + tax_paise) stored,
  accepted_quote_snapshot jsonb not null
    check (jsonb_typeof(accepted_quote_snapshot) = 'object'),
  status text not null default 'awaiting_payment'
    check (status in ('awaiting_payment', 'paid', 'in_production', 'quality_review', 'delivered', 'cancelled', 'refunded')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists publishing_orders_author_created_idx
  on public.publishing_orders(author_id, created_at desc);
create index if not exists publishing_orders_status_created_idx
  on public.publishing_orders(status, created_at desc);

create table if not exists public.publishing_invoices (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.publishing_orders(id) on delete restrict,
  invoice_number text not null unique check (char_length(invoice_number) between 4 and 40),
  currency text not null default 'INR' check (currency = 'INR'),
  subtotal_paise bigint not null check (subtotal_paise > 0),
  tax_paise bigint not null default 0 check (tax_paise >= 0),
  total_paise bigint generated always as (subtotal_paise + tax_paise) stored,
  recipient_snapshot jsonb not null check (jsonb_typeof(recipient_snapshot) = 'object'),
  status text not null default 'draft' check (status in ('draft', 'issued', 'paid', 'void')),
  issued_at timestamptz,
  due_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, order_id),
  check (status not in ('issued', 'paid') or issued_at is not null),
  check (status <> 'paid' or paid_at is not null)
);

create table if not exists public.publishing_payment_attempts (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.publishing_orders(id) on delete restrict,
  invoice_id uuid not null,
  provider text not null default 'razorpay' check (provider = 'razorpay'),
  provider_order_id text not null unique check (char_length(provider_order_id) between 1 and 100),
  provider_payment_id text unique,
  currency text not null default 'INR' check (currency = 'INR'),
  amount_paise bigint not null check (amount_paise > 0),
  status text not null default 'created'
    check (status in ('created', 'authorized', 'captured', 'failed', 'refunded')),
  captured_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'captured' or (provider_payment_id is not null and captured_at is not null)),
  constraint publishing_payment_attempts_invoice_order_fk
    foreign key (invoice_id, order_id)
    references public.publishing_invoices(id, order_id) on delete restrict
);

create index if not exists publishing_payment_attempts_order_created_idx
  on public.publishing_payment_attempts(order_id, created_at desc);

-- Store verified event metadata and a digest, never raw webhook bodies or secrets.
create table if not exists public.publishing_payment_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'razorpay' check (provider = 'razorpay'),
  provider_event_id text not null check (char_length(provider_event_id) between 1 and 160),
  payload_sha256 text not null check (payload_sha256 ~ '^[a-f0-9]{64}$'),
  signature_verified_at timestamptz not null,
  processing_status text not null default 'received'
    check (processing_status in ('received', 'processing', 'processed', 'failed')),
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  last_error_code text check (last_error_code is null or char_length(last_error_code) <= 80),
  unique(provider, provider_event_id),
  check (processing_status <> 'processed' or processed_at is not null)
);

-- Once a quote is sent, its commercial snapshot cannot be silently edited.
create or replace function public.prevent_sent_quote_snapshot_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status <> 'draft' and (
    new.request_id is distinct from old.request_id
    or new.author_id is distinct from old.author_id
    or new.quote_number is distinct from old.quote_number
    or new.currency is distinct from old.currency
    or new.subtotal_paise is distinct from old.subtotal_paise
    or new.tax_paise is distinct from old.tax_paise
    or new.scope is distinct from old.scope
    or new.terms is distinct from old.terms
    or new.expires_at is distinct from old.expires_at
  ) then
    raise exception 'A sent quote snapshot is immutable; issue a revised quote instead';
  end if;
  return new;
end;
$$;

create trigger publishing_quotes_immutable_snapshot
before update on public.publishing_quotes
for each row execute function public.prevent_sent_quote_snapshot_mutation();

-- Orders and issued invoice snapshots are immutable; only workflow/payment state may move.
create or replace function public.prevent_order_snapshot_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.quote_id is distinct from old.quote_id
    or new.author_id is distinct from old.author_id
    or new.order_number is distinct from old.order_number
    or new.currency is distinct from old.currency
    or new.subtotal_paise is distinct from old.subtotal_paise
    or new.tax_paise is distinct from old.tax_paise
    or new.accepted_quote_snapshot is distinct from old.accepted_quote_snapshot
  then
    raise exception 'An order snapshot is immutable';
  end if;
  return new;
end;
$$;

create trigger publishing_orders_immutable_snapshot
before update on public.publishing_orders
for each row execute function public.prevent_order_snapshot_mutation();

create or replace function public.prevent_issued_invoice_snapshot_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status <> 'draft' and (
    new.order_id is distinct from old.order_id
    or new.invoice_number is distinct from old.invoice_number
    or new.currency is distinct from old.currency
    or new.subtotal_paise is distinct from old.subtotal_paise
    or new.tax_paise is distinct from old.tax_paise
    or new.recipient_snapshot is distinct from old.recipient_snapshot
    or new.issued_at is distinct from old.issued_at
    or new.due_at is distinct from old.due_at
  ) then
    raise exception 'An issued invoice snapshot is immutable; issue a credit note or replacement instead';
  end if;
  return new;
end;
$$;

create trigger publishing_invoices_immutable_snapshot
before update on public.publishing_invoices
for each row execute function public.prevent_issued_invoice_snapshot_mutation();

-- Cross-row integrity and legal state transitions are enforced in the database,
-- even when trusted server code is changed or a webhook is retried.
create or replace function public.validate_order_from_accepted_quote()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  q public.publishing_quotes%rowtype;
begin
  select * into q
  from public.publishing_quotes
  where id = new.quote_id
  for update;

  if not found or q.status <> 'accepted' then
    raise exception 'An order can only be created from an accepted quote';
  end if;
  if new.author_id is distinct from q.author_id
    or new.currency is distinct from q.currency
    or new.subtotal_paise is distinct from q.subtotal_paise
    or new.tax_paise is distinct from q.tax_paise
    or (new.subtotal_paise + new.tax_paise) is distinct from q.total_paise
  then
    raise exception 'Order amount, currency and author must match the accepted quote';
  end if;
  if new.accepted_quote_snapshot->>'quote_id' is distinct from q.id::text
    or new.accepted_quote_snapshot->>'quote_number' is distinct from q.quote_number
    or new.accepted_quote_snapshot->>'currency' is distinct from q.currency
    or new.accepted_quote_snapshot->>'subtotal_paise' is distinct from q.subtotal_paise::text
    or new.accepted_quote_snapshot->>'tax_paise' is distinct from q.tax_paise::text
    or new.accepted_quote_snapshot->>'total_paise' is distinct from q.total_paise::text
    or new.accepted_quote_snapshot->'scope' is distinct from q.scope
    or new.accepted_quote_snapshot->>'terms' is distinct from q.terms
  then
    raise exception 'Order must preserve the complete accepted quote snapshot';
  end if;
  return new;
end;
$$;

create trigger publishing_orders_validate_accepted_quote
before insert on public.publishing_orders
for each row execute function public.validate_order_from_accepted_quote();

create or replace function public.validate_invoice_against_order()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  o public.publishing_orders%rowtype;
begin
  select * into o
  from public.publishing_orders
  where id = new.order_id
  for update;

  if not found or o.status <> 'awaiting_payment' then
    raise exception 'An invoice can only be created for an order awaiting payment';
  end if;
  if new.currency is distinct from o.currency
    or new.subtotal_paise is distinct from o.subtotal_paise
    or new.tax_paise is distinct from o.tax_paise
    or (new.subtotal_paise + new.tax_paise) is distinct from o.total_paise
  then
    raise exception 'Invoice amounts and currency must match the order';
  end if;
  return new;
end;
$$;

create trigger publishing_invoices_validate_order
before insert on public.publishing_invoices
for each row execute function public.validate_invoice_against_order();

create or replace function public.validate_payment_attempt_invoice()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  i public.publishing_invoices%rowtype;
begin
  select * into i
  from public.publishing_invoices
  where id = new.invoice_id and order_id = new.order_id
  for update;

  if not found then
    raise exception 'Payment attempt invoice must belong to the same order';
  end if;
  if new.currency is distinct from i.currency
    or new.amount_paise is distinct from i.total_paise
  then
    raise exception 'Payment amount and currency must match the issued invoice';
  end if;
  if tg_op = 'INSERT' and i.status <> 'issued' then
    raise exception 'A payment attempt requires an issued invoice';
  end if;
  if tg_op = 'UPDATE' and (
    new.order_id is distinct from old.order_id
    or new.invoice_id is distinct from old.invoice_id
    or new.provider is distinct from old.provider
    or new.provider_order_id is distinct from old.provider_order_id
    or new.currency is distinct from old.currency
    or new.amount_paise is distinct from old.amount_paise
  ) then
    raise exception 'Payment attempt amount and provider order snapshot are immutable';
  end if;
  return new;
end;
$$;

create trigger publishing_payment_attempts_validate_invoice
before insert or update on public.publishing_payment_attempts
for each row execute function public.validate_payment_attempt_invoice();

create or replace function public.enforce_commercial_status_transition()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  allowed boolean := false;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  if tg_table_name = 'publishing_quotes' then
    allowed :=
      (old.status = 'draft' and new.status in ('sent', 'withdrawn'))
      or (old.status = 'sent' and new.status in ('accepted', 'rejected', 'expired', 'withdrawn'));
  elsif tg_table_name = 'publishing_orders' then
    allowed :=
      (old.status = 'awaiting_payment' and new.status in ('paid', 'cancelled'))
      or (old.status = 'paid' and new.status in ('in_production', 'refunded'))
      or (old.status = 'in_production' and new.status = 'quality_review')
      or (old.status = 'quality_review' and new.status in ('in_production', 'delivered'));
  elsif tg_table_name = 'publishing_invoices' then
    allowed :=
      (old.status = 'draft' and new.status in ('issued', 'void'))
      or (old.status = 'issued' and new.status in ('paid', 'void'));
  elsif tg_table_name = 'publishing_payment_attempts' then
    allowed :=
      (old.status = 'created' and new.status in ('authorized', 'captured', 'failed'))
      or (old.status = 'authorized' and new.status in ('captured', 'failed'))
      or (old.status = 'captured' and new.status = 'refunded');
  end if;

  if not allowed then
    raise exception 'Invalid status transition on %: % -> %',
      tg_table_name, old.status, new.status;
  end if;
  return new;
end;
$$;

create trigger publishing_quotes_status_transition
before update of status on public.publishing_quotes
for each row execute function public.enforce_commercial_status_transition();
create trigger publishing_orders_status_transition
before update of status on public.publishing_orders
for each row execute function public.enforce_commercial_status_transition();
create trigger publishing_invoices_status_transition
before update of status on public.publishing_invoices
for each row execute function public.enforce_commercial_status_transition();
create trigger publishing_payment_attempts_status_transition
before update of status on public.publishing_payment_attempts
for each row execute function public.enforce_commercial_status_transition();

-- Every table is private. Browser clients get read-only access to the rows they own;
-- trusted server functions use service_role for all writes and webhook processing.
alter table public.publishing_quote_requests enable row level security;
alter table public.publishing_quotes enable row level security;
alter table public.publishing_orders enable row level security;
alter table public.publishing_invoices enable row level security;
alter table public.publishing_payment_attempts enable row level security;
alter table public.publishing_payment_webhook_events enable row level security;

create policy "Admins can read publishing quote requests"
on public.publishing_quote_requests for select to authenticated
using (public.is_orvania_admin());

create policy "Admins can read all publishing quotes"
on public.publishing_quotes for select to authenticated
using (public.is_orvania_admin());
create policy "Authors can read own publishing quotes"
on public.publishing_quotes for select to authenticated
using (exists (
  select 1 from public.author_accounts aa
  where aa.auth_user_id = (select auth.uid())
    and aa.author_id = publishing_quotes.author_id
    and aa.account_status = 'active'
));

create policy "Admins can read all publishing orders"
on public.publishing_orders for select to authenticated
using (public.is_orvania_admin());
create policy "Authors can read own publishing orders"
on public.publishing_orders for select to authenticated
using (exists (
  select 1 from public.author_accounts aa
  where aa.auth_user_id = (select auth.uid())
    and aa.author_id = publishing_orders.author_id
    and aa.account_status = 'active'
));

create policy "Admins can read all publishing invoices"
on public.publishing_invoices for select to authenticated
using (public.is_orvania_admin());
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

create policy "Admins can read all publishing payment attempts"
on public.publishing_payment_attempts for select to authenticated
using (public.is_orvania_admin());
create policy "Authors can read own publishing payment attempts"
on public.publishing_payment_attempts for select to authenticated
using (exists (
  select 1 from public.author_accounts aa
  where aa.auth_user_id = (select auth.uid())
    and aa.account_status = 'active'
    and aa.author_id = (
      select po.author_id from public.publishing_orders po
      where po.id = publishing_payment_attempts.order_id
    )
));

revoke all on table public.publishing_quote_requests,
  public.publishing_quotes,
  public.publishing_orders,
  public.publishing_invoices,
  public.publishing_payment_attempts,
  public.publishing_payment_webhook_events
from public, anon, authenticated;

grant select on table public.publishing_quote_requests,
  public.publishing_quotes,
  public.publishing_orders,
  public.publishing_invoices,
  public.publishing_payment_attempts
to authenticated;

grant all on table public.publishing_quote_requests,
  public.publishing_quotes,
  public.publishing_orders,
  public.publishing_invoices,
  public.publishing_payment_attempts,
  public.publishing_payment_webhook_events,
  public.author_accounts
to service_role;

comment on table public.author_accounts is
  'Private Auth-user to author-profile mapping. Authors can read only their own mapping; only trusted service role provisions or changes mappings.';
comment on table public.publishing_quote_requests is
  'Private Phase 1 eBook/audiobook quote enquiries. Insert and workflow access are server-side only.';
comment on table public.publishing_quotes is
  'Written INR quote snapshots. Authors and authorised staff can read; all mutations are server-side only.';
comment on table public.publishing_orders is
  'Accepted quote converted into an immutable commercial order snapshot. Writes are server-side only.';
comment on table public.publishing_invoices is
  'Invoice snapshots tied one-to-one to an order. Tax/legal invoice fields require India GST review before production.';
comment on table public.publishing_payment_attempts is
  'Razorpay INR payment attempts. Status must be advanced only after verified server-side provider responses/webhooks.';
comment on table public.publishing_payment_webhook_events is
  'Idempotency ledger for signature-verified webhook events; stores payload digest, not raw payload or secrets.';

commit;
 then
    raise exception 'invalid rate-limit key';
  end if;

  insert into public.publishing_quote_request_rate_limits as limits
    (key_hash, window_started_at, request_count)
  values
    (p_key_hash, now(), 1)
  on conflict (key_hash) do update
    set window_started_at = case
          when limits.window_started_at <= now() - interval '15 minutes' then now()
          else limits.window_started_at
        end,
        request_count = case
          when limits.window_started_at <= now() - interval '15 minutes' then 1
          else limits.request_count + 1
        end
  returning request_count into v_count;

  delete from public.publishing_quote_request_rate_limits
   where window_started_at < now() - interval '1 day';

  return v_count <= 5;
end;
$limit$;

revoke all on function public.consume_publishing_quote_request_rate_limit(text) from public, anon, authenticated;
grant execute on function public.consume_publishing_quote_request_rate_limit(text) to service_role;

create table if not exists public.publishing_quotes (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.publishing_quote_requests(id) on delete restrict,
  author_id uuid not null references public.authors(id) on delete restrict,
  quote_number text not null unique check (char_length(quote_number) between 4 and 40),
  currency text not null default 'INR' check (currency = 'INR'),
  subtotal_paise bigint not null check (subtotal_paise > 0),
  tax_paise bigint not null default 0 check (tax_paise >= 0),
  total_paise bigint generated always as (subtotal_paise + tax_paise) stored,
  scope jsonb not null check (jsonb_typeof(scope) = 'array' and jsonb_array_length(scope) > 0),
  terms text not null default '' check (char_length(terms) <= 5000),
  status text not null default 'draft'
    check (status in ('draft', 'sent', 'accepted', 'rejected', 'expired', 'withdrawn')),
  expires_at timestamptz,
  sent_at timestamptz,
  accepted_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, author_id),
  check (status <> 'sent' or sent_at is not null),
  check (status <> 'accepted' or (accepted_at is not null and sent_at is not null))
);

create index if not exists publishing_quotes_author_created_idx
  on public.publishing_quotes(author_id, created_at desc);
create index if not exists publishing_quotes_status_created_idx
  on public.publishing_quotes(status, created_at desc);

create table if not exists public.publishing_orders (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null unique references public.publishing_quotes(id) on delete restrict,
  author_id uuid not null references public.authors(id) on delete restrict,
  order_number text not null unique check (char_length(order_number) between 4 and 40),
  currency text not null default 'INR' check (currency = 'INR'),
  subtotal_paise bigint not null check (subtotal_paise > 0),
  tax_paise bigint not null default 0 check (tax_paise >= 0),
  total_paise bigint generated always as (subtotal_paise + tax_paise) stored,
  accepted_quote_snapshot jsonb not null
    check (jsonb_typeof(accepted_quote_snapshot) = 'object'),
  status text not null default 'awaiting_payment'
    check (status in ('awaiting_payment', 'paid', 'in_production', 'quality_review', 'delivered', 'cancelled', 'refunded')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists publishing_orders_author_created_idx
  on public.publishing_orders(author_id, created_at desc);
create index if not exists publishing_orders_status_created_idx
  on public.publishing_orders(status, created_at desc);

create table if not exists public.publishing_invoices (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null unique references public.publishing_orders(id) on delete restrict,
  invoice_number text not null unique check (char_length(invoice_number) between 4 and 40),
  currency text not null default 'INR' check (currency = 'INR'),
  subtotal_paise bigint not null check (subtotal_paise > 0),
  tax_paise bigint not null default 0 check (tax_paise >= 0),
  total_paise bigint generated always as (subtotal_paise + tax_paise) stored,
  recipient_snapshot jsonb not null check (jsonb_typeof(recipient_snapshot) = 'object'),
  status text not null default 'draft' check (status in ('draft', 'issued', 'paid', 'void')),
  issued_at timestamptz,
  due_at timestamptz,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, order_id),
  check (status not in ('issued', 'paid') or issued_at is not null),
  check (status <> 'paid' or paid_at is not null)
);

create table if not exists public.publishing_payment_attempts (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.publishing_orders(id) on delete restrict,
  invoice_id uuid not null,
  provider text not null default 'razorpay' check (provider = 'razorpay'),
  provider_order_id text not null unique check (char_length(provider_order_id) between 1 and 100),
  provider_payment_id text unique,
  currency text not null default 'INR' check (currency = 'INR'),
  amount_paise bigint not null check (amount_paise > 0),
  status text not null default 'created'
    check (status in ('created', 'authorized', 'captured', 'failed', 'refunded')),
  captured_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (status <> 'captured' or (provider_payment_id is not null and captured_at is not null)),
  constraint publishing_payment_attempts_invoice_order_fk
    foreign key (invoice_id, order_id)
    references public.publishing_invoices(id, order_id) on delete restrict
);

create index if not exists publishing_payment_attempts_order_created_idx
  on public.publishing_payment_attempts(order_id, created_at desc);

-- Store verified event metadata and a digest, never raw webhook bodies or secrets.
create table if not exists public.publishing_payment_webhook_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null default 'razorpay' check (provider = 'razorpay'),
  provider_event_id text not null check (char_length(provider_event_id) between 1 and 160),
  payload_sha256 text not null check (payload_sha256 ~ '^[a-f0-9]{64}$'),
  signature_verified_at timestamptz not null,
  processing_status text not null default 'received'
    check (processing_status in ('received', 'processing', 'processed', 'failed')),
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  last_error_code text check (last_error_code is null or char_length(last_error_code) <= 80),
  unique(provider, provider_event_id),
  check (processing_status <> 'processed' or processed_at is not null)
);

-- Once a quote is sent, its commercial snapshot cannot be silently edited.
create or replace function public.prevent_sent_quote_snapshot_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status <> 'draft' and (
    new.request_id is distinct from old.request_id
    or new.author_id is distinct from old.author_id
    or new.quote_number is distinct from old.quote_number
    or new.currency is distinct from old.currency
    or new.subtotal_paise is distinct from old.subtotal_paise
    or new.tax_paise is distinct from old.tax_paise
    or new.scope is distinct from old.scope
    or new.terms is distinct from old.terms
    or new.expires_at is distinct from old.expires_at
  ) then
    raise exception 'A sent quote snapshot is immutable; issue a revised quote instead';
  end if;
  return new;
end;
$$;

create trigger publishing_quotes_immutable_snapshot
before update on public.publishing_quotes
for each row execute function public.prevent_sent_quote_snapshot_mutation();

-- Orders and issued invoice snapshots are immutable; only workflow/payment state may move.
create or replace function public.prevent_order_snapshot_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.quote_id is distinct from old.quote_id
    or new.author_id is distinct from old.author_id
    or new.order_number is distinct from old.order_number
    or new.currency is distinct from old.currency
    or new.subtotal_paise is distinct from old.subtotal_paise
    or new.tax_paise is distinct from old.tax_paise
    or new.accepted_quote_snapshot is distinct from old.accepted_quote_snapshot
  then
    raise exception 'An order snapshot is immutable';
  end if;
  return new;
end;
$$;

create trigger publishing_orders_immutable_snapshot
before update on public.publishing_orders
for each row execute function public.prevent_order_snapshot_mutation();

create or replace function public.prevent_issued_invoice_snapshot_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.status <> 'draft' and (
    new.order_id is distinct from old.order_id
    or new.invoice_number is distinct from old.invoice_number
    or new.currency is distinct from old.currency
    or new.subtotal_paise is distinct from old.subtotal_paise
    or new.tax_paise is distinct from old.tax_paise
    or new.recipient_snapshot is distinct from old.recipient_snapshot
    or new.issued_at is distinct from old.issued_at
    or new.due_at is distinct from old.due_at
  ) then
    raise exception 'An issued invoice snapshot is immutable; issue a credit note or replacement instead';
  end if;
  return new;
end;
$$;

create trigger publishing_invoices_immutable_snapshot
before update on public.publishing_invoices
for each row execute function public.prevent_issued_invoice_snapshot_mutation();

-- Cross-row integrity and legal state transitions are enforced in the database,
-- even when trusted server code is changed or a webhook is retried.
create or replace function public.validate_order_from_accepted_quote()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  q public.publishing_quotes%rowtype;
begin
  select * into q
  from public.publishing_quotes
  where id = new.quote_id
  for update;

  if not found or q.status <> 'accepted' then
    raise exception 'An order can only be created from an accepted quote';
  end if;
  if new.author_id is distinct from q.author_id
    or new.currency is distinct from q.currency
    or new.subtotal_paise is distinct from q.subtotal_paise
    or new.tax_paise is distinct from q.tax_paise
    or (new.subtotal_paise + new.tax_paise) is distinct from q.total_paise
  then
    raise exception 'Order amount, currency and author must match the accepted quote';
  end if;
  if new.accepted_quote_snapshot->>'quote_id' is distinct from q.id::text
    or new.accepted_quote_snapshot->>'quote_number' is distinct from q.quote_number
    or new.accepted_quote_snapshot->>'currency' is distinct from q.currency
    or new.accepted_quote_snapshot->>'subtotal_paise' is distinct from q.subtotal_paise::text
    or new.accepted_quote_snapshot->>'tax_paise' is distinct from q.tax_paise::text
    or new.accepted_quote_snapshot->>'total_paise' is distinct from q.total_paise::text
    or new.accepted_quote_snapshot->'scope' is distinct from q.scope
    or new.accepted_quote_snapshot->>'terms' is distinct from q.terms
  then
    raise exception 'Order must preserve the complete accepted quote snapshot';
  end if;
  return new;
end;
$$;

create trigger publishing_orders_validate_accepted_quote
before insert on public.publishing_orders
for each row execute function public.validate_order_from_accepted_quote();

create or replace function public.validate_invoice_against_order()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  o public.publishing_orders%rowtype;
begin
  select * into o
  from public.publishing_orders
  where id = new.order_id
  for update;

  if not found or o.status <> 'awaiting_payment' then
    raise exception 'An invoice can only be created for an order awaiting payment';
  end if;
  if new.currency is distinct from o.currency
    or new.subtotal_paise is distinct from o.subtotal_paise
    or new.tax_paise is distinct from o.tax_paise
    or (new.subtotal_paise + new.tax_paise) is distinct from o.total_paise
  then
    raise exception 'Invoice amounts and currency must match the order';
  end if;
  return new;
end;
$$;

create trigger publishing_invoices_validate_order
before insert on public.publishing_invoices
for each row execute function public.validate_invoice_against_order();

create or replace function public.validate_payment_attempt_invoice()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  i public.publishing_invoices%rowtype;
begin
  select * into i
  from public.publishing_invoices
  where id = new.invoice_id and order_id = new.order_id
  for update;

  if not found then
    raise exception 'Payment attempt invoice must belong to the same order';
  end if;
  if new.currency is distinct from i.currency
    or new.amount_paise is distinct from i.total_paise
  then
    raise exception 'Payment amount and currency must match the issued invoice';
  end if;
  if tg_op = 'INSERT' and i.status <> 'issued' then
    raise exception 'A payment attempt requires an issued invoice';
  end if;
  if tg_op = 'UPDATE' and (
    new.order_id is distinct from old.order_id
    or new.invoice_id is distinct from old.invoice_id
    or new.provider is distinct from old.provider
    or new.provider_order_id is distinct from old.provider_order_id
    or new.currency is distinct from old.currency
    or new.amount_paise is distinct from old.amount_paise
  ) then
    raise exception 'Payment attempt amount and provider order snapshot are immutable';
  end if;
  return new;
end;
$$;

create trigger publishing_payment_attempts_validate_invoice
before insert or update on public.publishing_payment_attempts
for each row execute function public.validate_payment_attempt_invoice();

create or replace function public.enforce_commercial_status_transition()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  allowed boolean := false;
begin
  if new.status is not distinct from old.status then
    return new;
  end if;

  if tg_table_name = 'publishing_quotes' then
    allowed :=
      (old.status = 'draft' and new.status in ('sent', 'withdrawn'))
      or (old.status = 'sent' and new.status in ('accepted', 'rejected', 'expired', 'withdrawn'));
  elsif tg_table_name = 'publishing_orders' then
    allowed :=
      (old.status = 'awaiting_payment' and new.status in ('paid', 'cancelled'))
      or (old.status = 'paid' and new.status in ('in_production', 'refunded'))
      or (old.status = 'in_production' and new.status = 'quality_review')
      or (old.status = 'quality_review' and new.status in ('in_production', 'delivered'));
  elsif tg_table_name = 'publishing_invoices' then
    allowed :=
      (old.status = 'draft' and new.status in ('issued', 'void'))
      or (old.status = 'issued' and new.status in ('paid', 'void'));
  elsif tg_table_name = 'publishing_payment_attempts' then
    allowed :=
      (old.status = 'created' and new.status in ('authorized', 'captured', 'failed'))
      or (old.status = 'authorized' and new.status in ('captured', 'failed'))
      or (old.status = 'captured' and new.status = 'refunded');
  end if;

  if not allowed then
    raise exception 'Invalid status transition on %: % -> %',
      tg_table_name, old.status, new.status;
  end if;
  return new;
end;
$$;

create trigger publishing_quotes_status_transition
before update of status on public.publishing_quotes
for each row execute function public.enforce_commercial_status_transition();
create trigger publishing_orders_status_transition
before update of status on public.publishing_orders
for each row execute function public.enforce_commercial_status_transition();
create trigger publishing_invoices_status_transition
before update of status on public.publishing_invoices
for each row execute function public.enforce_commercial_status_transition();
create trigger publishing_payment_attempts_status_transition
before update of status on public.publishing_payment_attempts
for each row execute function public.enforce_commercial_status_transition();

-- Every table is private. Browser clients get read-only access to the rows they own;
-- trusted server functions use service_role for all writes and webhook processing.
alter table public.publishing_quote_requests enable row level security;
alter table public.publishing_quotes enable row level security;
alter table public.publishing_orders enable row level security;
alter table public.publishing_invoices enable row level security;
alter table public.publishing_payment_attempts enable row level security;
alter table public.publishing_payment_webhook_events enable row level security;

create policy "Admins can read publishing quote requests"
on public.publishing_quote_requests for select to authenticated
using (public.is_orvania_admin());

create policy "Admins can read all publishing quotes"
on public.publishing_quotes for select to authenticated
using (public.is_orvania_admin());
create policy "Authors can read own publishing quotes"
on public.publishing_quotes for select to authenticated
using (exists (
  select 1 from public.author_accounts aa
  where aa.auth_user_id = (select auth.uid())
    and aa.author_id = publishing_quotes.author_id
    and aa.account_status = 'active'
));

create policy "Admins can read all publishing orders"
on public.publishing_orders for select to authenticated
using (public.is_orvania_admin());
create policy "Authors can read own publishing orders"
on public.publishing_orders for select to authenticated
using (exists (
  select 1 from public.author_accounts aa
  where aa.auth_user_id = (select auth.uid())
    and aa.author_id = publishing_orders.author_id
    and aa.account_status = 'active'
));

create policy "Admins can read all publishing invoices"
on public.publishing_invoices for select to authenticated
using (public.is_orvania_admin());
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

create policy "Admins can read all publishing payment attempts"
on public.publishing_payment_attempts for select to authenticated
using (public.is_orvania_admin());
create policy "Authors can read own publishing payment attempts"
on public.publishing_payment_attempts for select to authenticated
using (exists (
  select 1 from public.author_accounts aa
  where aa.auth_user_id = (select auth.uid())
    and aa.account_status = 'active'
    and aa.author_id = (
      select po.author_id from public.publishing_orders po
      where po.id = publishing_payment_attempts.order_id
    )
));

revoke all on table public.publishing_quote_requests,
  public.publishing_quotes,
  public.publishing_orders,
  public.publishing_invoices,
  public.publishing_payment_attempts,
  public.publishing_payment_webhook_events
from public, anon, authenticated;

grant select on table public.publishing_quote_requests,
  public.publishing_quotes,
  public.publishing_orders,
  public.publishing_invoices,
  public.publishing_payment_attempts
to authenticated;

grant all on table public.publishing_quote_requests,
  public.publishing_quotes,
  public.publishing_orders,
  public.publishing_invoices,
  public.publishing_payment_attempts,
  public.publishing_payment_webhook_events,
  public.author_accounts
to service_role;

comment on table public.author_accounts is
  'Private Auth-user to author-profile mapping. Authors can read only their own mapping; only trusted service role provisions or changes mappings.';
comment on table public.publishing_quote_requests is
  'Private Phase 1 eBook/audiobook quote enquiries. Insert and workflow access are server-side only.';
comment on table public.publishing_quotes is
  'Written INR quote snapshots. Authors and authorised staff can read; all mutations are server-side only.';
comment on table public.publishing_orders is
  'Accepted quote converted into an immutable commercial order snapshot. Writes are server-side only.';
comment on table public.publishing_invoices is
  'Invoice snapshots tied one-to-one to an order. Tax/legal invoice fields require India GST review before production.';
comment on table public.publishing_payment_attempts is
  'Razorpay INR payment attempts. Status must be advanced only after verified server-side provider responses/webhooks.';
comment on table public.publishing_payment_webhook_events is
  'Idempotency ledger for signature-verified webhook events; stores payload digest, not raw payload or secrets.';

commit;

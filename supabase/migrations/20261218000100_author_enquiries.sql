-- ORVANIA PUBLISHING: secure author enquiry intake
-- Apply first to the approved disposable test project. Do not run against production without owner review.

create table if not exists public.author_enquiries (
  id uuid primary key default gen_random_uuid(),
  author_name text not null check (char_length(btrim(author_name)) between 1 and 100),
  author_email text not null check (
    char_length(author_email) between 3 and 254
    and author_email = lower(author_email)
    and author_email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]{2,}$'
  ),
  book_title text not null check (char_length(btrim(book_title)) between 1 and 160),
  enquiry_type text not null check (enquiry_type in (
    'traditional_publishing',
    'self_publishing',
    'editing_design',
    'ebook_audiobook_video',
    'not_sure'
  )),
  summary text check (summary is null or char_length(summary) <= 3000),
  privacy_consent boolean not null check (privacy_consent = true),
  privacy_notice_version text not null check (privacy_notice_version = '2026-12-18-v1'),
  source text not null default 'website' check (source = 'website'),
  status text not null default 'new' check (status in ('new','in_review','responded','closed','spam')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists author_enquiries_created_at_idx
  on public.author_enquiries (created_at desc);
create index if not exists author_enquiries_status_created_at_idx
  on public.author_enquiries (status, created_at desc);

alter table public.author_enquiries enable row level security;

-- Never allow anonymous users to read or write enquiries directly.
-- The public form can submit only through the server-side Edge Function.
revoke all on table public.author_enquiries from public, anon, authenticated;
grant all on table public.author_enquiries to service_role;
grant select on table public.author_enquiries to authenticated;
grant update (status) on table public.author_enquiries to authenticated;

drop policy if exists "ORVANIA staff can read author enquiries" on public.author_enquiries;
create policy "ORVANIA staff can read author enquiries"
on public.author_enquiries
for select to authenticated
using (public.is_orvania_admin());

drop policy if exists "ORVANIA staff can update enquiry status" on public.author_enquiries;
create policy "ORVANIA staff can update enquiry status"
on public.author_enquiries
for update to authenticated
using (public.is_orvania_admin())
with check (public.is_orvania_admin());

-- Rate-limit keys are salted hashes. Raw IP addresses and raw email addresses
-- are never stored in this table.
create table if not exists public.author_enquiry_rate_limits (
  key_hash text primary key check (key_hash ~ '^[0-9a-f]{64}$'),
  window_started_at timestamptz not null,
  request_count integer not null check (request_count > 0),
  updated_at timestamptz not null default now()
);

create index if not exists author_enquiry_rate_limits_updated_at_idx
  on public.author_enquiry_rate_limits (updated_at);

alter table public.author_enquiry_rate_limits enable row level security;
revoke all on table public.author_enquiry_rate_limits from public, anon, authenticated, service_role;

create or replace function public.consume_author_enquiry_rate_limit(
  p_key_hash text,
  p_limit integer,
  p_window_seconds integer
)
returns table (allowed boolean, retry_after_seconds integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_now timestamptz := clock_timestamp();
  v_window_started_at timestamptz;
  v_request_count integer;
begin
  if p_key_hash is null or p_key_hash !~ '^[0-9a-f]{64}$'
     or p_limit < 1 or p_limit > 100
     or p_window_seconds < 60 or p_window_seconds > 86400 then
    raise exception 'Invalid rate limit parameters';
  end if;

  insert into public.author_enquiry_rate_limits as rate_limit
    (key_hash, window_started_at, request_count, updated_at)
  values
    (p_key_hash, v_now, 1, v_now)
  on conflict (key_hash) do update
    set window_started_at = case
          when rate_limit.window_started_at + pg_catalog.make_interval(secs => p_window_seconds) <= v_now
          then v_now else rate_limit.window_started_at end,
        request_count = case
          when rate_limit.window_started_at + pg_catalog.make_interval(secs => p_window_seconds) <= v_now
          then 1 else least(rate_limit.request_count + 1, p_limit + 1) end,
        updated_at = v_now
  returning rate_limit.window_started_at, rate_limit.request_count
  into v_window_started_at, v_request_count;

  -- Bound the lifetime of old hashed identifiers without persisting raw identifiers.
  delete from public.author_enquiry_rate_limits
  where updated_at < v_now - interval '7 days';

  if v_request_count <= p_limit then
    return query select true, 0;
  else
    return query
      select false,
        greatest(
          1,
          pg_catalog.ceil(extract(epoch from (
            v_window_started_at + pg_catalog.make_interval(secs => p_window_seconds) - v_now
          )))::integer
        );
  end if;
end;
$$;

revoke all on function public.consume_author_enquiry_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.consume_author_enquiry_rate_limit(text, integer, integer)
  to service_role;

comment on table public.author_enquiries is
  'Private author publishing enquiries. Inserts are server-side only; staff can view and change status.';
comment on table public.author_enquiry_rate_limits is
  'Salted one-way hashes used for public author enquiry rate limiting. No raw IP or email values.';

 
create or replace function public.set_author_enquiry_updated_at()
returns trigger
language plpgsql
security definer
set search_path = ''
as $
begin
  new.updated_at = pg_catalog.clock_timestamp();
  return new;
end;
$$;

revoke all on function public.set_author_enquiry_updated_at() from public, anon, authenticated, service_role;
grant execute on function public.set_author_enquiry_updated_at() to authenticated, service_role;

drop trigger if exists author_enquiries_set_updated_at on public.author_enquiries;
create trigger author_enquiries_set_updated_at
before update on public.author_enquiries
for each row execute function public.set_author_enquiry_updated_at();

     or p_limit < 1 or p_limit > 100
     or p_window_seconds < 60 or p_window_seconds > 86400 then
    raise exception 'Invalid rate limit parameters';
  end if;

  insert into public.author_enquiry_rate_limits as rate_limit
    (key_hash, window_started_at, request_count, updated_at)
  values
    (p_key_hash, v_now, 1, v_now)
  on conflict (key_hash) do update
    set window_started_at = case
          when rate_limit.window_started_at + pg_catalog.make_interval(secs => p_window_seconds) <= v_now
          then v_now else rate_limit.window_started_at end,
        request_count = case
          when rate_limit.window_started_at + pg_catalog.make_interval(secs => p_window_seconds) <= v_now
          then 1 else least(rate_limit.request_count + 1, p_limit + 1) end,
        updated_at = v_now
  returning rate_limit.window_started_at, rate_limit.request_count
  into v_window_started_at, v_request_count;

  -- Bound the lifetime of old hashed identifiers without persisting raw identifiers.
  delete from public.author_enquiry_rate_limits
  where updated_at < v_now - interval '7 days';

  if v_request_count <= p_limit then
    return query select true, 0;
  else
    return query
      select false,
        greatest(
          1,
          pg_catalog.ceil(extract(epoch from (
            v_window_started_at + pg_catalog.make_interval(secs => p_window_seconds) - v_now
          )))::integer
        );
  end if;
end;
$$;

revoke all on function public.consume_author_enquiry_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.consume_author_enquiry_rate_limit(text, integer, integer)
  to service_role;

comment on table public.author_enquiries is
  'Private author publishing enquiries. Inserts are server-side only; staff can view and change status.';
comment on table public.author_enquiry_rate_limits is
  'Salted one-way hashes used for public author enquiry rate limiting. No raw IP or email values.';

 
create or replace function public.set_author_enquiry_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = clock_timestamp();
  return new;
end;
$$;

revoke all on function public.set_author_enquiry_updated_at() from public, anon, authenticated, service_role;

drop trigger if exists author_enquiries_set_updated_at on public.author_enquiries;
create trigger author_enquiries_set_updated_at
before update on public.author_enquiries
for each row execute function public.set_author_enquiry_updated_at();

     or p_limit < 1 or p_limit > 100
     or p_window_seconds < 60 or p_window_seconds > 86400 then
    raise exception 'Invalid rate limit parameters';
  end if;

  insert into public.author_enquiry_rate_limits as rate_limit
    (key_hash, window_started_at, request_count, updated_at)
  values
    (p_key_hash, v_now, 1, v_now)
  on conflict (key_hash) do update
    set window_started_at = case
          when rate_limit.window_started_at + pg_catalog.make_interval(secs => p_window_seconds) <= v_now
          then v_now else rate_limit.window_started_at end,
        request_count = case
          when rate_limit.window_started_at + pg_catalog.make_interval(secs => p_window_seconds) <= v_now
          then 1 else least(rate_limit.request_count + 1, p_limit + 1) end,
        updated_at = v_now
  returning rate_limit.window_started_at, rate_limit.request_count
  into v_window_started_at, v_request_count;

  -- Bound the lifetime of old hashed identifiers without persisting raw identifiers.
  delete from public.author_enquiry_rate_limits
  where updated_at < v_now - interval '7 days';

  if v_request_count <= p_limit then
    return query select true, 0;
  else
    return query
      select false,
        greatest(
          1,
          pg_catalog.ceil(extract(epoch from (
            v_window_started_at + pg_catalog.make_interval(secs => p_window_seconds) - v_now
          )))::integer
        );
  end if;
end;
$$;

revoke all on function public.consume_author_enquiry_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.consume_author_enquiry_rate_limit(text, integer, integer)
  to service_role;

comment on table public.author_enquiries is
  'Private author publishing enquiries. Inserts are server-side only; staff can view and change status.';
comment on table public.author_enquiry_rate_limits is
  'Salted one-way hashes used for public author enquiry rate limiting. No raw IP or email values.';

 
create or replace function public.set_author_enquiry_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.clock_timestamp();
  return new;
end;
$$;

revoke all on function public.set_author_enquiry_updated_at() from public, anon, authenticated, service_role;
grant execute on function public.set_author_enquiry_updated_at() to authenticated, service_role;

drop trigger if exists author_enquiries_set_updated_at on public.author_enquiries;
create trigger author_enquiries_set_updated_at
before update on public.author_enquiries
for each row execute function public.set_author_enquiry_updated_at();

     or p_limit < 1 or p_limit > 100
     or p_window_seconds < 60 or p_window_seconds > 86400 then
    raise exception 'Invalid rate limit parameters';
  end if;

  insert into public.author_enquiry_rate_limits as rate_limit
    (key_hash, window_started_at, request_count, updated_at)
  values
    (p_key_hash, v_now, 1, v_now)
  on conflict (key_hash) do update
    set window_started_at = case
          when rate_limit.window_started_at + pg_catalog.make_interval(secs => p_window_seconds) <= v_now
          then v_now else rate_limit.window_started_at end,
        request_count = case
          when rate_limit.window_started_at + pg_catalog.make_interval(secs => p_window_seconds) <= v_now
          then 1 else least(rate_limit.request_count + 1, p_limit + 1) end,
        updated_at = v_now
  returning rate_limit.window_started_at, rate_limit.request_count
  into v_window_started_at, v_request_count;

  -- Bound the lifetime of old hashed identifiers without persisting raw identifiers.
  delete from public.author_enquiry_rate_limits
  where updated_at < v_now - interval '7 days';

  if v_request_count <= p_limit then
    return query select true, 0;
  else
    return query
      select false,
        greatest(
          1,
          pg_catalog.ceil(extract(epoch from (
            v_window_started_at + pg_catalog.make_interval(secs => p_window_seconds) - v_now
          )))::integer
        );
  end if;
end;
$$;

revoke all on function public.consume_author_enquiry_rate_limit(text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.consume_author_enquiry_rate_limit(text, integer, integer)
  to service_role;

comment on table public.author_enquiries is
  'Private author publishing enquiries. Inserts are server-side only; staff can view and change status.';
comment on table public.author_enquiry_rate_limits is
  'Salted one-way hashes used for public author enquiry rate limiting. No raw IP or email values.';

 
create or replace function public.set_author_enquiry_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = clock_timestamp();
  return new;
end;
$$;

revoke all on function public.set_author_enquiry_updated_at() from public, anon, authenticated, service_role;

drop trigger if exists author_enquiries_set_updated_at on public.author_enquiries;
create trigger author_enquiries_set_updated_at
before update on public.author_enquiries
for each row execute function public.set_author_enquiry_updated_at();

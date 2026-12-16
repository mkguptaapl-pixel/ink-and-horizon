-- Secure public enquiry intake. Apply only after reviewing on a disposable Supabase project.
-- Public visitors must submit through the Edge Function; direct table access is denied.

create table if not exists public.public_enquiries (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  author_name text not null check (char_length(author_name) between 2 and 100),
  author_email text not null check (char_length(author_email) between 5 and 254),
  book_title text not null check (char_length(book_title) between 1 and 160),
  publishing_type text not null check (publishing_type in ('Print book', 'Ebook', 'Audiobook', 'Video book', 'Not sure yet')),
  message text not null default '' check (char_length(message) <= 1200),
  privacy_consented_at timestamptz not null,
  status text not null default 'new' check (status in ('new', 'in_review', 'responded', 'closed'))
);

alter table public.public_enquiries enable row level security;
revoke all on table public.public_enquiries from public, anon, authenticated;
grant select, insert, update on table public.public_enquiries to service_role;

create table if not exists public.public_enquiry_rate_limits (
  key_hash text primary key check (key_hash ~ '^[a-f0-9]{64}$'),
  window_started_at timestamptz not null,
  request_count integer not null check (request_count >= 0)
);

alter table public.public_enquiry_rate_limits enable row level security;
revoke all on table public.public_enquiry_rate_limits from public, anon, authenticated;
grant select, insert, update, delete on table public.public_enquiry_rate_limits to service_role;

create or replace function public.consume_public_enquiry_rate_limit(p_key_hash text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if p_key_hash is null or p_key_hash !~ '^[a-f0-9]{64}$' then
    raise exception 'invalid rate-limit key';
  end if;

  insert into public.public_enquiry_rate_limits as limits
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

  -- Opportunistic cleanup keeps the rate-limit table bounded.
  delete from public.public_enquiry_rate_limits
   where window_started_at < now() - interval '1 day';

  return v_count <= 5;
end;
$$;

revoke all on function public.consume_public_enquiry_rate_limit(text) from public, anon, authenticated;
grant execute on function public.consume_public_enquiry_rate_limit(text) to service_role;

comment on table public.public_enquiries is
  'Public author enquiries accepted only by the server-side Edge Function; contains personal contact data.';
comment on table public.public_enquiry_rate_limits is
  'Stores keyed digests only; raw client IP addresses are not persisted.';

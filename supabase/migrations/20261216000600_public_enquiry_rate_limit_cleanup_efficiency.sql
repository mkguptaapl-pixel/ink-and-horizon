-- Bound opportunistic cleanup work for public enquiry rate-limit records.
-- This migration preserves the existing atomic 5-attempt / 15-minute decision.
-- Cleanup is indexed and capped at 100 stale keys per invocation.

create index if not exists public_enquiry_rate_limits_window_started_at_idx
  on public.public_enquiry_rate_limits (window_started_at);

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

  -- Use the timestamp index and delete no more than 100 expired keys per call.
  -- The current request's key has just been refreshed, so it cannot be removed
  -- as stale by this cleanup statement.
  with stale_keys as (
    select key_hash
      from public.public_enquiry_rate_limits
     where window_started_at < now() - interval '1 day'
     order by window_started_at asc
     limit 100
  )
  delete from public.public_enquiry_rate_limits as limits
   using stale_keys
   where limits.key_hash = stale_keys.key_hash;

  return v_count <= 5;
end;
$$;

revoke all on function public.consume_public_enquiry_rate_limit(text) from public, anon, authenticated;
grant execute on function public.consume_public_enquiry_rate_limit(text) to service_role;

comment on index public.public_enquiry_rate_limits_window_started_at_idx is
  'Supports bounded cleanup of stale public enquiry rate-limit keys.';

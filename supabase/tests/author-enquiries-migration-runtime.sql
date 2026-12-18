-- Execute after the author-enquiry migration and grant-check script in disposable local CI.
-- Exercises the privileged rate-limit RPC under the service_role identity.

set role service_role;

do $$
declare
  v_allowed boolean;
  v_retry integer;
begin
  select allowed, retry_after_seconds
    into v_allowed, v_retry
  from public.consume_author_enquiry_rate_limit(repeat('a', 64), 1, 60);

  if v_allowed is not true or v_retry <> 0 then
    raise exception 'FAIL: first request should be allowed';
  end if;

  select allowed, retry_after_seconds
    into v_allowed, v_retry
  from public.consume_author_enquiry_rate_limit(repeat('a', 64), 1, 60);

  if v_allowed is not false or v_retry < 1 then
    raise exception 'FAIL: second request should be rate limited with a positive retry period';
  end if;
end;
$$;

reset role;

select 'PASS' as result, 'rate-limit RPC allows request one and blocks request two at the configured limit.' as verification;

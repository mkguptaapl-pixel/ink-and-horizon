\ir ../../supabase/migrations/20261216000500_admin_public_enquiry_inbox.sql

\ir ../../supabase/migrations/20261216000600_public_enquiry_rate_limit_cleanup_efficiency.sql

-- Behavioural regression: a single rate-limit call removes at most 100 stale keys.
insert into public.public_enquiry_rate_limits(key_hash, window_started_at, request_count)
select repeat(md5('expired-rate-key-' || n::text), 2),
       now() - interval '2 days',
       5
  from generate_series(1, 105) as n;

do $orvania_rate_limit_cleanup_test$
declare
  v_stale_remaining integer;
  v_current_count integer;
begin
  if not public.consume_public_enquiry_rate_limit(repeat(md5('active-rate-key'), 2)) then
    raise exception 'A new rate-limit key must be allowed';
  end if;

  select count(*) into v_stale_remaining
    from public.public_enquiry_rate_limits
   where window_started_at < now() - interval '1 day';

  if v_stale_remaining <> 5 then
    raise exception 'Bounded cleanup must delete exactly 100 of 105 stale keys; % remain', v_stale_remaining;
  end if;

  select request_count into v_current_count
    from public.public_enquiry_rate_limits
   where key_hash = repeat(md5('active-rate-key'), 2);

  if v_current_count <> 1 then
    raise exception 'The active request must remain recorded exactly once';
  end if;
end;
$orvania_rate_limit_cleanup_test$;

-- Simulate unexpected broad permissive policies after the security migration.
create policy "Fixture broad author delete"
on public.authors for delete to authenticated using (true);
create policy "Fixture broad book delete"
on public.books for delete to authenticated using (true);

-- Simulate broad policies added by a future change. Restrictive enquiry policies
-- must still prevent Editors from reading or changing author contact data.
create policy "Fixture broad enquiry read"
on public.public_enquiries for select to authenticated using (true);
create policy "Fixture broad enquiry update"
on public.public_enquiries for update to authenticated using (true) with check (true);

insert into public.manuscript_projects(id,author_id,title) values
('30000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','A existing project'),
('30000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000002','B existing project');

-- Existing legacy object is retained but must no longer be public or client-visible.
insert into storage.objects(bucket_id,name) values
('orvania-manuscripts','00000000-0000-4000-8000-000000000001/30000000-0000-4000-8000-000000000001/49999999-0000-4000-8000-000000000001/original.txt');

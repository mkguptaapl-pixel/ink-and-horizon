-- Supabase-compatible disposable PostgreSQL fixture for migration-chain/RLS tests.
-- Synthetic schema only. This is not a production database snapshot.
-- Keep psql include directives to exactly one leading backslash so migration-order checks and psql execute the same fixture.

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin bypassrls; end if;
end $$;

create schema auth;
create table auth.users (
  id uuid primary key,
  email text unique
);
create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;
grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;

create schema storage;
create table storage.buckets (
  id text primary key,
  name text not null,
  public boolean not null default false,
  file_size_limit bigint,
  allowed_mime_types text[]
);
create table storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text not null,
  name text not null,
  created_at timestamptz not null default now(),
  unique(bucket_id, name)
);
create or replace function storage.foldername(object_name text)
returns text[]
language sql
immutable
as $$
  select case
    when array_length(string_to_array(object_name, '/'), 1) > 1
    then (string_to_array(object_name, '/'))[1:array_length(string_to_array(object_name, '/'), 1)-1]
    else null
  end;
$$;
create or replace function storage.filename(object_name text)
returns text
language sql
immutable
as $$
  select (string_to_array(object_name, '/'))[array_length(string_to_array(object_name, '/'), 1)];
$$;
alter table storage.objects enable row level security;
-- Simulate a pre-existing broad permissive policy. PostgreSQL permissive policies
-- combine with OR, so the new restrictive migration must still deny this bucket.
create policy "Fixture broad storage access"
on storage.objects for all to authenticated
using (true) with check (true);
-- Simulate a pre-existing bucket whose public flag was not corrected by ON CONFLICT DO NOTHING.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('orvania-manuscripts','orvania-manuscripts',true,52428800,array['text/plain']);
grant usage on schema storage to anon, authenticated;
grant select, insert on storage.objects to anon, authenticated;
grant select on storage.buckets to anon, authenticated;
grant usage on schema public to anon, authenticated, service_role;

\ir ../../supabase-schema.sql

-- Recreate the vulnerable pre-migration Editor-inclusive DELETE policies.
-- The next migration must close this path, including against later broad policies.
drop policy if exists "Only Admin may delete authors" on public.authors;
drop policy if exists "Only Admin may delete books" on public.books;
drop policy if exists "Admins can delete authors" on public.authors;
create policy "Admins can delete authors"
on public.authors for delete to authenticated
using (public.is_orvania_admin());
drop policy if exists "Admins can delete books" on public.books;
create policy "Admins can delete books"
on public.books for delete to authenticated
using (public.is_orvania_admin());


insert into auth.users(id,email) values
('00000000-0000-4000-8000-000000000001','author-a@example.test'),
('00000000-0000-4000-8000-000000000002','author-b@example.test'),
('00000000-0000-4000-8000-000000000003','suspended@example.test'),
('00000000-0000-4000-8000-000000000004','editor@example.test'),
('00000000-0000-4000-8000-000000000005','admin@example.test');

insert into public.admin_users(user_id,role) values
('00000000-0000-4000-8000-000000000004','editor'),
('00000000-0000-4000-8000-000000000005','admin');

insert into public.authors(id,name,is_public) values
('20000000-0000-4000-8000-000000000001','Author A',false),
('20000000-0000-4000-8000-000000000002','Author B',false),
('20000000-0000-4000-8000-000000000003','Author C',false);

insert into public.books(id,title,author_id,status) values
('21000000-0000-4000-8000-000000000001','Author A private title','20000000-0000-4000-8000-000000000001','draft'),
('21000000-0000-4000-8000-000000000002','Author B private title','20000000-0000-4000-8000-000000000002','draft'),
('21000000-0000-4000-8000-000000000003','Delete guard test book','20000000-0000-4000-8000-000000000003','draft');

\ir ../../supabase/migrations/20261215000000_author_accounts_foundation.sql

insert into public.author_accounts(id,auth_user_id,author_id,account_status) values
('10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','active'),
('10000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000002','active'),
('10000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000003','suspended');

\ir ../../supabase/migrations/20261215000100_manuscript_storage_foundation.sql

-- The foundation migration must already close legacy browser access atomically.
do $orvania_lock_check$
begin
  if (select public from storage.buckets where id = 'orvania-manuscripts') then
    raise exception 'Legacy manuscript bucket must be private immediately after foundation migration';
  end if;
  if not exists (
    select 1 from pg_policies
    where schemaname = 'storage'
      and tablename = 'objects'
      and policyname = 'ORVANIA block legacy manuscript client access'
      and permissive = 'RESTRICTIVE'
      and roles @> array['anon','authenticated']::name[]
  ) then
    raise exception 'Restrictive legacy manuscript Storage lockdown must exist immediately after foundation migration';
  end if;
end;
$orvania_lock_check$;
\ir ../../supabase/migrations/20261216000000_disable_legacy_manuscript_client_storage.sql
\ir ../../supabase/migrations/20261216000100_quarantine_first_metadata_draft.sql
\ir ../../supabase/migrations/20261216000200_manuscript_cross_row_integrity_draft.sql

\ir ../../supabase/migrations/20261216000300_admin_only_catalogue_deletes.sql
\ir ../../supabase/migrations/20261216000400_public_enquiry_intake.sql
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

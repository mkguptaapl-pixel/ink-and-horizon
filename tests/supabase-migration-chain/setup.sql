-- Supabase-compatible disposable PostgreSQL fixture for migration-chain/RLS tests.
-- Synthetic schema only. This is not a production database snapshot.

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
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
-- Simulate pre-existing broad permissive policies for BOTH browser roles.
-- PostgreSQL permissive policies combine with OR, so the new restrictive migration
-- must still deny this bucket even if another migration grants broad access.
create policy "Fixture broad authenticated storage access"
on storage.objects for all to authenticated
using (true) with check (true);
create policy "Fixture broad anonymous storage access"
on storage.objects for all to anon
using (true) with check (true);
-- Simulate a pre-existing bucket whose public flag was not corrected by ON CONFLICT DO NOTHING.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('orvania-manuscripts','orvania-manuscripts',true,52428800,array['text/plain']);
grant usage on schema storage to anon, authenticated;
grant select, insert on storage.objects to anon, authenticated;
grant select on storage.buckets to anon, authenticated;
grant usage on schema public to anon, authenticated;

\ir ../../supabase-schema.sql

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
('21000000-0000-4000-8000-000000000002','Author B private title','20000000-0000-4000-8000-000000000002','draft');

\ir ../../supabase/migrations/20261215_author_accounts_foundation.sql

insert into public.author_accounts(id,auth_user_id,author_id,account_status) values
('10000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','active'),
('10000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000002','active'),
('10000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000003','20000000-0000-4000-8000-000000000003','suspended');

\ir ../../supabase/migrations/20261215_manuscript_storage_foundation.sql
\ir ../../supabase/migrations/20261216_quarantine_first_metadata_draft.sql
\ir ../../supabase/migrations/20261216_manuscript_cross_row_integrity_draft.sql
\ir ../../supabase/migrations/20261216_disable_legacy_manuscript_client_storage.sql

insert into public.manuscript_projects(id,author_id,title) values
('30000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001','A existing project'),
('30000000-0000-4000-8000-000000000002','20000000-0000-4000-8000-000000000002','B existing project');

-- Existing legacy object is retained but must no longer be public or client-visible.
insert into storage.objects(bucket_id,name) values
('orvania-manuscripts','00000000-0000-4000-8000-000000000001/30000000-0000-4000-8000-000000000001/49999999-0000-4000-8000-000000000001/original.txt');

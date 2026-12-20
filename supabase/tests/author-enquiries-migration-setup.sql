-- Ephemeral PostgreSQL fixtures for CI only. Never run against a hosted Supabase project.
create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

create extension if not exists pgcrypto;
create schema auth;
create table auth.users (
  id uuid primary key default gen_random_uuid(),
  raw_user_meta_data jsonb not null default '{}'::jsonb
);
create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(pg_catalog.current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;

grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;

-- Minimal Supabase Storage catalogue fixtures for migration/RLS tests only.
create schema storage;
create table storage.buckets (
  id text primary key,
  name text not null unique,
  public boolean not null default false,
  file_size_limit bigint,
  allowed_mime_types text[]
);
create table storage.objects (
  id uuid primary key default gen_random_uuid(),
  bucket_id text not null references storage.buckets(id),
  name text not null,
  owner_id text,
  metadata jsonb,
  created_at timestamptz not null default now(),
  unique(bucket_id, name)
);

-- Match the live disposable project's existing private buckets and restrictive
-- legacy guard. Bucket rows are fixture setup only; hosted Storage is API-managed.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values
 ('orvania-manuscripts','orvania-manuscripts',false,52428800,
  array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.oasis.opendocument.text','application/rtf','text/rtf','text/plain']::text[]),
 ('author-manuscripts','author-manuscripts',false,26214400,
  array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/msword','application/vnd.oasis.opendocument.text','application/rtf','text/rtf','text/plain']::text[]);

alter table storage.objects enable row level security;
grant select, insert, update, delete on storage.objects to authenticated;
create policy "ORVANIA block legacy manuscript client access"
on storage.objects as restrictive for all to anon, authenticated
using (bucket_id <> 'orvania-manuscripts')
with check (bucket_id <> 'orvania-manuscripts');
create or replace function storage.foldername(name text)
returns text[]
language sql
immutable
as $$
  select (string_to_array(name, '/'))[1:greatest(array_length(string_to_array(name, '/'),1)-1,0)];
$$;

grant usage on schema storage to anon, authenticated;
-- Mirror the hosted project's broad table grants; RLS must enforce object-level isolation.
grant select, insert, update, delete on storage.objects to anon;
grant select, insert, update, delete on storage.objects to authenticated;

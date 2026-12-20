-- ORVANIA PUBLISHING: private author manuscript storage.
-- Apply to the approved disposable Supabase project first. Never run on production
-- without separate schema review, backup, hosted RLS tests and release approval.
begin;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'author-manuscripts',
  'author-manuscripts',
  false,
  26214400,
  array[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword',
    'application/vnd.oasis.opendocument.text',
    'application/rtf',
    'text/rtf',
    'text/plain'
  ]::text[]
)
on conflict (id) do nothing;

-- Refuse to silently change a bucket that already exists with unsafe settings.
do $$
declare v_bucket storage.buckets%rowtype;
begin
  select * into v_bucket from storage.buckets where id='author-manuscripts';
  if not found then raise exception 'Private author-manuscripts bucket was not created'; end if;
  if v_bucket.name is distinct from 'author-manuscripts' then raise exception 'Unexpected author-manuscripts bucket name'; end if;
  if v_bucket.public is distinct from false then raise exception 'author-manuscripts bucket must remain private'; end if;
  if v_bucket.file_size_limit is distinct from 26214400 then raise exception 'author-manuscripts bucket has an unexpected size limit; review manually'; end if;
  if v_bucket.allowed_mime_types is null
     or not (v_bucket.allowed_mime_types <@ array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/msword','application/vnd.oasis.opendocument.text','application/rtf','text/rtf','text/plain']::text[])
     or not (array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/msword','application/vnd.oasis.opendocument.text','application/rtf','text/rtf','text/plain']::text[] <@ v_bucket.allowed_mime_types) then
    raise exception 'author-manuscripts bucket MIME allowlist differs from the approved document-only set';
  end if;
end;
$$;

alter table storage.objects enable row level security;
grant usage on schema storage to authenticated;
grant select, insert, update, delete on table storage.objects to authenticated;
-- Prevent the legacy catch-all policy from granting access to the new private bucket.
-- RLS policies are permissive by default, so this policy must exclude BOTH private
-- manuscript buckets; author-specific policies below then govern author-manuscripts.
drop policy if exists "ORVANIA block legacy manuscript client access" on storage.objects;
create policy "ORVANIA block legacy manuscript client access"
on storage.objects for all to anon, authenticated
using (bucket_id not in ('orvania-manuscripts','author-manuscripts'))
with check (bucket_id not in ('orvania-manuscripts','author-manuscripts'));
-- Keep existing anon grants intact for unrelated public buckets; this bucket has no anon policy.

-- Object keys: <auth.uid()>/<random-id>-<sanitized-filename>.
-- Only an active author may access objects beneath their own user-id path.
-- Staff access is intentionally excluded until separately audited.
do $$
begin
  if not exists (select 1 from pg_catalog.pg_policies where schemaname='storage' and tablename='objects' and policyname='Authors read own private manuscripts') then
    execute $policy$
      create policy "Authors read own private manuscripts" on storage.objects for select to authenticated
      using (bucket_id='author-manuscripts' and owner_id=(select auth.uid())::text
        and (storage.foldername(name))[1]=(select auth.uid())::text
        and exists (select 1 from public.author_accounts aa where aa.auth_user_id=(select auth.uid()) and aa.account_status='active'))
    $policy$;
  end if;
  if not exists (select 1 from pg_catalog.pg_policies where schemaname='storage' and tablename='objects' and policyname='Authors upload own private manuscripts') then
    execute $policy$
      create policy "Authors upload own private manuscripts" on storage.objects for insert to authenticated
      with check (bucket_id='author-manuscripts' and owner_id=(select auth.uid())::text
        and (storage.foldername(name))[1]=(select auth.uid())::text
        and exists (select 1 from public.author_accounts aa where aa.auth_user_id=(select auth.uid()) and aa.account_status='active'))
    $policy$;
  end if;
  if not exists (select 1 from pg_catalog.pg_policies where schemaname='storage' and tablename='objects' and policyname='Authors update own private manuscripts') then
    execute $policy$
      create policy "Authors update own private manuscripts" on storage.objects for update to authenticated
      using (bucket_id='author-manuscripts' and owner_id=(select auth.uid())::text
        and (storage.foldername(name))[1]=(select auth.uid())::text
        and exists (select 1 from public.author_accounts aa where aa.auth_user_id=(select auth.uid()) and aa.account_status='active'))
      with check (bucket_id='author-manuscripts' and owner_id=(select auth.uid())::text
        and (storage.foldername(name))[1]=(select auth.uid())::text
        and exists (select 1 from public.author_accounts aa where aa.auth_user_id=(select auth.uid()) and aa.account_status='active'))
    $policy$;
  end if;
  if not exists (select 1 from pg_catalog.pg_policies where schemaname='storage' and tablename='objects' and policyname='Authors delete own private manuscripts') then
    execute $policy$
      create policy "Authors delete own private manuscripts" on storage.objects for delete to authenticated
      using (bucket_id='author-manuscripts' and owner_id=(select auth.uid())::text
        and (storage.foldername(name))[1]=(select auth.uid())::text
        and exists (select 1 from public.author_accounts aa where aa.auth_user_id=(select auth.uid()) and aa.account_status='active'))
    $policy$;
  end if;
end;
$$;
commit;

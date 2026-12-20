-- ORVANIA PUBLISHING: private author manuscript storage.
-- Apply to the approved disposable Supabase project first. Never run on production
-- without separate schema review, backup, hosted RLS tests and release approval.
begin;

-- Storage metadata is managed by Supabase Storage APIs, not direct SQL writes.
-- Create this private bucket first in the Supabase Dashboard:
--   ID: author-manuscripts | Public: OFF | Size limit: 25 MiB
--   Allowed MIME types: PDF, DOCX, DOC, ODT, RTF, TXT.
-- The existing orvania-manuscripts bucket is intentionally left untouched.
do $$
declare v_bucket storage.buckets%rowtype;
begin
  select * into v_bucket from storage.buckets where id='author-manuscripts';
  if not found then
    raise exception 'Create the private author-manuscripts bucket in Supabase Storage before applying this policy migration';
  end if;
  if v_bucket.name is distinct from 'author-manuscripts' then
    raise exception 'Unexpected author-manuscripts bucket name';
  end if;
  if v_bucket.public is distinct from false then
    raise exception 'author-manuscripts bucket must remain private';
  end if;
  if v_bucket.file_size_limit is distinct from 26214400 then
    raise exception 'author-manuscripts bucket must have a 25 MiB size limit';
  end if;
  if v_bucket.allowed_mime_types is null
     or not (v_bucket.allowed_mime_types <@ array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/msword','application/vnd.oasis.opendocument.text','application/rtf','text/rtf','text/plain']::text[])
     or not (array['application/pdf','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/msword','application/vnd.oasis.opendocument.text','application/rtf','text/rtf','text/plain']::text[] <@ v_bucket.allowed_mime_types) then
    raise exception 'author-manuscripts bucket MIME allowlist differs from the approved document-only set';
  end if;
end;
$$;

 
-- Preserve the existing restrictive guard: retired legacy uploads remain blocked,
-- while the new bucket passes through to its explicit authenticated author policies.
drop policy if exists "ORVANIA block legacy manuscript client access" on storage.objects;
create policy "ORVANIA block legacy manuscript client access"
on storage.objects as restrictive for all to anon, authenticated
using (bucket_id <> 'orvania-manuscripts')
with check (bucket_id <> 'orvania-manuscripts');
-- The restrictive guard does not grant access: author-manuscripts still requires
-- one of the authenticated, owner-and-active-account policies defined below.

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

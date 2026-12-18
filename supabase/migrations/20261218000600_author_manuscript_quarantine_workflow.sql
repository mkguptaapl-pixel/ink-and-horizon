-- ORVANIA PUBLISHING: manuscript quarantine metadata and controlled review workflow.
-- This migration does NOT scan files or grant staff access to manuscript bytes.
-- Apply only to the approved disposable Supabase project before any production release.

begin;

create table if not exists public.author_manuscript_submissions (
  id uuid primary key default gen_random_uuid(),
  author_account_id uuid not null references public.author_accounts(id) on delete restrict,
  auth_user_id uuid not null references auth.users(id) on delete restrict,
  bucket_id text not null default 'author-manuscripts'
    check (bucket_id = 'author-manuscripts'),
  object_path text not null unique,
  original_filename text not null
    check (char_length(original_filename) between 1 and 255),
  author_display_name text not null
    check (char_length(author_display_name) between 1 and 140),
  file_size_bytes bigint not null
    check (file_size_bytes between 1 and 26214400),
  declared_mime_type text not null check (declared_mime_type in (
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/msword',
    'application/vnd.oasis.opendocument.text',
    'application/rtf',
    'text/rtf',
    'text/plain'
  )),
  scan_status text not null default 'pending'
    check (scan_status in ('pending','clean','infected','error')),
  scanned_at timestamptz,
  scanner_name text,
  review_status text not null default 'blocked'
    check (review_status in ('blocked','queued','in_review','changes_requested','approved','rejected')),
  reviewed_by uuid references auth.users(id) on delete set null,
  reviewed_at timestamptz,
  object_deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint manuscript_scan_timestamp_check
    check ((scan_status = 'pending' and scanned_at is null) or (scan_status <> 'pending' and scanned_at is not null)),
  constraint manuscript_scanner_identity_check
    check ((scan_status = 'pending' and scanner_name is null) or (scan_status <> 'pending' and nullif(pg_catalog.btrim(scanner_name),'') is not null)),
  constraint manuscript_review_requires_clean_scan
    check (review_status = 'blocked' or scan_status = 'clean'),
  constraint manuscript_deleted_state_check
    check (object_deleted_at is null or (scan_status = 'pending' and review_status = 'blocked'))
);

create index if not exists author_manuscript_submissions_owner_idx
  on public.author_manuscript_submissions(auth_user_id, created_at desc);
create index if not exists author_manuscript_submissions_review_idx
  on public.author_manuscript_submissions(review_status, scan_status, created_at);

alter table public.author_manuscript_submissions enable row level security;
revoke all on public.author_manuscript_submissions from anon;
revoke all on public.author_manuscript_submissions from authenticated;
grant select, insert on public.author_manuscript_submissions to authenticated;
revoke all on public.author_manuscript_submissions from service_role;
grant select on public.author_manuscript_submissions to service_role;
grant update (scan_status, scanned_at, scanner_name) on public.author_manuscript_submissions to service_role;

-- Populate the author name server-side so a browser cannot spoof the staff queue label.
create or replace function public.set_orvania_manuscript_author_label()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  select a.name into new.author_display_name
  from public.author_accounts aa
  join public.authors a on a.id=aa.author_id
  where aa.id=new.author_account_id
    and aa.auth_user_id=(select auth.uid())
    and aa.account_status='active';
  if new.author_display_name is null then
    raise exception 'Active author account required for manuscript submission'
      using errcode='42501';
  end if;
  return new;
end;
$$;

revoke all on function public.set_orvania_manuscript_author_label() from public, anon, authenticated;
drop trigger if exists on_orvania_manuscript_author_label on public.author_manuscript_submissions;
create trigger on_orvania_manuscript_author_label
before insert on public.author_manuscript_submissions
for each row execute function public.set_orvania_manuscript_author_label();

-- Authors can create metadata only for an object already uploaded to their own
-- private Storage path. Staff can see workflow metadata, never manuscript bytes.
drop policy if exists "Authors create own manuscript submission metadata" on public.author_manuscript_submissions;
create policy "Authors create own manuscript submission metadata"
on public.author_manuscript_submissions for insert to authenticated
with check (
  auth_user_id = (select auth.uid())
  and bucket_id = 'author-manuscripts'
  and (storage.foldername(object_path))[1] = (select auth.uid())::text
  and scan_status = 'pending'
  and scanned_at is null
  and review_status = 'blocked'
  and reviewed_by is null
  and reviewed_at is null
  and object_deleted_at is null
  and exists (
    select 1 from public.author_accounts aa
    where aa.id = author_account_id
      and aa.auth_user_id = (select auth.uid())
      and aa.account_status = 'active'
  )
  and exists (
    select 1 from storage.objects so
    where so.bucket_id = 'author-manuscripts'
      and so.name = object_path
      and so.owner_id = (select auth.uid())::text
  )
);

drop policy if exists "Authors and staff read manuscript workflow metadata" on public.author_manuscript_submissions;
create policy "Authors and staff read manuscript workflow metadata"
on public.author_manuscript_submissions for select to authenticated
using (
  (
    auth_user_id = (select auth.uid())
    and exists (
      select 1 from public.author_accounts aa
      where aa.id = author_account_id
        and aa.auth_user_id = (select auth.uid())
        and aa.account_status = 'active'
    )
  )
  or public.is_orvania_admin()
);

-- An author may queue a manuscript only after a trusted scanner has marked it clean.
create or replace function public.request_orvania_manuscript_review(p_submission_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare v_updated integer;
begin
  update public.author_manuscript_submissions
  set review_status='queued', updated_at=pg_catalog.now()
  where id=p_submission_id
    and auth_user_id=(select auth.uid())
    and scan_status='clean'
    and review_status in ('blocked','changes_requested')
    and object_deleted_at is null
    and exists (
      select 1 from public.author_accounts aa
      where aa.id=author_manuscript_submissions.author_account_id
        and aa.auth_user_id=(select auth.uid())
        and aa.account_status='active'
    );
  get diagnostics v_updated = row_count;
  return v_updated = 1;
end;
$$;

-- Only Admin/Editor staff may change the editorial workflow state, and only
-- after a trusted scanner has marked the file clean. This function changes
-- metadata only; it deliberately grants no Storage download permission.
create or replace function public.set_orvania_manuscript_review_status(
  p_submission_id uuid,
  p_status text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare v_updated integer;
begin
  if not public.is_orvania_admin() then
    raise exception 'Only authorised publishing staff may update manuscript review status'
      using errcode='42501';
  end if;
  if p_status not in ('in_review','changes_requested','approved','rejected') then
    raise exception 'Unsupported manuscript review status' using errcode='22023';
  end if;

  update public.author_manuscript_submissions
  set review_status=p_status,
      reviewed_by=(select auth.uid()),
      reviewed_at=pg_catalog.now(),
      updated_at=pg_catalog.now()
  where id=p_submission_id
    and scan_status='clean'
    and review_status in ('queued','in_review','changes_requested')
    and object_deleted_at is null;
  get diagnostics v_updated = row_count;
  return v_updated = 1;
end;
$$;

create or replace function public.mark_orvania_manuscript_deleted(p_submission_id uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare v_updated integer;
begin
  update public.author_manuscript_submissions
  set object_deleted_at=pg_catalog.now(), updated_at=pg_catalog.now()
  where id=p_submission_id
    and auth_user_id=(select auth.uid())
    and scan_status='pending'
    and review_status='blocked'
    and object_deleted_at is null
    and exists (
      select 1 from public.author_accounts aa
      where aa.id=author_manuscript_submissions.author_account_id
        and aa.auth_user_id=(select auth.uid())
        and aa.account_status='active'
    );
  get diagnostics v_updated = row_count;
  return v_updated = 1;
end;
$$;

revoke all on function public.request_orvania_manuscript_review(uuid) from public, anon;
grant execute on function public.request_orvania_manuscript_review(uuid) to authenticated;
revoke all on function public.mark_orvania_manuscript_deleted(uuid) from public, anon;
grant execute on function public.mark_orvania_manuscript_deleted(uuid) to authenticated;
revoke all on function public.set_orvania_manuscript_review_status(uuid,text) from public, anon;
grant execute on function public.set_orvania_manuscript_review_status(uuid,text) to authenticated;

commit;

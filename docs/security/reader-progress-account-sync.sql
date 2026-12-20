-- ORVANIA Reader Account Sync — schema candidate only.
-- Review prerequisite:
--   1. Remediate the existing public SECURITY DEFINER admin helpers first
--      using docs/security/supabase-admin-helper-remediation.sql.
--   2. Verify the private schema is not exposed through the Supabase Data API.
--   3. Apply only through a generated, reviewed Supabase migration in an isolated
--      development database. This file is NOT a migration and has NOT been run.
--
-- Scope: reading-state metadata for authenticated users and published books.
-- This table does not grant access to book content or prove purchase entitlement.
-- Paid-edition access must be separately enforced by a future licence/entitlement
-- system before protected content is served.

create table public.reader_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  book_id uuid not null references public.books (id) on delete cascade,
  last_chapter_index integer not null default 0
    check (last_chapter_index >= 0),
  font_size integer not null default 18
    check (font_size between 14 and 28),
  bookmarked_chapters integer[] not null default '{}'
    check (
      cardinality(bookmarked_chapters) <= 200
      and 0 <= all (bookmarked_chapters)
    ),
  last_read_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  constraint reader_progress_pkey primary key (user_id, book_id)
);

comment on table public.reader_progress is
  'Per-account reading position and bookmarks for published ORVANIA books; not an edition licence.';
comment on column public.reader_progress.bookmarked_chapters is
  'Zero-based chapter indexes; application validates each index against the published edition chapter manifest.';

create index reader_progress_user_recent_idx
  on public.reader_progress (user_id, last_read_at desc);
create index reader_progress_book_id_idx
  on public.reader_progress (book_id);

alter table public.reader_progress enable row level security;

-- Keep the table private to authenticated owners. No anon grants.
revoke all on table public.reader_progress from anon, authenticated;
grant select, delete on table public.reader_progress to authenticated;
grant insert (user_id, book_id, last_chapter_index, font_size, bookmarked_chapters)
  on table public.reader_progress to authenticated;
grant update (last_chapter_index, font_size, bookmarked_chapters)
  on table public.reader_progress to authenticated;

-- Timestamp is server-maintained; clients cannot forge recency for conflict resolution.
create or replace function public.set_reader_progress_last_read_at()
returns trigger
language plpgsql
set search_path = ''
as $reader_progress$
begin
  new.last_read_at := pg_catalog.clock_timestamp();
  return new;
end;
$reader_progress$;

revoke all on function public.set_reader_progress_last_read_at() from public, anon, authenticated;
create trigger reader_progress_set_last_read_at
  before update on public.reader_progress
  for each row execute function public.set_reader_progress_last_read_at();

-- Trusted server-side maintenance only. Never expose a service/secret key to a browser.
grant all on table public.reader_progress to service_role;

create policy "Readers can view their own progress"
  on public.reader_progress
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Readers can create progress for their own published books"
  on public.reader_progress
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.books as book
      where book.id = book_id
        and book.status = 'published'
    )
  );

create policy "Readers can update their own progress"
  on public.reader_progress
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.books as book
      where book.id = book_id
        and book.status = 'published'
    )
  );

create policy "Readers can delete their own progress"
  on public.reader_progress
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

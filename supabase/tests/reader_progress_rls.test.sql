-- ORVANIA reader progress RLS tests.
-- Run with: supabase test db
-- Requires the reader_progress schema candidate to be installed in an isolated local DB.
begin;

create extension if not exists pgtap with schema extensions;
select plan(18);

insert into auth.users (id, email)
values
  ('10000000-0000-4000-8000-000000000001', 'reader-one@orvania.test'),
  ('20000000-0000-4000-8000-000000000002', 'reader-two@orvania.test');

insert into public.books (id, title, status)
values
  ('30000000-0000-4000-8000-000000000003', 'Released test title', 'published'),
  ('40000000-0000-4000-8000-000000000004', 'Draft test title', 'draft');

set local role anon;
select throws_ok(
  $$select * from public.reader_progress$$,
  '42501',
  null,
  'anonymous visitors cannot read private reader progress'
);

set local role authenticated;
set local "request.jwt.claim.sub" = '10000000-0000-4000-8000-000000000001';

select lives_ok(
  $$insert into public.reader_progress (user_id, book_id, last_chapter_index, font_size, bookmarked_chapters)
    values ('10000000-0000-4000-8000-000000000001',
            '30000000-0000-4000-8000-000000000003', 2, 20, array[0, 2])$$,
  'a reader can create progress for their own published book'
);

select is(
  (select count(*)::bigint from public.reader_progress),
  1::bigint,
  'a reader can see their own progress'
);

select throws_ok(
  $$insert into public.reader_progress (user_id, book_id)
    values ('20000000-0000-4000-8000-000000000002',
            '30000000-0000-4000-8000-000000000003')$$,
  '42501',
  null,
  'a reader cannot create progress for another account'
);

select throws_ok(
  $$insert into public.reader_progress (user_id, book_id)
    values ('10000000-0000-4000-8000-000000000001',
            '40000000-0000-4000-8000-000000000004')$$,
  '42501',
  null,
  'a reader cannot create progress for an unpublished draft'
);

set local "request.jwt.claim.sub" = '20000000-0000-4000-8000-000000000002';

select is(
  (select count(*)::bigint from public.reader_progress),
  0::bigint,
  'a second reader cannot see the first reader progress'
);

update public.reader_progress
set last_chapter_index = 99
where user_id = '10000000-0000-4000-8000-000000000001';

delete from public.reader_progress
where user_id = '10000000-0000-4000-8000-000000000001';

reset role;

select is(
  (select last_chapter_index from public.reader_progress
   where user_id = '10000000-0000-4000-8000-000000000001'),
  2,
  'a second reader cannot update the first reader progress'
);

select is(
  (select count(*)::bigint from public.reader_progress
   where user_id = '10000000-0000-4000-8000-000000000001'),
  1::bigint,
  'a second reader cannot delete the first reader progress'
);

set local role authenticated;
set local "request.jwt.claim.sub" = '10000000-0000-4000-8000-000000000001';

select lives_ok(
  $update$update$update public.reader_progress
    set last_chapter_index = 1, font_size = 22, bookmarked_chapters = array[1]
    where book_id = '30000000-0000-4000-8000-000000000003'$update$,
  'a reader can update their own saved reading state'
);

select is(
  (select last_read_at > created_at
   from public.reader_progress
   where book_id = '30000000-0000-4000-8000-000000000003'),
  true,
  'the server refreshes last_read_at when progress changes'
);

select throws_ok(
  $update$update public.reader_progress
    set user_id = '20000000-0000-4000-8000-000000000002'
    where book_id = '30000000-0000-4000-8000-000000000003'$update$,
  '42501',
  null,
  'a reader cannot transfer progress to another account'
);

select throws_ok(
  $update$update public.reader_progress
    set book_id = '40000000-0000-4000-8000-000000000004'
    where book_id = '30000000-0000-4000-8000-000000000003'$update$,
  '42501',
  null,
  'a reader cannot move progress to another book'
);

select throws_ok(
  $update$update public.reader_progress
    set last_read_at = '2000-01-01T00:00:00Z'
    where book_id = '30000000-0000-4000-8000-000000000003'$update$,
  '42501',
  null,
  'a reader cannot forge the server activity timestamp'
);

select throws_ok(
  $update$update public.reader_progress set font_size = 99
    where book_id = '30000000-0000-4000-8000-000000000003'$update$,
  '23514',
  null,
  'font size is constrained to the supported range'
);

select throws_ok(
  $update$update public.reader_progress set last_chapter_index = -1
    where book_id = '30000000-0000-4000-8000-000000000003'$update$,
  '23514',
  null,
  'chapter indexes cannot be negative'
);

select throws_ok(
  $update$update public.reader_progress set bookmarked_chapters = array[-1]
    where book_id = '30000000-0000-4000-8000-000000000003'$update$,
  '23514',
  null,
  'bookmarked chapter indexes cannot be negative'
);

select lives_ok(
  $delete from public.reader_progress
    where book_id = '30000000-0000-4000-8000-000000000003'$update$,
  'a reader can delete their own progress'
);

select is(
  (select count(*)::bigint from public.reader_progress),
  0::bigint,
  'a reader deletion removes only their own saved progress'
);

select * from finish();
rollback;

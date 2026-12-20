-- ORVANIA author workspace tenant-isolation tests.
-- Run against the ephemeral local Supabase database via the repository workflow.
begin;

create extension if not exists pgtap with schema extensions;
select plan(14);

insert into auth.users (id, email)
values
  ('50000000-0000-4000-8000-000000000005', 'author-one@orvania.test'),
  ('60000000-0000-4000-8000-000000000006', 'author-two@orvania.test'),
  ('70000000-0000-4000-8000-000000000007', 'unlinked-user@orvania.test');

insert into public.authors (id, name, bio, is_public)
values
  ('80000000-0000-4000-8000-000000000008', 'Author One', null, false),
  ('90000000-0000-4000-8000-000000000009', 'Author Two', null, false);

insert into public.author_accounts (auth_user_id, author_id, account_status)
values
  ('50000000-0000-4000-8000-000000000005',
   '80000000-0000-4000-8000-000000000008', 'active'),
  ('60000000-0000-4000-8000-000000000006',
   '90000000-0000-4000-8000-000000000009', 'active');

insert into public.manuscript_projects (id, author_id, title, language, genre, status)
values
  ('a0000000-0000-4000-8000-00000000000a',
   '80000000-0000-4000-8000-000000000008', 'Author One Draft', 'English', null, 'draft'),
  ('b0000000-0000-4000-8000-00000000000b',
   '90000000-0000-4000-8000-000000000009', 'Author Two Draft', 'Hindi', null, 'draft');

set local role anon;
select throws_ok(
  $$select * from public.author_accounts$$,
  '42501',
  null,
  'anonymous visitors cannot read author account mappings'
);

set local role authenticated;
set local "request.jwt.claim.sub" = '50000000-0000-4000-8000-000000000005';

select is(
  (select count(*)::bigint from public.author_accounts),
  1::bigint,
  'an author can read only their own account mapping'
);

select is(
  (select count(*)::bigint from public.authors),
  1::bigint,
  'an author can read their own private author profile'
);

select is(
  (select count(*)::bigint from public.manuscript_projects),
  1::bigint,
  'an author can read only their own manuscript projects'
);

select throws_ok(
  $insert$insert$insert into public.author_accounts (auth_user_id, author_id)
    values ('70000000-0000-4000-8000-000000000007',
            '80000000-0000-4000-8000-000000000008')$insert$insert$,
  '42501',
  null,
  'an author cannot self-provision an author account mapping'
);

select throws_ok(
  $update$update public.author_accounts set account_status = 'active'
    where auth_user_id = '50000000-0000-4000-8000-000000000005'$update$,
  '42501',
  null,
  'an author cannot change their own account status'
);

select throws_ok(
  $insert$insert into public.manuscript_projects (author_id, title, language, status)
    values ('80000000-0000-4000-8000-000000000008',
            'Self-published Draft', 'English', 'published')$,
  '42501',
  null,
  'an author cannot set publication status from the client'
);

select lives_ok(
  $insert$insert into public.manuscript_projects (author_id, title, language)
    values ('80000000-0000-4000-8000-000000000008',
            'New Author One Draft', 'English')$,
  'an active author can create a draft in their own workspace'
);

select throws_ok(
  $$insert$insert into public.manuscript_projects (author_id, title, language)
    values ('90000000-0000-4000-8000-000000000009',
            'Cross-tenant Draft', 'English')$$,
  '42501',
  null,
  'an author cannot create a project for another author'
);

set local "request.jwt.claim.sub" = '70000000-0000-4000-8000-000000000007';

select throws_ok(
  $$insert$insert into public.manuscript_projects (author_id, title, language)
    values ('80000000-0000-4000-8000-000000000008',
            'Unlinked Draft', 'English')$$,
  '42501',
  null,
  'a signed-in user without an active author account cannot create projects'
);

set local "request.jwt.claim.sub" = '50000000-0000-4000-8000-000000000005';

select lives_ok(
  $$update public.manuscript_projects set title = 'Updated Author One Draft'
    where id = 'a0000000-0000-4000-8000-00000000000a'$$,
  'an author can update editable fields on their own project'
);

select throws_ok(
  $$update public.manuscript_projects
    set author_id = '90000000-0000-4000-8000-000000000009'
    where id = 'a0000000-0000-4000-8000-00000000000a'$$,
  '42501',
  null,
  'an author cannot transfer a project to another author'
);

set local "request.jwt.claim.sub" = '60000000-0000-4000-8000-000000000006';

select is(
  (select count(*)::bigint from public.manuscript_projects),
  1::bigint,
  'a second author cannot see the first author projects'
);

update public.manuscript_projects
set title = 'Tampered by Author Two'
where id = 'a0000000-0000-4000-8000-00000000000a';

reset role;

select is(
  (select title from public.manuscript_projects
   where id = 'a0000000-0000-4000-8000-00000000000a'),
  'Updated Author One Draft',
  'a second author cannot modify the first author project'
);

select * from finish();
rollback;

\set ON_ERROR_STOP on

-- Minimal Supabase Auth/PostgreSQL fixture. Never connects to a hosted project.
create role anon nologin;
create role authenticated nologin;
create schema auth;
create table auth.users (id uuid primary key);
create or replace function auth.uid()
returns uuid
language sql
stable
as $$
  select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid;
$$;
grant usage on schema auth to anon, authenticated;
grant execute on function auth.uid() to anon, authenticated;

\ir ../../supabase-schema.sql

-- The documented baseline schema should be safe to reapply on an existing DB.
\ir ../../supabase-schema.sql

-- Recreate the vulnerable pre-migration DELETE policies so this test proves
-- the migration closes the original Editor privilege escalation.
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

\ir ../../supabase/migrations/20261216000300_admin_only_catalogue_deletes.sql

-- The migration is documented as re-runnable; apply it a second time.
\ir ../../supabase/migrations/20261216000300_admin_only_catalogue_deletes.sql

-- Simulate a separately-created broad permissive policy. PostgreSQL combines
-- permissive policies with OR, so only the restrictive Admin policy can stop it.
create policy "Unexpected broad author delete" on public.authors
for delete to authenticated using (true);
create policy "Unexpected broad book delete" on public.books
for delete to authenticated using (true);

insert into auth.users(id) values
 ('00000000-0000-4000-8000-000000000001'),
 ('00000000-0000-4000-8000-000000000002');

insert into public.admin_users(user_id, role) values
 ('00000000-0000-4000-8000-000000000001', 'editor'),
 ('00000000-0000-4000-8000-000000000002', 'admin');

insert into public.authors(id, name, bio, is_public) values
 ('10000000-0000-4000-8000-000000000001', 'Editor Test Author', null, false),
 ('10000000-0000-4000-8000-000000000002', 'Admin Test Author', null, false);

insert into public.books(id, title, author_id, status) values
 ('20000000-0000-4000-8000-000000000001', 'Editor Test Book', '10000000-0000-4000-8000-000000000001', 'draft'),
 ('20000000-0000-4000-8000-000000000002', 'Admin Test Book', '10000000-0000-4000-8000-000000000002', 'draft');

-- Editor retains permitted read/update access but cannot DELETE either table.
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000001', false);
set role authenticated;

do $$
declare affected integer;
begin
  if (select count(*) from public.authors) < 1 or (select count(*) from public.books) < 1 then
    raise exception 'Editor should retain permitted catalogue read access';
  end if;

  update public.authors set bio = 'Editor update allowed'
  where id = '10000000-0000-4000-8000-000000000001';
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'Editor author UPDATE should remain allowed'; end if;

  update public.books set genre = 'Editor update allowed'
  where id = '20000000-0000-4000-8000-000000000001';
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'Editor book UPDATE should remain allowed'; end if;

  delete from public.authors where id = '10000000-0000-4000-8000-000000000001';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'Editor DELETE on authors must be denied'; end if;

  delete from public.books where id = '20000000-0000-4000-8000-000000000001';
  get diagnostics affected = row_count;
  if affected <> 0 then raise exception 'Editor DELETE on books must be denied'; end if;
end;
$$;

reset role;

do $$
begin
  if not exists (select 1 from public.authors where id = '10000000-0000-4000-8000-000000000001') then
    raise exception 'Editor DELETE unexpectedly removed author row';
  end if;
  if not exists (select 1 from public.books where id = '20000000-0000-4000-8000-000000000001') then
    raise exception 'Editor DELETE unexpectedly removed book row';
  end if;
end;
$$;

-- Admin can DELETE both tables where intended.
select set_config('request.jwt.claim.sub', '00000000-0000-4000-8000-000000000002', false);
set role authenticated;

do $$
declare affected integer;
begin
  delete from public.books where id = '20000000-0000-4000-8000-000000000002';
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'Admin DELETE on books should be allowed'; end if;

  delete from public.authors where id = '10000000-0000-4000-8000-000000000002';
  get diagnostics affected = row_count;
  if affected <> 1 then raise exception 'Admin DELETE on authors should be allowed'; end if;
end;
$$;

reset role;

do $$
begin
  if exists (select 1 from public.authors where id = '10000000-0000-4000-8000-000000000002') then
    raise exception 'Admin DELETE did not remove author row';
  end if;
  if exists (select 1 from public.books where id = '20000000-0000-4000-8000-000000000002') then
    raise exception 'Admin DELETE did not remove book row';
  end if;
end;
$$;

\echo 'PASS: Editor reads/updates but cannot delete authors or books; Admin can delete both.'

-- Remove non-DML browser privileges that bypass row-level security.
-- The live disposable project inherited TRUNCATE/REFERENCES/TRIGGER on books
-- from postgres default privileges. RLS does not govern TRUNCATE.
-- Keep intended SELECT/DML grants unchanged; this migration only removes
-- non-DML privileges and hardens future public tables created by postgres.

begin;

revoke truncate, references, trigger
on table
  public.admin_users,
  public.author_accounts,
  public.authors,
  public.books,
  public.manuscript_projects,
  public.manuscript_versions
from anon, authenticated;

alter default privileges for role postgres in schema public
revoke truncate, references, trigger on tables
from anon, authenticated;

commit;

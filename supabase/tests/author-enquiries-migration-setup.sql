-- Local PostgreSQL fixture used only by CI to parse and verify the author-enquiry migration.
-- This is not a production schema script.

create role anon nologin;
create role authenticated nologin;
create role service_role nologin bypassrls;

create or replace function public.is_orvania_admin()
returns boolean
language sql
stable
as $$
  select false;
$$;

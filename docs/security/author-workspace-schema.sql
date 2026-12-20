-- ORVANIA Author Workspace schema candidate.
-- REVIEW ONLY: this is not a production migration and has not been applied to the
-- connected Supabase project. Test through the isolated GitHub Actions workflow.
--
-- Prerequisites: supabase-schema.sql has created public.authors and the private
-- admin helper functions. Keep the private schema out of Supabase Exposed schemas.
-- Author-to-user mappings are provisioned by trusted server/admin operations only.

create table public.author_accounts (
  auth_user_id uuid primary key references auth.users (id) on delete cascade,
  author_id uuid not null references public.authors (id) on delete cascade,
  account_status text not null default 'active'
    check (account_status in ('active', 'suspended', 'revoked')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index author_accounts_author_id_idx
  on public.author_accounts (author_id);

comment on table public.author_accounts is
  'Trusted mapping from an authenticated Supabase user to an ORVANIA author profile. Provisioned server-side only.';

create table public.manuscript_projects (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.authors (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 180),
  language text not null default 'English'
    check (char_length(language) between 1 and 60),
  genre text check (genre is null or char_length(genre) <= 80),
  status text not null default 'draft'
    check (status in ('draft', 'in_review', 'approved', 'published', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index manuscript_projects_author_updated_idx
  on public.manuscript_projects (author_id, updated_at desc);

comment on table public.manuscript_projects is
  'Private author-owned manuscript project metadata. Manuscript files and media assets are stored separately.';

alter table public.author_accounts enable row level security;
alter table public.manuscript_projects enable row level security;

revoke all on table public.author_accounts, public.manuscript_projects from anon, authenticated;
grant select on table public.author_accounts to authenticated;
grant select on table public.manuscript_projects to authenticated;
grant insert (author_id, title, language, genre)
  on table public.manuscript_projects to authenticated;
grant update (title, language, genre)
  on table public.manuscript_projects to authenticated;
grant all on table public.author_accounts, public.manuscript_projects to service_role;

create policy "Authors can read their own account mapping"
  on public.author_accounts
  for select to authenticated
  using ((select auth.uid()) = auth_user_id);

create policy "Admins can read all author account mappings"
  on public.author_accounts
  for select to authenticated
  using ((select private.is_orvania_admin()));

create policy "Authors can read their own private profile"
  on public.authors
  for select to authenticated
  using (
    exists (
      select 1
      from public.author_accounts as account
      where account.author_id = authors.id
        and account.auth_user_id = (select auth.uid())
        and account.account_status = 'active'
    )
  );

create policy "Authors can read their own manuscript projects"
  on public.manuscript_projects
  for select to authenticated
  using (
    exists (
      select 1
      from public.author_accounts as account
      where account.author_id = manuscript_projects.author_id
        and account.auth_user_id = (select auth.uid())
        and account.account_status = 'active'
    )
  );

create policy "Authors can create projects in their own workspace"
  on public.manuscript_projects
  for insert to authenticated
  with check (
    exists (
      select 1
      from public.author_accounts as account
      where account.author_id = manuscript_projects.author_id
        and account.auth_user_id = (select auth.uid())
        and account.account_status = 'active'
    )
    and status = 'draft'
  );

create policy "Authors can update their own draft projects"
  on public.manuscript_projects
  for update to authenticated
  using (
    status = 'draft'
    and exists (
      select 1
      from public.author_accounts as account
      where account.author_id = manuscript_projects.author_id
        and account.auth_user_id = (select auth.uid())
        and account.account_status = 'active'
    )
  )
  with check (
    status = 'draft'
    and exists (
      select 1
      from public.author_accounts as account
      where account.author_id = manuscript_projects.author_id
        and account.auth_user_id = (select auth.uid())
        and account.account_status = 'active'
    )
  );

create policy "Admins can read all manuscript projects"
  on public.manuscript_projects
  for select to authenticated
  using ((select private.is_orvania_admin()));

create policy "Admins can manage manuscript projects"
  on public.manuscript_projects
  for all to authenticated
  using ((select private.is_orvania_admin()))
  with check ((select private.is_orvania_admin()));

create or replace function public.set_author_workspace_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $author_workspace$
begin
  new.updated_at := pg_catalog.clock_timestamp();
  return new;
end;
$author_workspace$;

revoke all on function public.set_author_workspace_updated_at() from public, anon, authenticated;

create trigger author_accounts_set_updated_at
  before update on public.author_accounts
  for each row execute function public.set_author_workspace_updated_at();

create trigger manuscript_projects_set_updated_at
  before update on public.manuscript_projects
  for each row execute function public.set_author_workspace_updated_at();

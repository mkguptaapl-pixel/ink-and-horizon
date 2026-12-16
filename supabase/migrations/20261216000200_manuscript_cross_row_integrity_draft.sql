-- ORVANIA Phase 2: cross-row ownership and project/version integrity (DRAFT ONLY)
-- Apply only after the author_accounts, manuscript_projects, manuscript_versions,
-- and quarantine-first metadata draft migrations have been independently reviewed
-- in a disposable Supabase project. Never apply to production without owner approval.
--
-- This migration makes relational ownership invariants enforceable even if a future
-- control-plane adapter accidentally supplies a mismatched project/version/owner.
-- It does NOT implement RLS policies, upload authorization, workers, or state changes.

begin;

-- Composite unique keys are explicit FK targets. The single-column primary/unique
-- keys remain unchanged and continue to support existing lookups.
alter table public.author_accounts
  add constraint author_accounts_auth_user_author_unique
  unique (auth_user_id, author_id);

alter table public.manuscript_projects
  add constraint manuscript_projects_id_author_unique
  unique (id, author_id);

alter table public.manuscript_versions
  add constraint manuscript_versions_project_id_id_unique
  unique (project_id, id);

-- Persist the author identity on each upload session. Backfill only from the
-- authoritative project row; never accept an owner/author value from the browser.
alter table public.manuscript_upload_sessions
  add column author_id uuid;

update public.manuscript_upload_sessions s
set author_id = p.author_id
from public.manuscript_projects p
where p.id = s.project_id
  and s.author_id is null;

do $$
begin
  if exists (
    select 1
    from public.manuscript_upload_sessions
    where author_id is null
  ) then
    raise exception 'Cannot establish upload-session author ownership; resolve orphaned sessions before continuing';
  end if;
end;
$$;

alter table public.manuscript_upload_sessions
  alter column author_id set not null;

alter table public.manuscript_upload_sessions
  add constraint manuscript_upload_sessions_owner_mapping_fk
  foreign key (owner_user_id, author_id)
  references public.author_accounts(auth_user_id, author_id)
  on delete restrict
  not valid;

alter table public.manuscript_upload_sessions
  add constraint manuscript_upload_sessions_project_author_fk
  foreign key (project_id, author_id)
  references public.manuscript_projects(id, author_id)
  on delete restrict
  not valid;

alter table public.manuscript_upload_sessions
  add constraint manuscript_upload_sessions_project_version_fk
  foreign key (project_id, version_id)
  references public.manuscript_versions(project_id, id)
  on delete restrict
  not valid;

-- Ensure each audit event refers to a version belonging to the same project.
alter table public.manuscript_processing_events
  add constraint manuscript_processing_events_project_version_fk
  foreign key (project_id, version_id)
  references public.manuscript_versions(project_id, id)
  on delete restrict
  not valid;

-- If an event references an upload session, that session must belong to the same
-- project and version. A unique target is added to make this relationship explicit.
alter table public.manuscript_upload_sessions
  add constraint manuscript_upload_sessions_id_project_version_unique
  unique (id, project_id, version_id);

alter table public.manuscript_processing_events
  add constraint manuscript_processing_events_session_binding_fk
  foreign key (upload_session_id, project_id, version_id)
  references public.manuscript_upload_sessions(id, project_id, version_id)
  on delete restrict
  not valid;

alter table public.manuscript_artifacts
  add constraint manuscript_artifacts_project_version_fk
  foreign key (project_id, version_id)
  references public.manuscript_versions(project_id, id)
  on delete restrict
  not valid;

alter table public.manuscript_processing_jobs
  add constraint manuscript_processing_jobs_project_version_fk
  foreign key (project_id, version_id)
  references public.manuscript_versions(project_id, id)
  on delete restrict
  not valid;

-- Validate existing rows explicitly. A mismatch aborts the transaction rather
-- than leaving partially trusted metadata in place.
alter table public.manuscript_upload_sessions
  validate constraint manuscript_upload_sessions_owner_mapping_fk;
alter table public.manuscript_upload_sessions
  validate constraint manuscript_upload_sessions_project_author_fk;
alter table public.manuscript_upload_sessions
  validate constraint manuscript_upload_sessions_project_version_fk;
alter table public.manuscript_processing_events
  validate constraint manuscript_processing_events_project_version_fk;
alter table public.manuscript_processing_events
  validate constraint manuscript_processing_events_session_binding_fk;
alter table public.manuscript_artifacts
  validate constraint manuscript_artifacts_project_version_fk;
alter table public.manuscript_processing_jobs
  validate constraint manuscript_processing_jobs_project_version_fk;

comment on column public.manuscript_upload_sessions.author_id is
  'Author identity derived from the referenced manuscript project; composite foreign keys bind user, author, project and version.';

commit;

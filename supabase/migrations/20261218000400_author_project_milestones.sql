-- ORVANIA PUBLISHING: author-visible project milestone tracking.
-- Apply only after author identity/workspace migration, on the approved disposable
-- Supabase project first. This migration does not enable production operations.

begin;

create table if not exists public.project_milestones (
  id uuid primary key default gen_random_uuid(),
  book_id uuid not null references public.books(id) on delete cascade,
  milestone_key text not null check (milestone_key in (
    'manuscript_received','initial_assessment','editing','design',
    'proofreading','author_approval','production'
  )),
  title text not null check (char_length(title) between 1 and 120),
  status text not null default 'pending'
    check (status in ('pending','in_progress','completed','on_hold')),
  updated_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(book_id,milestone_key)
);

create index if not exists project_milestones_book_order_idx
  on public.project_milestones(book_id, created_at);

alter table public.project_milestones enable row level security;
grant select, update on public.project_milestones to authenticated;
revoke all on public.project_milestones from anon;

drop policy if exists "Authors read own project milestones" on public.project_milestones;
create policy "Authors read own project milestones"
on public.project_milestones for select to authenticated
using (exists (
  select 1
  from public.books b
  join public.author_accounts aa on aa.author_id=b.author_id
  where b.id=project_milestones.book_id
    and aa.auth_user_id=(select auth.uid())
    and aa.account_status='active'
));

drop policy if exists "Staff read project milestones" on public.project_milestones;
create policy "Staff read project milestones"
on public.project_milestones for select to authenticated
using (public.is_orvania_admin());

drop policy if exists "Staff update project milestones" on public.project_milestones;
create policy "Staff update project milestones"
on public.project_milestones for update to authenticated
using (public.is_orvania_admin())
with check (public.is_orvania_admin());

insert into public.project_milestones(book_id,milestone_key,title)
select b.id, m.milestone_key, m.title
from public.books b
cross join (values
 ('manuscript_received','Manuscript received'),
 ('initial_assessment','Initial assessment'),
 ('editing','Editing and development'),
 ('design','Cover and interior design'),
 ('proofreading','Proofreading and corrections'),
 ('author_approval','Author final approval'),
 ('production','Production and release preparation')
) as m(milestone_key,title)
where b.author_id is not null
on conflict (book_id,milestone_key) do nothing;

create or replace function public.audit_orvania_project_milestone_update()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  new.updated_by := (select auth.uid());
  return new;
end;
$$;

revoke all on function public.audit_orvania_project_milestone_update() from public,anon,authenticated;
drop trigger if exists on_orvania_project_milestone_update on public.project_milestones;
create trigger on_orvania_project_milestone_update
before update on public.project_milestones
for each row execute function public.audit_orvania_project_milestone_update();

create or replace function public.seed_orvania_project_milestones()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.author_id is not null then
    insert into public.project_milestones(book_id,milestone_key,title)
    values
      (new.id,'manuscript_received','Manuscript received'),
      (new.id,'initial_assessment','Initial assessment'),
      (new.id,'editing','Editing and development'),
      (new.id,'design','Cover and interior design'),
      (new.id,'proofreading','Proofreading and corrections'),
      (new.id,'author_approval','Author final approval'),
      (new.id,'production','Production and release preparation')
    on conflict (book_id,milestone_key) do nothing;
  end if;
  return new;
end;
$$;

revoke all on function public.seed_orvania_project_milestones() from public,anon,authenticated;
drop trigger if exists on_orvania_book_seed_milestones on public.books;
create trigger on_orvania_book_seed_milestones
after insert on public.books
for each row execute function public.seed_orvania_project_milestones();

commit;

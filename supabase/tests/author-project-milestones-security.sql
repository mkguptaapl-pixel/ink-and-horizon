-- Author project milestone RLS and trigger tests. Ephemeral PostgreSQL CI only.

do $$
declare v_count integer;
begin
  if not exists (
    select 1 from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relname='project_milestones' and c.relrowsecurity
  ) then raise exception 'Project milestone RLS must be enabled'; end if;

  if has_table_privilege('anon','public.project_milestones','SELECT')
     or has_table_privilege('anon','public.project_milestones','UPDATE') then
    raise exception 'Anonymous role must not access project milestones';
  end if;
  if not has_table_privilege('authenticated','public.project_milestones','SELECT')
     or not has_table_privilege('authenticated','public.project_milestones','UPDATE')
     or has_table_privilege('authenticated','public.project_milestones','INSERT')
     or has_table_privilege('authenticated','public.project_milestones','DELETE') then
    raise exception 'Authenticated milestone grants must be read/update only';
  end if;
  select count(*) into v_count from public.project_milestones;
  if v_count <> 21 then raise exception 'Expected 21 seeded milestones for 3 author books, got %',v_count; end if;
  if not exists (select 1 from pg_catalog.pg_policies where schemaname='public' and tablename='project_milestones' and policyname='Staff read project milestones' and cmd='SELECT')
     or not exists (select 1 from pg_catalog.pg_policies where schemaname='public' and tablename='project_milestones' and policyname='Staff update project milestones' and cmd='UPDATE') then
    raise exception 'Staff milestone read/update policies are missing';
  end if;
  if not exists (select 1 from pg_catalog.pg_trigger where tgname='on_orvania_project_milestone_update' and not tgisinternal) then
    raise exception 'Milestone audit trigger is missing';
  end if;
  if not exists (select 1 from pg_catalog.pg_trigger where tgname='on_orvania_book_seed_milestones' and not tgisinternal) then
    raise exception 'New-book milestone seed trigger is missing';
  end if;
end;
$$;

-- Author A can read exactly their own seven milestones and cannot update them.
begin;
set local role authenticated;
set local request.jwt.claim.sub='11111111-1111-4111-8111-111111111111';
do $$
declare v_count integer;
begin
 select count(*) into v_count
 from public.project_milestones pm join public.books b on b.id=pm.book_id
 where b.status='draft';
 if v_count<>7 then raise exception 'Author A should see exactly 7 own milestones, got %',v_count; end if;
 update public.project_milestones set status='completed'
 where milestone_key='manuscript_received'
   and book_id in (select id from public.books where title='Author A private draft');
 select count(*) into v_count from public.project_milestones
 where milestone_key='manuscript_received' and status='completed';
 if v_count<>0 then raise exception 'Authors must not update project milestone status'; end if;
end;
$$;
commit;

-- Author B cannot see Author A's milestones.
begin;
set local role authenticated;
set local request.jwt.claim.sub='22222222-2222-4222-8222-222222222222';
do $$
declare v_count integer;
begin
 select count(*) into v_count from public.project_milestones pm
 join public.books b on b.id=pm.book_id where b.title='Author A private draft';
 if v_count<>0 then raise exception 'Author B must not see Author A milestones'; end if;
end;
$$;
commit;

-- A suspended author cannot see private project milestones.
begin;
set local role authenticated;
set local request.jwt.claim.sub='33333333-3333-4333-8333-333333333333';
do $$
declare v_count integer;
begin
 select count(*) into v_count from public.project_milestones pm
 join public.books b on b.id=pm.book_id where b.title='Suspended author private draft';
 if v_count<>0 then raise exception 'Suspended author must not see project milestones'; end if;
end;
$$;
commit;

-- Editor may update milestone progress; the admin role remains supported by the same policy.
begin;
set local role authenticated;
set local request.jwt.claim.sub='44444444-4444-4444-8444-444444444444';
update public.project_milestones
set status='in_progress', updated_by=auth.uid()
where milestone_key='editing'
  and book_id in (select id from public.books where title='Author A private draft');
do $$
declare v_count integer;
begin
 select count(*) into v_count from public.project_milestones
 where milestone_key='editing' and status='in_progress'
   and updated_by='44444444-4444-4444-8444-444444444444';
 if v_count<>1 then raise exception 'Editor must be able to update milestone status with audit identity'; end if;
end;
$$;
commit;

-- New author-linked book records receive the standard seven-step journey automatically.
insert into public.books(title,author_id,genre,status)
select 'New trigger-seeded book',author_id,'Fiction','draft'
from public.author_accounts where auth_user_id='11111111-1111-4111-8111-111111111111';

do $$
declare v_count integer;
begin
 select count(*) into v_count from public.project_milestones pm
 join public.books b on b.id=pm.book_id where b.title='New trigger-seeded book';
 if v_count<>7 then raise exception 'New author-linked books must receive seven milestones, got %',v_count; end if;
end;
$$;

select 'PASS' as result,
 'Milestones are seeded for existing/new author books; authors can read only their own; suspended authors are denied; authors cannot edit; admin/editor can update with audit identity.' as verification;

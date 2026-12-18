-- Admin-only author-account status management and audit checks. Ephemeral PostgreSQL CI only.

do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='author_accounts'
      and column_name='account_status_updated_by' and data_type='uuid'
  ) or not exists (
    select 1 from information_schema.columns
    where table_schema='public' and table_name='author_accounts'
      and column_name='account_status_updated_at' and data_type='timestamp with time zone'
  ) then
    raise exception 'Author account status audit columns are missing';
  end if;
  if not exists (select 1 from pg_catalog.pg_trigger where tgname='on_orvania_author_account_status_update' and not tgisinternal) then
    raise exception 'Author account status audit trigger is missing';
  end if;
end;
$$;

-- Admin can suspend/reactivate and the database stamps the authenticated actor.
begin;
set local role authenticated;
set local request.jwt.claim.sub='55555555-5555-4555-8555-555555555555';
update public.author_accounts
set account_status='suspended'
where auth_user_id='22222222-2222-4222-8222-222222222222';
reset role;
do $$
declare v_count integer;
begin
 select count(*) into v_count from public.author_accounts
 where auth_user_id='22222222-2222-4222-8222-222222222222'
   and account_status='suspended'
   and account_status_updated_by='55555555-5555-4555-8555-555555555555'
   and account_status_updated_at is not null;
 if v_count<>1 then raise exception 'Admin status update must be recorded with actor and timestamp'; end if;
end;
$$;
rollback;

-- Editor cannot change author account status.
begin;
set local role authenticated;
set local request.jwt.claim.sub='44444444-4444-4444-8444-444444444444';
update public.author_accounts
set account_status='suspended'
where auth_user_id='22222222-2222-4222-8222-222222222222';
reset role;
do $$
declare v_count integer;
begin
 select count(*) into v_count from public.author_accounts
 where auth_user_id='22222222-2222-4222-8222-222222222222'
   and account_status='active';
 if v_count<>1 then raise exception 'Editor must not suspend author accounts'; end if;
end;
$$;
rollback;

-- Authors cannot change their own account status.
begin;
set local role authenticated;
set local request.jwt.claim.sub='11111111-1111-4111-8111-111111111111';
update public.author_accounts set account_status='suspended'
where auth_user_id='11111111-1111-4111-8111-111111111111';
reset role;
do $$
declare v_count integer;
begin
 select count(*) into v_count from public.author_accounts
 where auth_user_id='11111111-1111-4111-8111-111111111111'
   and account_status='active';
 if v_count<>1 then raise exception 'Authors must not change their own account status'; end if;
end;
$$;
rollback;

select 'PASS' as result,
 'Admin can update author status with audit identity; Editor and Author roles cannot change account status.' as verification;

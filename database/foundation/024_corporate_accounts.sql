-- B1.3s: property-scoped corporate payers and conservative operational credit exposure.
begin;
create table hotel_private.corporate_accounts(
 id uuid primary key,company_id uuid not null,property_id uuid not null,
 code text not null check(code ~ '^[A-Z0-9_-]{1,32}$'),
 name text not null check(length(btrim(name)) between 1 and 160),
 currency text not null,credit_limit_minor bigint not null check(credit_limit_minor between 0 and 560000000000),
 credit_version bigint not null default 0,
 created_by uuid not null,created_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,id),unique(company_id,property_id,code),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
create table hotel_private.group_corporate_payers(
 group_id uuid primary key,company_id uuid not null,property_id uuid not null,account_id uuid not null,
 assigned_by uuid not null,assigned_at timestamptz not null default clock_timestamp(),
 foreign key(company_id,property_id,group_id) references hotel_private.reservation_groups(company_id,property_id,id),
 foreign key(company_id,property_id,account_id) references hotel_private.corporate_accounts(company_id,property_id,id)
);
create index group_payer_account_idx on hotel_private.group_corporate_payers(company_id,property_id,account_id);
alter table hotel_private.corporate_accounts enable row level security;
alter table hotel_private.group_corporate_payers enable row level security;
revoke all on hotel_private.corporate_accounts,hotel_private.group_corporate_payers from public,anon,authenticated;
-- No netting between reservations, and cancelled reservations remain charged until an explicit cancellation accounting policy exists.
create function hotel_private.corporate_exposure(c uuid,p uuid,acct uuid)
returns numeric language sql stable security invoker set search_path='' as $$
 select coalesce(sum(greatest(q.total_minor-coalesce(s.net,0),0)),0)
 from hotel_private.group_corporate_payers a
 join hotel_private.reservation_group_members m on m.group_id=a.group_id and m.company_id=a.company_id and m.property_id=a.property_id
 join hotel_private.reservation_prices q on q.reservation_id=m.reservation_id
 cross join lateral(select sum(case when e.kind='receipt' then e.amount_minor else -e.amount_minor end) as net
 from hotel_private.reservation_settlement_entries e where e.reservation_id=m.reservation_id and e.company_id=c and e.property_id=p) s
 where a.company_id=c and a.property_id=p and a.account_id=acct
$$;
revoke all on function hotel_private.corporate_exposure(uuid,uuid,uuid) from public,anon,authenticated;
create function hotel_private.create_corporate_account(c uuid,p uuid,acct uuid,account_code text,account_name text,credit_limit bigint)
returns uuid language plpgsql security definer set search_path='' as $$
declare prior hotel_private.corporate_accounts%rowtype; curr text; clean text:=btrim(account_name);
begin
 if not hotel_private.can_record_settlement(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if acct is null or account_code is null or account_code !~ '^[A-Z0-9_-]{1,32}$' or clean is null or length(clean) not between 1 and 160 or credit_limit is null or credit_limit not between 0 and 560000000000 then raise exception 'invalid_account' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('corporate-account:'||acct::text,0));
 select * into prior from hotel_private.corporate_accounts v where v.id=acct;
 if found then
 if prior.company_id<>c or prior.property_id<>p or prior.code<>account_code or prior.name<>clean or prior.credit_limit_minor<>credit_limit or prior.created_by<>auth.uid() then raise exception 'idempotency_conflict' using errcode='22023'; end if;
 return acct;
 end if;
 select pr.currency into curr from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 insert into hotel_private.corporate_accounts(id,company_id,property_id,code,name,currency,credit_limit_minor,created_by) values(acct,c,p,account_code,clean,curr,credit_limit,auth.uid());
 return acct;
end $$;
create function hotel_private.assign_group_corporate_payer(c uuid,p uuid,g uuid,acct uuid)
returns boolean language plpgsql security definer set search_path='' as $$
declare x hotel_private.reservation_groups%rowtype; prior uuid; account hotel_private.corporate_accounts%rowtype; exposure numeric;
begin
 if not hotel_private.can_record_settlement(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if g is null or acct is null then raise exception 'invalid_payer' using errcode='22023'; end if;
 select * into x from hotel_private.reservation_groups v where v.company_id=c and v.property_id=p and v.id=g for update;
 if not found or x.channel<>'corporate' then raise exception 'group_unavailable' using errcode='22023'; end if;
 select v.account_id into prior from hotel_private.group_corporate_payers v where v.group_id=g;
 if found then
 if prior<>acct then raise exception 'payer_already_assigned' using errcode='22023'; end if;
 return true;
 end if;
 perform 1 from hotel_private.reservations r join hotel_private.reservation_group_members m on m.reservation_id=r.id where m.group_id=g order by r.id for update of r;
 if exists(select 1 from hotel_private.reservation_group_members m join hotel_private.reservations r on r.id=m.reservation_id where m.group_id=g and r.status<>'confirmed') then raise exception 'group_requires_review' using errcode='22023'; end if;
 select * into account from hotel_private.corporate_accounts v where v.company_id=c and v.property_id=p and v.id=acct for update;
 if not found or account.currency<>x.currency then raise exception 'account_unavailable' using errcode='22023'; end if;
 insert into hotel_private.group_corporate_payers(company_id,property_id,group_id,account_id,assigned_by) values(c,p,g,acct,auth.uid());
 update hotel_private.corporate_accounts a set credit_version=a.credit_version+1 where a.id=acct;
 exposure:=hotel_private.corporate_exposure(c,p,acct);
 if exposure>account.credit_limit_minor then raise exception 'corporate_credit_exceeded' using errcode='22023'; end if;
 return true;
end $$;
-- All price updates and settlement writes on assigned reservations serialize against the same account row.
-- AFTER triggers see the new authoritative amount. A failure rolls back the full reservation/group operation.
create function hotel_private.guard_corporate_credit()
returns trigger language plpgsql security definer set search_path='' as $$
declare account hotel_private.corporate_accounts%rowtype;
begin
 select a.* into account from hotel_private.reservation_group_members m
 join hotel_private.group_corporate_payers v on v.group_id=m.group_id
 join hotel_private.corporate_accounts a on a.id=v.account_id and a.company_id=v.company_id and a.property_id=v.property_id
 where m.reservation_id=new.reservation_id and m.company_id=new.company_id and m.property_id=new.property_id for update of a;
 if not found then return new; end if;
 update hotel_private.corporate_accounts a set credit_version=a.credit_version+1 where a.id=account.id;
 if new.currency<>account.currency or hotel_private.corporate_exposure(account.company_id,account.property_id,account.id)>account.credit_limit_minor then raise exception 'corporate_credit_exceeded' using errcode='22023'; end if;
 return new;
end $$;
revoke all on function hotel_private.guard_corporate_credit() from public,anon,authenticated;
create trigger guard_corporate_reprice after update of total_minor,currency on hotel_private.reservation_prices for each row execute function hotel_private.guard_corporate_credit();
create trigger guard_corporate_settlement after insert on hotel_private.reservation_settlement_entries for each row execute function hotel_private.guard_corporate_credit();
create function hotel_private.corporate_account_register(c uuid,p uuid)
returns table(account_id uuid,code text,name text,currency text,credit_limit_minor bigint,exposure_minor numeric,available_minor numeric)
language plpgsql stable security definer set search_path='' as $$
begin
 if not hotel_private.can_record_settlement(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 return query select a.id,a.code,a.name,a.currency,a.credit_limit_minor,s.exposure,greatest(a.credit_limit_minor-s.exposure,0)
 from hotel_private.corporate_accounts a cross join lateral(select hotel_private.corporate_exposure(c,p,a.id) as exposure) s
 where a.company_id=c and a.property_id=p order by a.code,a.id limit 100;
end $$;
create function hotel_private.group_payer_summary(c uuid,p uuid,g uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if not hotel_private.can_record_settlement(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 select jsonb_build_object('groupId',x.id,'payerType',case when v.account_id is null then 'unassigned' else 'corporate' end,'accountId',a.id,'accountName',a.name,'currency',x.currency)
 into result from hotel_private.reservation_groups x left join hotel_private.group_corporate_payers v on v.group_id=x.id left join hotel_private.corporate_accounts a on a.id=v.account_id
 where x.company_id=c and x.property_id=p and x.id=g;
 return result;
end $$;
revoke all on function hotel_private.create_corporate_account(uuid,uuid,uuid,text,text,bigint),hotel_private.assign_group_corporate_payer(uuid,uuid,uuid,uuid),hotel_private.corporate_account_register(uuid,uuid),hotel_private.group_payer_summary(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.create_corporate_account(uuid,uuid,uuid,text,text,bigint),hotel_private.assign_group_corporate_payer(uuid,uuid,uuid,uuid),hotel_private.corporate_account_register(uuid,uuid),hotel_private.group_payer_summary(uuid,uuid,uuid) to authenticated;
create function public.hotel_create_corporate_account(c uuid,p uuid,acct uuid,account_code text,account_name text,credit_limit bigint) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.create_corporate_account(c,p,acct,account_code,account_name,credit_limit) $$;
create function public.hotel_assign_group_corporate_payer(c uuid,p uuid,g uuid,acct uuid) returns boolean language sql security invoker set search_path='' as $$ select hotel_private.assign_group_corporate_payer(c,p,g,acct) $$;
create function public.hotel_corporate_account_register(c uuid,p uuid) returns table(account_id uuid,code text,name text,currency text,credit_limit_minor bigint,exposure_minor numeric,available_minor numeric) language sql stable security invoker set search_path='' as $$ select * from hotel_private.corporate_account_register(c,p) $$;
create function public.hotel_group_payer_summary(c uuid,p uuid,g uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.group_payer_summary(c,p,g) $$;
revoke all on function public.hotel_create_corporate_account(uuid,uuid,uuid,text,text,bigint),public.hotel_assign_group_corporate_payer(uuid,uuid,uuid,uuid),public.hotel_corporate_account_register(uuid,uuid),public.hotel_group_payer_summary(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_create_corporate_account(uuid,uuid,uuid,text,text,bigint),public.hotel_assign_group_corporate_payer(uuid,uuid,uuid,uuid),public.hotel_corporate_account_register(uuid,uuid),public.hotel_group_payer_summary(uuid,uuid,uuid) to authenticated;
commit;

begin;

-- Property-scoped account register and immutable movement ledger.
-- Existing cashbook rows are linked only when an explicit payment route is configured.
create table hotel_private.finance_accounts(
 id uuid primary key,
 company_id uuid not null,
 property_id uuid not null,
 code text not null check(code ~ '^[A-Z0-9_-]{1,32}$'),
 name text not null check(length(btrim(name)) between 1 and 120),
 account_type text not null check(account_type in ('cash_drawer','cash_safe','petty_cash','bank','card_clearing','wallet_clearing')),
 currency text not null,
 custodian_id uuid,
 active boolean not null default true,
 created_by uuid not null,
 created_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,id),
 unique(company_id,property_id,code),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 foreign key(custodian_id) references auth.users(id)
);
create index finance_accounts_property_idx on hotel_private.finance_accounts(company_id,property_id,currency,account_type);

create table hotel_private.finance_transfers(
 id uuid primary key,
 company_id uuid not null,
 property_id uuid not null,
 from_account_id uuid not null,
 to_account_id uuid not null,
 currency text not null,
 amount_minor bigint not null check(amount_minor between 1 and 28000000000),
 fee_minor bigint not null default 0 check(fee_minor between 0 and 28000000000),
 reference text not null check(reference ~ '^[A-Za-z0-9_.:-]{1,120}$'),
 created_by uuid not null,
 created_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,id),
 unique(company_id,property_id,reference),
 foreign key(company_id,property_id,from_account_id) references hotel_private.finance_accounts(company_id,property_id,id),
 foreign key(company_id,property_id,to_account_id) references hotel_private.finance_accounts(company_id,property_id,id),
 check(from_account_id<>to_account_id)
);
create index finance_transfers_property_date_idx on hotel_private.finance_transfers(company_id,property_id,created_at desc);

create table hotel_private.finance_account_movements(
 id uuid primary key,
 company_id uuid not null,
 property_id uuid not null,
 account_id uuid not null,
 transfer_id uuid,
 movement_kind text not null check(movement_kind in ('opening','operational_receipt','operational_refund','operational_expense','petty_cash_expense','reversal','transfer_in','transfer_out','transfer_fee')),
 direction text not null check(direction in ('in','out')),
 amount_minor bigint not null check(amount_minor between 1 and 28000000000),
 source_kind text not null check(length(source_kind) between 1 and 60),
 source_id uuid not null,
 reference text not null check(length(reference) between 1 and 120),
 occurred_at timestamptz not null,
 recorded_by uuid not null,
 recorded_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,account_id,source_kind,source_id,movement_kind),
 foreign key(company_id,property_id,account_id) references hotel_private.finance_accounts(company_id,property_id,id),
 foreign key(company_id,property_id,transfer_id) references hotel_private.finance_transfers(company_id,property_id,id),
 check((movement_kind in ('transfer_in','transfer_out','transfer_fee') and transfer_id is not null) or
       (movement_kind not in ('transfer_in','transfer_out','transfer_fee') and transfer_id is null))
);
create index finance_account_movements_balance_idx on hotel_private.finance_account_movements(company_id,property_id,account_id,occurred_at,id);

create table hotel_private.finance_account_routes(
 id uuid primary key,
 company_id uuid not null,
 property_id uuid not null,
 currency text not null,
 method text not null check(method in ('cash','bankTransfer','externalCard')),
 actor_id uuid,
 account_id uuid not null,
 created_by uuid not null,
 created_at timestamptz not null default clock_timestamp(),
 foreign key(company_id,property_id,account_id) references hotel_private.finance_accounts(company_id,property_id,id)
);
create unique index finance_account_route_default_uq on hotel_private.finance_account_routes(company_id,property_id,currency,method) where actor_id is null;
create unique index finance_account_route_actor_uq on hotel_private.finance_account_routes(company_id,property_id,currency,method,actor_id) where actor_id is not null;

create table hotel_private.finance_fund_expenses(
 id uuid primary key,company_id uuid not null,property_id uuid not null,account_id uuid not null,
 category text not null check(category in ('cafe_supplier','electricity','water','operating_service','salary','worker_wages','room_supplies','maintenance','other')),
 description text not null check(length(btrim(description)) between 1 and 500),
 payee text not null check(length(btrim(payee)) between 1 and 120),
 amount_minor bigint not null check(amount_minor between 1 and 28000000000),
 currency text not null,reference text not null check(reference ~ '^[A-Za-z0-9_.:-]{1,120}
 company_id uuid not null,
 property_id uuid not null,
 actor_id uuid not null,
 request_id uuid not null,
 command jsonb not null,
 created_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,actor_id,request_id)
);

do $$declare rel text; begin
 foreach rel in array array['finance_accounts','finance_transfers','finance_account_movements','finance_account_routes','finance_fund_expenses','finance_fund_expense_voids','finance_control_requests'] loop
   execute format('alter table hotel_private.%I enable row level security',rel);
   execute format('revoke all on hotel_private.%I from public,anon,authenticated,service_role',rel);
 end loop;
 foreach rel in array array['finance_transfers','finance_account_movements','finance_fund_expenses','finance_fund_expense_voids','finance_control_requests'] loop
   execute format('create trigger immutable_finance before update or delete or truncate on hotel_private.%I for each statement execute function hotel_private.pi07_immutable()',rel);
 end loop;
end $$;

create function hotel_private.finance_route_account(c uuid,p uuid,cur text,payment_method text,actor uuid)
returns uuid
language sql stable security definer set search_path=''
as $$
 select r.account_id
 from hotel_private.finance_account_routes r
 join hotel_private.finance_accounts a on a.id=r.account_id and a.company_id=r.company_id and a.property_id=r.property_id
 where r.company_id=c and r.property_id=p and r.currency=cur and r.method=payment_method
   and (r.actor_id=actor or r.actor_id is null) and a.active and a.currency=cur
 order by (r.actor_id is not null) desc
 limit 1
$$;

create function hotel_private.post_operational_settlement_to_finance()
returns trigger
language plpgsql security definer set search_path=''
as $$
declare account uuid; original hotel_private.finance_account_movements%rowtype;
begin
 if new.reversal_of is not null then
   select * into original from hotel_private.finance_account_movements m
   where m.company_id=new.company_id and m.property_id=new.property_id
     and m.source_kind='settlement' and m.source_id=new.reversal_of
     and m.movement_kind in ('operational_receipt','operational_refund')
   limit 1;
   if found then
     insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
     values(new.id,new.company_id,new.property_id,original.account_id,'reversal',
       case when original.direction='in' then 'out' else 'in' end,
       original.amount_minor,'settlement_reversal',new.id,
       coalesce(nullif(new.external_reference,''),'settlement reversal'),new.recorded_at,new.recorded_by)
     on conflict do nothing;
   end if;
   return new;
 end if;
 account:=hotel_private.finance_route_account(new.company_id,new.property_id,new.currency,new.method,new.recorded_by);
 if account is not null then
   insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
   values(new.id,new.company_id,new.property_id,account,
     case when new.kind='receipt' then 'operational_receipt' else 'operational_refund' end,
     case when new.kind='receipt' then 'in' else 'out' end,
     new.amount_minor,'settlement',new.id,new.external_reference,new.recorded_at,new.recorded_by)
   on conflict do nothing;
 end if;
 return new;
end $$;

create function hotel_private.post_operational_cafe_receipt_to_finance()
returns trigger
language plpgsql security definer set search_path=''
as $$
declare account uuid; payment_method text;
begin
 payment_method:=case when new.method='terminal' then 'externalCard' else 'cash' end;
 account:=hotel_private.finance_route_account(new.company_id,new.property_id,new.currency,payment_method,new.recorded_by);
 if account is not null then
   insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
   values(new.id,new.company_id,new.property_id,account,'operational_receipt','in',new.amount_minor,'cafe_receipt',new.id,new.reference,new.recorded_at,new.recorded_by)
   on conflict do nothing;
 end if;
 return new;
end $$;

create function hotel_private.post_operational_expense_to_finance()
returns trigger
language plpgsql security definer set search_path=''
as $$
declare account uuid;
begin
 account:=hotel_private.finance_route_account(new.company_id,new.property_id,new.currency,new.method,case when new.cashier_shift_id is not null then new.actor else null end);
 if account is not null then
   insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
   values(new.id,new.company_id,new.property_id,account,'operational_expense','out',new.amount_minor,'operating_expense',new.id,new.reference,new.recorded_at,new.actor)
   on conflict do nothing;
 end if;
 return new;
end $$;

create function hotel_private.reverse_voided_operational_expense_in_finance()
returns trigger
language plpgsql security definer set search_path=''
as $$
declare original hotel_private.finance_account_movements%rowtype; expense hotel_private.operating_expenses%rowtype;
begin
 select * into expense from hotel_private.operating_expenses e where e.id=new.expense_id;
 if not found then return new; end if;
 select * into original from hotel_private.finance_account_movements m
 where m.company_id=expense.company_id and m.property_id=expense.property_id
   and m.source_kind='operating_expense' and m.source_id=expense.id
   and m.movement_kind='operational_expense';
 if found then
   insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
   values(new.id,expense.company_id,expense.property_id,original.account_id,'reversal',
     'in',original.amount_minor,'expense_void',new.id,
     'void:'||expense.reference,new.voided_at,new.actor)
   on conflict do nothing;
 end if;
 return new;
end $$;

create trigger finance_post_settlement after insert on hotel_private.reservation_settlement_entries
for each row execute function hotel_private.post_operational_settlement_to_finance();
create trigger finance_post_cafe_receipt after insert on hotel_private.cafe_receipts
for each row execute function hotel_private.post_operational_cafe_receipt_to_finance();
create trigger finance_post_operating_expense after insert on hotel_private.operating_expenses
for each row execute function hotel_private.post_operational_expense_to_finance();
create trigger finance_reverse_expense_void after insert on hotel_private.operating_expense_voids
for each row execute function hotel_private.reverse_voided_operational_expense_in_finance();

create function hotel_private.finance_control(c uuid,p uuid,d jsonb)
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare
 actor uuid:=auth.uid();
 op text:=d->>'op';
 req uuid;
 prior jsonb;
 cur text;
 account_id uuid;
 account_code text;
 account_name text;
 account_type text;
 custodian uuid;
 opening bigint;
 method text;
 route_actor uuid;
 source_id uuid;
 destination_id uuid;
 source_account hotel_private.finance_accounts%rowtype;
 destination_account hotel_private.finance_accounts%rowtype;
 current_balance numeric;
 amount bigint;
 fee bigint;
 ref text;
 result jsonb;
 fund hotel_private.finance_fund_expenses%rowtype;
 fund_account_id uuid;
 reason text;
begin
 if not hotel_private.branch_session(c,p,null) or not hotel_private.operational_finance_manager(c,p) then
   raise exception 'scope_forbidden' using errcode='42501';
 end if;
 select pr.currency into strict cur from public.hotel_properties pr
 where pr.company_id=c and pr.id=p and pr.active;

 if op in ('read','accountsRead') then
   return jsonb_build_object(
     'currency',cur,
     'accounts',coalesce((select jsonb_agg(jsonb_build_object(
       'id',a.id,'code',a.code,'name',a.name,'accountType',a.account_type,
       'currency',a.currency,'custodianId',a.custodian_id,'active',a.active,
       'openingMinor',coalesce((select sum(m.amount_minor) from hotel_private.finance_account_movements m where m.account_id=a.id and m.movement_kind='opening'),0),
       'balanceMinor',coalesce((select sum(case when m.direction='in' then m.amount_minor else -m.amount_minor end) from hotel_private.finance_account_movements m where m.account_id=a.id),0)
     ) order by a.account_type,a.code) from hotel_private.finance_accounts a
       where a.company_id=c and a.property_id=p and a.currency=cur),'[]'::jsonb),
     'routes',coalesce((select jsonb_agg(jsonb_build_object(
       'id',r.id,'method',r.method,'actorId',r.actor_id,'accountId',r.account_id,
       'accountName',a.name,'accountType',a.account_type
     ) order by r.method,r.actor_id nulls first) from hotel_private.finance_account_routes r
       join hotel_private.finance_accounts a on a.id=r.account_id
       where r.company_id=c and r.property_id=p and r.currency=cur),'[]'::jsonb),
     'transfers',coalesce((select jsonb_agg(to_jsonb(q) order by q.created_at desc) from (
       select t.id,t.from_account_id as "fromAccountId",fa.name as "fromAccountName",
         t.to_account_id as "toAccountId",ta.name as "toAccountName",
         t.amount_minor as "amountMinor",t.fee_minor as "feeMinor",t.currency,
         t.reference,t.created_at as "createdAt"
       from hotel_private.finance_transfers t
       join hotel_private.finance_accounts fa on fa.id=t.from_account_id
       join hotel_private.finance_accounts ta on ta.id=t.to_account_id
       where t.company_id=c and t.property_id=p order by t.created_at desc limit 100
     ) q),'[]'::jsonb),
     'fundExpenses',coalesce((select jsonb_agg(to_jsonb(q) order by q.occurred_at desc) from (
       select e.id,e.account_id as "accountId",a.name as "accountName",e.category,e.description,e.payee,
         e.amount_minor as "amountMinor",e.currency,e.reference,e.occurred_at as "occurredAt",v.reason as "voidReason"
       from hotel_private.finance_fund_expenses e
       join hotel_private.finance_accounts a on a.id=e.account_id
       left join hotel_private.finance_fund_expense_voids v on v.expense_id=e.id
       where e.company_id=c and e.property_id=p and e.currency=cur
       order by e.occurred_at desc limit 100
     ) q),'[]'::jsonb),
     'unassigned',jsonb_build_object(
       'count',coalesce((select count(*) from hotel_private.operational_money_rows m
         where m.company_id=c and m.property_id=p and m.currency=cur and not exists(
           select 1 from hotel_private.finance_account_movements x where x.source_id=m.id and
             ((m.kind in ('room_receipt','room_refund') and x.source_kind='settlement')
              or (m.kind='cafe_receipt' and x.source_kind='cafe_receipt')
              or (m.kind='expense' and x.source_kind='operating_expense'))
         )),0),
       'amountMinor',coalesce((select sum(m.amount_minor) from hotel_private.operational_money_rows m
         where m.company_id=c and m.property_id=p and m.currency=cur and not exists(
           select 1 from hotel_private.finance_account_movements x where x.source_id=m.id and
             ((m.kind in ('room_receipt','room_refund') and x.source_kind='settlement')
              or (m.kind='cafe_receipt' and x.source_kind='cafe_receipt')
              or (m.kind='expense' and x.source_kind='operating_expense'))
         )),0)
     )
   );
 end if;

 req:=nullif(d->>'requestId','')::uuid;
 if req is null then raise exception 'invalid_request' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('finance-control:'||c::text||':'||p::text||':'||actor::text||':'||req::text,0));
 select r.command into prior from hotel_private.finance_control_requests r
 where r.company_id=c and r.property_id=p and r.actor_id=actor and r.request_id=req;
 if found then
   if prior is distinct from d then raise exception 'idempotency_conflict' using errcode='22023'; end if;
   return jsonb_build_object('ok',true,'id',req);
 end if;

 if op='createAccount' then
   account_code:=d->>'code'; account_name:=btrim(d->>'name'); account_type:=d->>'accountType';
   opening:=coalesce(nullif(d->>'openingMinor','')::bigint,0);
   custodian:=nullif(d->>'custodianId','')::uuid;
   if req is null or account_code !~ '^[A-Z0-9_-]{1,32}$'
      or account_name is null or length(account_name) not between 1 and 120
      or account_type not in ('cash_drawer','cash_safe','petty_cash','bank','card_clearing','wallet_clearing')
      or opening not between 0 and 28000000000
      or (account_type='cash_drawer' and custodian is null) then
     raise exception 'invalid_account' using errcode='22023';
   end if;
   if exists(select 1 from hotel_private.finance_accounts a where a.company_id=c and a.property_id=p and a.code=account_code) then
     raise exception 'account_code_conflict' using errcode='22023';
   end if;
   insert into hotel_private.finance_accounts(id,company_id,property_id,code,name,account_type,currency,custodian_id,created_by)
   values(req,c,p,account_code,account_name,account_type,cur,custodian,actor);
   if opening>0 then
     insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
     values(gen_random_uuid(),c,p,req,'opening','in',opening,'account_opening',req,'opening balance',clock_timestamp(),actor);
   end if;

 elsif op='setRoute' then
   method:=d->>'method'; account_id:=(d->>'accountId')::uuid;
   route_actor:=nullif(d->>'actorId','')::uuid;
   select * into strict source_account from hotel_private.finance_accounts a
   where a.company_id=c and a.property_id=p and a.id=account_id and a.currency=cur and a.active;
   if method not in ('cash','bankTransfer','externalCard')
      or (method='cash' and ((route_actor is null and source_account.account_type<>'cash_safe')
            or (route_actor is not null and (source_account.account_type<>'cash_drawer' or source_account.custodian_id<>route_actor))))
      or (method='bankTransfer' and (route_actor is not null or source_account.account_type<>'bank'))
      or (method='externalCard' and (route_actor is not null or source_account.account_type<>'card_clearing')) then
     raise exception 'incompatible_account_route' using errcode='22023';
   end if;
   if exists(select 1 from hotel_private.finance_account_routes r where r.company_id=c and r.property_id=p
       and r.currency=cur and r.method=method and r.actor_id is not distinct from route_actor
       and r.account_id<>account_id) then
     raise exception 'route_already_configured' using errcode='22023';
   end if;
   insert into hotel_private.finance_account_routes(id,company_id,property_id,currency,method,actor_id,account_id,created_by)
   values(req,c,p,cur,method,route_actor,account_id,actor)
   on conflict do nothing;

 elsif op='transfer' then
   source_id:=(d->>'fromAccountId')::uuid;
   destination_id:=(d->>'toAccountId')::uuid;
   amount:=(d->>'amountMinor')::bigint;
   fee:=coalesce(nullif(d->>'feeMinor','')::bigint,0);
   ref:=btrim(d->>'reference');
   if source_id=destination_id or amount not between 1 and 28000000000
      or fee not between 0 and 28000000000 or ref is null
      or ref !~ '^[A-Za-z0-9_.:-]{1,120}$' then
     raise exception 'invalid_transfer' using errcode='22023';
   end if;
   perform 1 from hotel_private.finance_accounts a
   where a.company_id=c and a.property_id=p and a.id in (source_id,destination_id)
   order by a.id for update;
   select * into strict source_account from hotel_private.finance_accounts a
   where a.company_id=c and a.property_id=p and a.id=source_id and a.active and a.currency=cur;
   select * into strict destination_account from hotel_private.finance_accounts a
   where a.company_id=c and a.property_id=p and a.id=destination_id and a.active and a.currency=cur;
   select coalesce(sum(case when m.direction='in' then m.amount_minor else -m.amount_minor end),0)
     into current_balance from hotel_private.finance_account_movements m
     where m.company_id=c and m.property_id=p and m.account_id=source_id;
   if current_balance<amount+fee then raise exception 'insufficient_funds' using errcode='22023'; end if;
   if fee>0 and source_account.account_type<>'bank' then
     raise exception 'transfer_fee_requires_bank_account' using errcode='22023';
   end if;
   insert into hotel_private.finance_transfers(id,company_id,property_id,from_account_id,to_account_id,currency,amount_minor,fee_minor,reference,created_by)
   values(req,c,p,source_id,destination_id,cur,amount,fee,ref,actor);
   insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,transfer_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
   values
     (gen_random_uuid(),c,p,source_id,req,'transfer_out','out',amount,'transfer',req,ref,clock_timestamp(),actor),
     (gen_random_uuid(),c,p,destination_id,req,'transfer_in','in',amount,'transfer',req,ref,clock_timestamp(),actor);
   if fee>0 then
     insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,transfer_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
     values(gen_random_uuid(),c,p,source_id,req,'transfer_fee','out',fee,'transfer',req,'bank-fee:'||ref,clock_timestamp(),actor);
   end if;

 elsif op='fundExpense' then
   fund_account_id:=(d->>'accountId')::uuid;
   amount:=(d->>'amountMinor')::bigint;
   ref:=btrim(d->>'reference');
   select * into strict source_account from hotel_private.finance_accounts a
   where a.company_id=c and a.property_id=p and a.id=fund_account_id
     and a.currency=cur and a.account_type='petty_cash' and a.active for update;
   if amount not between 1 and 28000000000 or ref is null
      or ref !~ '^[A-Za-z0-9_.:-]{1,120}

 insert into hotel_private.finance_control_requests(company_id,property_id,actor_id,request_id,command)
 values(c,p,actor,req,d);
 return jsonb_build_object('ok',true,'id',req);
end $$;

create function public.hotel_finance_control(c uuid,p uuid,d jsonb)
returns jsonb language sql security invoker set search_path=''
as $$ select hotel_private.finance_control(c,p,d) $$;

-- Include separately recorded transfer fees in the same live operating report. Transfer principal
-- remains a balance-sheet movement and never enters this report's income/expense totals.
create or replace function hotel_private.operational_finance_report(c uuid,p uuid,d jsonb)
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare
 cur text; tz text; from_day date; to_day date; start_at timestamptz; end_at timestamptz; result jsonb;
begin
 if not hotel_private.branch_session(c,p,null) or not hotel_private.operational_finance_manager(c,p) then
   raise exception 'scope_forbidden' using errcode='42501';
 end if;
 if jsonb_typeof(d)<>'object' or coalesce(d->>'op','')<>'report'
   or coalesce(d->>'fromDate','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
   or coalesce(d->>'toDate','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
   raise exception 'invalid_report_range' using errcode='22023';
 end if;
 from_day:=(d->>'fromDate')::date; to_day:=(d->>'toDate')::date;
 if to_day<from_day or to_day-from_day>366 then raise exception 'invalid_report_range' using errcode='22023'; end if;
 select pr.currency,pr.time_zone into strict cur,tz from public.hotel_properties pr
 where pr.company_id=c and pr.id=p and pr.active;
 start_at:=from_day::timestamp at time zone tz; end_at:=(to_day+1)::timestamp at time zone tz;
 with rows as (
   select m.id,m.kind,m.method,m.amount_minor,m.currency,m.recorded_at,m.actor,m.reference
   from hotel_private.operational_money_rows m
   where m.company_id=c and m.property_id=p and m.currency=cur and m.recorded_at>=start_at and m.recorded_at<end_at
   union all
   select m.id,'expense'::text,'bankTransfer'::text,m.amount_minor,a.currency,m.occurred_at,m.recorded_by,
          ('bank-fee:'||t.reference)::text
   from hotel_private.finance_account_movements m
   join hotel_private.finance_accounts a on a.id=m.account_id
   join hotel_private.finance_transfers t on t.id=m.transfer_id
   where m.company_id=c and m.property_id=p and m.movement_kind='transfer_fee' and m.direction='out'
     and m.occurred_at>=start_at and m.occurred_at<end_at and a.currency=cur
   union all
   select e.id,'expense'::text,'cash'::text,e.amount_minor,e.currency,e.occurred_at,e.recorded_by,e.reference
   from hotel_private.finance_fund_expenses e
   where e.company_id=c and e.property_id=p and e.currency=cur
     and e.occurred_at>=start_at and e.occurred_at<end_at
     and not exists(select 1 from hotel_private.finance_fund_expense_voids v where v.expense_id=e.id)
 ),
 daily as (
   select (recorded_at at time zone tz)::date as local_day,
     coalesce(sum(amount_minor) filter(where kind in ('room_receipt','cafe_receipt')),0)::bigint as receipts_minor,
     coalesce(sum(amount_minor) filter(where kind='room_refund'),0)::bigint as refunds_minor,
     coalesce(sum(amount_minor) filter(where kind='expense'),0)::bigint as expenses_minor,
     count(*)::int as transaction_count
   from rows group by (recorded_at at time zone tz)::date
 ),
 methods as (
   select method,coalesce(sum(amount_minor) filter(where kind in ('room_receipt','cafe_receipt')),0)::bigint as receipts_minor,
     coalesce(sum(amount_minor) filter(where kind='room_refund'),0)::bigint as refunds_minor,
     coalesce(sum(amount_minor) filter(where kind='expense'),0)::bigint as expenses_minor
   from rows group by method
 ),
 categories as (
   select e.category,coalesce(sum(e.amount_minor),0)::bigint as amount_minor,count(*)::int as transaction_count
   from hotel_private.operating_expenses e
   where e.company_id=c and e.property_id=p and e.currency=cur and e.recorded_at>=start_at and e.recorded_at<end_at
     and not exists(select 1 from hotel_private.operating_expense_voids v where v.expense_id=e.id)
   group by e.category
   union all
   select e.category,coalesce(sum(e.amount_minor),0)::bigint,count(*)::int
   from hotel_private.finance_fund_expenses e
   where e.company_id=c and e.property_id=p and e.currency=cur and e.occurred_at>=start_at and e.occurred_at<end_at
     and not exists(select 1 from hotel_private.finance_fund_expense_voids v where v.expense_id=e.id)
   group by e.category
   union all
   select 'bank_fee',coalesce(sum(m.amount_minor),0)::bigint,count(*)::int
   from hotel_private.finance_account_movements m join hotel_private.finance_accounts a on a.id=m.account_id
   where m.company_id=c and m.property_id=p and a.currency=cur and m.movement_kind='transfer_fee' and m.direction='out'
     and m.occurred_at>=start_at and m.occurred_at<end_at
   having count(*)>0
 )
 select jsonb_build_object(
  'propertyId',p,'currency',cur,'timeZone',tz,'fromDate',from_day,'toDate',to_day,
  'totals',jsonb_build_object(
   'receiptsMinor',coalesce((select sum(receipts_minor) from daily),0),
   'refundsMinor',coalesce((select sum(refunds_minor) from daily),0),
   'expensesMinor',coalesce((select sum(expenses_minor) from daily),0),
   'netMovementMinor',coalesce((select sum(receipts_minor-refunds_minor-expenses_minor) from daily),0),
   'transactionCount',coalesce((select sum(transaction_count) from daily),0)),
  'daily',coalesce((select jsonb_agg(jsonb_build_object('date',local_day,'receiptsMinor',receipts_minor,'refundsMinor',refunds_minor,
    'expensesMinor',expenses_minor,'netMovementMinor',receipts_minor-refunds_minor-expenses_minor,'transactionCount',transaction_count) order by local_day) from daily),'[]'::jsonb),
  'paymentMethods',coalesce((select jsonb_agg(jsonb_build_object('method',method,'receiptsMinor',receipts_minor,'refundsMinor',refunds_minor,'expensesMinor',expenses_minor) order by method) from methods),'[]'::jsonb),
  'expenseCategories',coalesce((select jsonb_agg(jsonb_build_object('category',category,'amountMinor',amount_minor,'transactionCount',transaction_count) order by category) from categories),'[]'::jsonb),
  'generatedAt',clock_timestamp()
 ) into result;
 return result;
end $$;

revoke all on function hotel_private.finance_route_account(uuid,uuid,text,text,uuid),
  hotel_private.post_operational_settlement_to_finance(),
  hotel_private.post_operational_cafe_receipt_to_finance(),
  hotel_private.post_operational_expense_to_finance(),
  hotel_private.reverse_voided_operational_expense_in_finance(),
  hotel_private.finance_control(uuid,uuid,jsonb),
  hotel_private.operational_finance_report(uuid,uuid,jsonb),
  public.hotel_finance_control(uuid,uuid,jsonb)
from public,anon,authenticated,service_role;
grant execute on function hotel_private.finance_control(uuid,uuid,jsonb),public.hotel_finance_control(uuid,uuid,jsonb),
  hotel_private.operational_finance_report(uuid,uuid,jsonb),public.hotel_operational_finance_report(uuid,uuid,jsonb)
to authenticated;

commit;
),
 occurred_at timestamptz not null default clock_timestamp(),recorded_by uuid not null,
 unique(company_id,property_id,id),unique(company_id,property_id,reference),
 foreign key(company_id,property_id,account_id) references hotel_private.finance_accounts(company_id,property_id,id)
);
create index finance_fund_expenses_property_date_idx on hotel_private.finance_fund_expenses(company_id,property_id,occurred_at desc);
create table hotel_private.finance_fund_expense_voids(
 id uuid primary key,expense_id uuid not null unique references hotel_private.finance_fund_expenses(id),
 actor_id uuid not null,reason text not null check(length(btrim(reason)) between 1 and 500),
 voided_at timestamptz not null default clock_timestamp()
);

create table hotel_private.finance_control_requests(
 company_id uuid not null,
 property_id uuid not null,
 actor_id uuid not null,
 request_id uuid not null,
 command jsonb not null,
 created_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,actor_id,request_id)
);

do $$declare rel text; begin
 foreach rel in array array['finance_accounts','finance_transfers','finance_account_movements','finance_account_routes','finance_control_requests'] loop
   execute format('alter table hotel_private.%I enable row level security',rel);
   execute format('revoke all on hotel_private.%I from public,anon,authenticated,service_role',rel);
 end loop;
 foreach rel in array array['finance_transfers','finance_account_movements','finance_control_requests'] loop
   execute format('create trigger immutable_finance before update or delete or truncate on hotel_private.%I for each statement execute function hotel_private.pi07_immutable()',rel);
 end loop;
end $$;

create function hotel_private.finance_route_account(c uuid,p uuid,cur text,payment_method text,actor uuid)
returns uuid
language sql stable security definer set search_path=''
as $$
 select r.account_id
 from hotel_private.finance_account_routes r
 join hotel_private.finance_accounts a on a.id=r.account_id and a.company_id=r.company_id and a.property_id=r.property_id
 where r.company_id=c and r.property_id=p and r.currency=cur and r.method=payment_method
   and (r.actor_id=actor or r.actor_id is null) and a.active and a.currency=cur
 order by (r.actor_id is not null) desc
 limit 1
$$;

create function hotel_private.post_operational_settlement_to_finance()
returns trigger
language plpgsql security definer set search_path=''
as $$
declare account uuid; original hotel_private.finance_account_movements%rowtype;
begin
 if new.reversal_of is not null then
   select * into original from hotel_private.finance_account_movements m
   where m.company_id=new.company_id and m.property_id=new.property_id
     and m.source_kind='settlement' and m.source_id=new.reversal_of
     and m.movement_kind in ('operational_receipt','operational_refund')
   limit 1;
   if found then
     insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
     values(new.id,new.company_id,new.property_id,original.account_id,'reversal',
       case when original.direction='in' then 'out' else 'in' end,
       original.amount_minor,'settlement_reversal',new.id,
       coalesce(nullif(new.external_reference,''),'settlement reversal'),new.recorded_at,new.recorded_by)
     on conflict do nothing;
   end if;
   return new;
 end if;
 account:=hotel_private.finance_route_account(new.company_id,new.property_id,new.currency,new.method,new.recorded_by);
 if account is not null then
   insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
   values(new.id,new.company_id,new.property_id,account,
     case when new.kind='receipt' then 'operational_receipt' else 'operational_refund' end,
     case when new.kind='receipt' then 'in' else 'out' end,
     new.amount_minor,'settlement',new.id,new.external_reference,new.recorded_at,new.recorded_by)
   on conflict do nothing;
 end if;
 return new;
end $$;

create function hotel_private.post_operational_cafe_receipt_to_finance()
returns trigger
language plpgsql security definer set search_path=''
as $$
declare account uuid; payment_method text;
begin
 payment_method:=case when new.method='terminal' then 'externalCard' else 'cash' end;
 account:=hotel_private.finance_route_account(new.company_id,new.property_id,new.currency,payment_method,new.recorded_by);
 if account is not null then
   insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
   values(new.id,new.company_id,new.property_id,account,'operational_receipt','in',new.amount_minor,'cafe_receipt',new.id,new.reference,new.recorded_at,new.recorded_by)
   on conflict do nothing;
 end if;
 return new;
end $$;

create function hotel_private.post_operational_expense_to_finance()
returns trigger
language plpgsql security definer set search_path=''
as $$
declare account uuid;
begin
 account:=hotel_private.finance_route_account(new.company_id,new.property_id,new.currency,new.method,case when new.cashier_shift_id is not null then new.actor else null end);
 if account is not null then
   insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
   values(new.id,new.company_id,new.property_id,account,'operational_expense','out',new.amount_minor,'operating_expense',new.id,new.reference,new.recorded_at,new.actor)
   on conflict do nothing;
 end if;
 return new;
end $$;

create function hotel_private.reverse_voided_operational_expense_in_finance()
returns trigger
language plpgsql security definer set search_path=''
as $$
declare original hotel_private.finance_account_movements%rowtype; expense hotel_private.operating_expenses%rowtype;
begin
 select * into expense from hotel_private.operating_expenses e where e.id=new.expense_id;
 if not found then return new; end if;
 select * into original from hotel_private.finance_account_movements m
 where m.company_id=expense.company_id and m.property_id=expense.property_id
   and m.source_kind='operating_expense' and m.source_id=expense.id
   and m.movement_kind='operational_expense';
 if found then
   insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
   values(new.id,expense.company_id,expense.property_id,original.account_id,'reversal',
     'in',original.amount_minor,'expense_void',new.id,
     'void:'||expense.reference,new.voided_at,new.actor)
   on conflict do nothing;
 end if;
 return new;
end $$;

create trigger finance_post_settlement after insert on hotel_private.reservation_settlement_entries
for each row execute function hotel_private.post_operational_settlement_to_finance();
create trigger finance_post_cafe_receipt after insert on hotel_private.cafe_receipts
for each row execute function hotel_private.post_operational_cafe_receipt_to_finance();
create trigger finance_post_operating_expense after insert on hotel_private.operating_expenses
for each row execute function hotel_private.post_operational_expense_to_finance();
create trigger finance_reverse_expense_void after insert on hotel_private.operating_expense_voids
for each row execute function hotel_private.reverse_voided_operational_expense_in_finance();

create function hotel_private.finance_control(c uuid,p uuid,d jsonb)
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare
 actor uuid:=auth.uid();
 op text:=d->>'op';
 req uuid;
 prior jsonb;
 cur text;
 account_id uuid;
 account_code text;
 account_name text;
 account_type text;
 custodian uuid;
 opening bigint;
 method text;
 route_actor uuid;
 source_id uuid;
 destination_id uuid;
 source_account hotel_private.finance_accounts%rowtype;
 destination_account hotel_private.finance_accounts%rowtype;
 current_balance numeric;
 amount bigint;
 fee bigint;
 ref text;
 result jsonb;
begin
 if not hotel_private.branch_session(c,p,null) or not hotel_private.operational_finance_manager(c,p) then
   raise exception 'scope_forbidden' using errcode='42501';
 end if;
 select pr.currency into strict cur from public.hotel_properties pr
 where pr.company_id=c and pr.id=p and pr.active;

 if op in ('read','accountsRead') then
   return jsonb_build_object(
     'currency',cur,
     'accounts',coalesce((select jsonb_agg(jsonb_build_object(
       'id',a.id,'code',a.code,'name',a.name,'accountType',a.account_type,
       'currency',a.currency,'custodianId',a.custodian_id,'active',a.active,
       'openingMinor',coalesce((select sum(m.amount_minor) from hotel_private.finance_account_movements m where m.account_id=a.id and m.movement_kind='opening'),0),
       'balanceMinor',coalesce((select sum(case when m.direction='in' then m.amount_minor else -m.amount_minor end) from hotel_private.finance_account_movements m where m.account_id=a.id),0)
     ) order by a.account_type,a.code) from hotel_private.finance_accounts a
       where a.company_id=c and a.property_id=p and a.currency=cur),'[]'::jsonb),
     'routes',coalesce((select jsonb_agg(jsonb_build_object(
       'id',r.id,'method',r.method,'actorId',r.actor_id,'accountId',r.account_id,
       'accountName',a.name,'accountType',a.account_type
     ) order by r.method,r.actor_id nulls first) from hotel_private.finance_account_routes r
       join hotel_private.finance_accounts a on a.id=r.account_id
       where r.company_id=c and r.property_id=p and r.currency=cur),'[]'::jsonb),
     'transfers',coalesce((select jsonb_agg(to_jsonb(q) order by q.created_at desc) from (
       select t.id,t.from_account_id as "fromAccountId",fa.name as "fromAccountName",
         t.to_account_id as "toAccountId",ta.name as "toAccountName",
         t.amount_minor as "amountMinor",t.fee_minor as "feeMinor",t.currency,
         t.reference,t.created_at as "createdAt"
       from hotel_private.finance_transfers t
       join hotel_private.finance_accounts fa on fa.id=t.from_account_id
       join hotel_private.finance_accounts ta on ta.id=t.to_account_id
       where t.company_id=c and t.property_id=p order by t.created_at desc limit 100
     ) q),'[]'::jsonb),
     'unassigned',jsonb_build_object(
       'count',coalesce((select count(*) from hotel_private.operational_money_rows m
         where m.company_id=c and m.property_id=p and m.currency=cur and not exists(
           select 1 from hotel_private.finance_account_movements x where x.source_id=m.id and
             ((m.kind in ('room_receipt','room_refund') and x.source_kind='settlement')
              or (m.kind='cafe_receipt' and x.source_kind='cafe_receipt')
              or (m.kind='expense' and x.source_kind='operating_expense'))
         )),0),
       'amountMinor',coalesce((select sum(m.amount_minor) from hotel_private.operational_money_rows m
         where m.company_id=c and m.property_id=p and m.currency=cur and not exists(
           select 1 from hotel_private.finance_account_movements x where x.source_id=m.id and
             ((m.kind in ('room_receipt','room_refund') and x.source_kind='settlement')
              or (m.kind='cafe_receipt' and x.source_kind='cafe_receipt')
              or (m.kind='expense' and x.source_kind='operating_expense'))
         )),0)
     )
   );
 end if;

 req:=nullif(d->>'requestId','')::uuid;
 if req is null then raise exception 'invalid_request' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('finance-control:'||c::text||':'||p::text||':'||actor::text||':'||req::text,0));
 select r.command into prior from hotel_private.finance_control_requests r
 where r.company_id=c and r.property_id=p and r.actor_id=actor and r.request_id=req;
 if found then
   if prior is distinct from d then raise exception 'idempotency_conflict' using errcode='22023'; end if;
   return jsonb_build_object('ok',true,'id',req);
 end if;

 if op='createAccount' then
   account_code:=d->>'code'; account_name:=btrim(d->>'name'); account_type:=d->>'accountType';
   opening:=coalesce(nullif(d->>'openingMinor','')::bigint,0);
   custodian:=nullif(d->>'custodianId','')::uuid;
   if req is null or account_code !~ '^[A-Z0-9_-]{1,32}$'
      or account_name is null or length(account_name) not between 1 and 120
      or account_type not in ('cash_drawer','cash_safe','petty_cash','bank','card_clearing','wallet_clearing')
      or opening not between 0 and 28000000000
      or (account_type='cash_drawer' and custodian is null) then
     raise exception 'invalid_account' using errcode='22023';
   end if;
   if exists(select 1 from hotel_private.finance_accounts a where a.company_id=c and a.property_id=p and a.code=account_code) then
     raise exception 'account_code_conflict' using errcode='22023';
   end if;
   insert into hotel_private.finance_accounts(id,company_id,property_id,code,name,account_type,currency,custodian_id,created_by)
   values(req,c,p,account_code,account_name,account_type,cur,custodian,actor);
   if opening>0 then
     insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
     values(gen_random_uuid(),c,p,req,'opening','in',opening,'account_opening',req,'opening balance',clock_timestamp(),actor);
   end if;

 elsif op='setRoute' then
   method:=d->>'method'; account_id:=(d->>'accountId')::uuid;
   route_actor:=nullif(d->>'actorId','')::uuid;
   select * into strict source_account from hotel_private.finance_accounts a
   where a.company_id=c and a.property_id=p and a.id=account_id and a.currency=cur and a.active;
   if method not in ('cash','bankTransfer','externalCard')
      or (method='cash' and ((route_actor is null and source_account.account_type<>'cash_safe')
            or (route_actor is not null and (source_account.account_type<>'cash_drawer' or source_account.custodian_id<>route_actor))))
      or (method='bankTransfer' and (route_actor is not null or source_account.account_type<>'bank'))
      or (method='externalCard' and (route_actor is not null or source_account.account_type<>'card_clearing')) then
     raise exception 'incompatible_account_route' using errcode='22023';
   end if;
   if exists(select 1 from hotel_private.finance_account_routes r where r.company_id=c and r.property_id=p
       and r.currency=cur and r.method=method and r.actor_id is not distinct from route_actor
       and r.account_id<>account_id) then
     raise exception 'route_already_configured' using errcode='22023';
   end if;
   insert into hotel_private.finance_account_routes(id,company_id,property_id,currency,method,actor_id,account_id,created_by)
   values(req,c,p,cur,method,route_actor,account_id,actor)
   on conflict do nothing;

 elsif op='transfer' then
   source_id:=(d->>'fromAccountId')::uuid;
   destination_id:=(d->>'toAccountId')::uuid;
   amount:=(d->>'amountMinor')::bigint;
   fee:=coalesce(nullif(d->>'feeMinor','')::bigint,0);
   ref:=btrim(d->>'reference');
   if source_id=destination_id or amount not between 1 and 28000000000
      or fee not between 0 and 28000000000 or ref is null
      or ref !~ '^[A-Za-z0-9_.:-]{1,120}$' then
     raise exception 'invalid_transfer' using errcode='22023';
   end if;
   perform 1 from hotel_private.finance_accounts a
   where a.company_id=c and a.property_id=p and a.id in (source_id,destination_id)
   order by a.id for update;
   select * into strict source_account from hotel_private.finance_accounts a
   where a.company_id=c and a.property_id=p and a.id=source_id and a.active and a.currency=cur;
   select * into strict destination_account from hotel_private.finance_accounts a
   where a.company_id=c and a.property_id=p and a.id=destination_id and a.active and a.currency=cur;
   select coalesce(sum(case when m.direction='in' then m.amount_minor else -m.amount_minor end),0)
     into current_balance from hotel_private.finance_account_movements m
     where m.company_id=c and m.property_id=p and m.account_id=source_id;
   if current_balance<amount+fee then raise exception 'insufficient_funds' using errcode='22023'; end if;
   if fee>0 and source_account.account_type<>'bank' then
     raise exception 'transfer_fee_requires_bank_account' using errcode='22023';
   end if;
   insert into hotel_private.finance_transfers(id,company_id,property_id,from_account_id,to_account_id,currency,amount_minor,fee_minor,reference,created_by)
   values(req,c,p,source_id,destination_id,cur,amount,fee,ref,actor);
   insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,transfer_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
   values
     (gen_random_uuid(),c,p,source_id,req,'transfer_out','out',amount,'transfer',req,ref,clock_timestamp(),actor),
     (gen_random_uuid(),c,p,destination_id,req,'transfer_in','in',amount,'transfer',req,ref,clock_timestamp(),actor);
   if fee>0 then
     insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,transfer_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
     values(gen_random_uuid(),c,p,source_id,req,'transfer_fee','out',fee,'transfer',req,'bank-fee:'||ref,clock_timestamp(),actor);
   end if;

 else
   raise exception 'unknown_finance_operation' using errcode='22023';
 end if;

 insert into hotel_private.finance_control_requests(company_id,property_id,actor_id,request_id,command)
 values(c,p,actor,req,d);
 return jsonb_build_object('ok',true,'id',req);
end $$;

create function public.hotel_finance_control(c uuid,p uuid,d jsonb)
returns jsonb language sql security invoker set search_path=''
as $$ select hotel_private.finance_control(c,p,d) $$;

-- Include separately recorded transfer fees in the same live operating report. Transfer principal
-- remains a balance-sheet movement and never enters this report's income/expense totals.
create or replace function hotel_private.operational_finance_report(c uuid,p uuid,d jsonb)
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare
 cur text; tz text; from_day date; to_day date; start_at timestamptz; end_at timestamptz; result jsonb;
begin
 if not hotel_private.branch_session(c,p,null) or not hotel_private.operational_finance_manager(c,p) then
   raise exception 'scope_forbidden' using errcode='42501';
 end if;
 if jsonb_typeof(d)<>'object' or coalesce(d->>'op','')<>'report'
   or coalesce(d->>'fromDate','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
   or coalesce(d->>'toDate','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
   raise exception 'invalid_report_range' using errcode='22023';
 end if;
 from_day:=(d->>'fromDate')::date; to_day:=(d->>'toDate')::date;
 if to_day<from_day or to_day-from_day>366 then raise exception 'invalid_report_range' using errcode='22023'; end if;
 select pr.currency,pr.time_zone into strict cur,tz from public.hotel_properties pr
 where pr.company_id=c and pr.id=p and pr.active;
 start_at:=from_day::timestamp at time zone tz; end_at:=(to_day+1)::timestamp at time zone tz;
 with rows as (
   select m.id,m.kind,m.method,m.amount_minor,m.currency,m.recorded_at,m.actor,m.reference
   from hotel_private.operational_money_rows m
   where m.company_id=c and m.property_id=p and m.currency=cur and m.recorded_at>=start_at and m.recorded_at<end_at
   union all
   select m.id,'expense'::text,'bankTransfer'::text,m.amount_minor,a.currency,m.occurred_at,m.recorded_by,
          ('bank-fee:'||t.reference)::text
   from hotel_private.finance_account_movements m
   join hotel_private.finance_accounts a on a.id=m.account_id
   join hotel_private.finance_transfers t on t.id=m.transfer_id
   where m.company_id=c and m.property_id=p and m.movement_kind='transfer_fee' and m.direction='out'
     and m.occurred_at>=start_at and m.occurred_at<end_at and a.currency=cur
 ),
 daily as (
   select (recorded_at at time zone tz)::date as local_day,
     coalesce(sum(amount_minor) filter(where kind in ('room_receipt','cafe_receipt')),0)::bigint as receipts_minor,
     coalesce(sum(amount_minor) filter(where kind='room_refund'),0)::bigint as refunds_minor,
     coalesce(sum(amount_minor) filter(where kind='expense'),0)::bigint as expenses_minor,
     count(*)::int as transaction_count
   from rows group by (recorded_at at time zone tz)::date
 ),
 methods as (
   select method,coalesce(sum(amount_minor) filter(where kind in ('room_receipt','cafe_receipt')),0)::bigint as receipts_minor,
     coalesce(sum(amount_minor) filter(where kind='room_refund'),0)::bigint as refunds_minor,
     coalesce(sum(amount_minor) filter(where kind='expense'),0)::bigint as expenses_minor
   from rows group by method
 ),
 categories as (
   select e.category,coalesce(sum(e.amount_minor),0)::bigint as amount_minor,count(*)::int as transaction_count
   from hotel_private.operating_expenses e
   where e.company_id=c and e.property_id=p and e.currency=cur and e.recorded_at>=start_at and e.recorded_at<end_at
     and not exists(select 1 from hotel_private.operating_expense_voids v where v.expense_id=e.id)
   group by e.category
   union all
   select 'bank_fee',coalesce(sum(m.amount_minor),0)::bigint,count(*)::int
   from hotel_private.finance_account_movements m join hotel_private.finance_accounts a on a.id=m.account_id
   where m.company_id=c and m.property_id=p and a.currency=cur and m.movement_kind='transfer_fee' and m.direction='out'
     and m.occurred_at>=start_at and m.occurred_at<end_at
   having count(*)>0
 )
 select jsonb_build_object(
  'propertyId',p,'currency',cur,'timeZone',tz,'fromDate',from_day,'toDate',to_day,
  'totals',jsonb_build_object(
   'receiptsMinor',coalesce((select sum(receipts_minor) from daily),0),
   'refundsMinor',coalesce((select sum(refunds_minor) from daily),0),
   'expensesMinor',coalesce((select sum(expenses_minor) from daily),0),
   'netMovementMinor',coalesce((select sum(receipts_minor-refunds_minor-expenses_minor) from daily),0),
   'transactionCount',coalesce((select sum(transaction_count) from daily),0)),
  'daily',coalesce((select jsonb_agg(jsonb_build_object('date',local_day,'receiptsMinor',receipts_minor,'refundsMinor',refunds_minor,
    'expensesMinor',expenses_minor,'netMovementMinor',receipts_minor-refunds_minor-expenses_minor,'transactionCount',transaction_count) order by local_day) from daily),'[]'::jsonb),
  'paymentMethods',coalesce((select jsonb_agg(jsonb_build_object('method',method,'receiptsMinor',receipts_minor,'refundsMinor',refunds_minor,'expensesMinor',expenses_minor) order by method) from methods),'[]'::jsonb),
  'expenseCategories',coalesce((select jsonb_agg(jsonb_build_object('category',category,'amountMinor',amount_minor,'transactionCount',transaction_count) order by category) from categories),'[]'::jsonb),
  'generatedAt',clock_timestamp()
 ) into result;
 return result;
end $$;

revoke all on function hotel_private.finance_route_account(uuid,uuid,text,text,uuid),
  hotel_private.post_operational_settlement_to_finance(),
  hotel_private.post_operational_cafe_receipt_to_finance(),
  hotel_private.post_operational_expense_to_finance(),
  hotel_private.reverse_voided_operational_expense_in_finance(),
  hotel_private.finance_control(uuid,uuid,jsonb),
  hotel_private.operational_finance_report(uuid,uuid,jsonb),
  public.hotel_finance_control(uuid,uuid,jsonb)
from public,anon,authenticated,service_role;
grant execute on function hotel_private.finance_control(uuid,uuid,jsonb),public.hotel_finance_control(uuid,uuid,jsonb),
  hotel_private.operational_finance_report(uuid,uuid,jsonb),public.hotel_operational_finance_report(uuid,uuid,jsonb)
to authenticated;

commit;

      or length(btrim(coalesce(d->>'description',''))) not between 1 and 500
      or length(btrim(coalesce(d->>'payee',''))) not between 1 and 120
      or d->>'category' not in ('cafe_supplier','electricity','water','operating_service','salary','worker_wages','room_supplies','maintenance','other') then
     raise exception 'invalid_fund_expense' using errcode='22023';
   end if;
   select coalesce(sum(case when m.direction='in' then m.amount_minor else -m.amount_minor end),0)
   into current_balance from hotel_private.finance_account_movements m
   where m.company_id=c and m.property_id=p and m.account_id=fund_account_id;
   if current_balance<amount then raise exception 'insufficient_funds' using errcode='22023'; end if;
   insert into hotel_private.finance_fund_expenses(id,company_id,property_id,account_id,category,description,payee,amount_minor,currency,reference,recorded_by)
   values(req,c,p,fund_account_id,d->>'category',btrim(d->>'description'),btrim(d->>'payee'),amount,cur,ref,actor);
   insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
   values(gen_random_uuid(),c,p,fund_account_id,'petty_cash_expense','out',amount,'fund_expense',req,ref,clock_timestamp(),actor);

 elsif op='voidFundExpense' then
   fund_id:=(d->>'expenseId')::uuid;
   reason:=btrim(d->>'reason');
   select * into strict fund from hotel_private.finance_fund_expenses e
   where e.company_id=c and e.property_id=p and e.id=fund_id for update;
   if reason is null or length(reason) not between 1 and 500
      or exists(select 1 from hotel_private.finance_fund_expense_voids v where v.expense_id=fund_id) then
     raise exception 'invalid_fund_expense_void' using errcode='22023';
   end if;
   insert into hotel_private.finance_fund_expense_voids(id,expense_id,actor_id,reason)
   values(req,fund_id,actor,reason);
   insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
   values(gen_random_uuid(),c,p,fund.account_id,'reversal','in',fund.amount_minor,'fund_expense_void',req,'void:'||fund.reference,clock_timestamp(),actor);

 else
   raise exception 'unknown_finance_operation' using errcode='22023';
 end if;

 insert into hotel_private.finance_control_requests(company_id,property_id,actor_id,request_id,command)
 values(c,p,actor,req,d);
 return jsonb_build_object('ok',true,'id',req);
end $$;

create function public.hotel_finance_control(c uuid,p uuid,d jsonb)
returns jsonb language sql security invoker set search_path=''
as $$ select hotel_private.finance_control(c,p,d) $$;

-- Include separately recorded transfer fees in the same live operating report. Transfer principal
-- remains a balance-sheet movement and never enters this report's income/expense totals.
create or replace function hotel_private.operational_finance_report(c uuid,p uuid,d jsonb)
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare
 cur text; tz text; from_day date; to_day date; start_at timestamptz; end_at timestamptz; result jsonb;
begin
 if not hotel_private.branch_session(c,p,null) or not hotel_private.operational_finance_manager(c,p) then
   raise exception 'scope_forbidden' using errcode='42501';
 end if;
 if jsonb_typeof(d)<>'object' or coalesce(d->>'op','')<>'report'
   or coalesce(d->>'fromDate','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
   or coalesce(d->>'toDate','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
   raise exception 'invalid_report_range' using errcode='22023';
 end if;
 from_day:=(d->>'fromDate')::date; to_day:=(d->>'toDate')::date;
 if to_day<from_day or to_day-from_day>366 then raise exception 'invalid_report_range' using errcode='22023'; end if;
 select pr.currency,pr.time_zone into strict cur,tz from public.hotel_properties pr
 where pr.company_id=c and pr.id=p and pr.active;
 start_at:=from_day::timestamp at time zone tz; end_at:=(to_day+1)::timestamp at time zone tz;
 with rows as (
   select m.id,m.kind,m.method,m.amount_minor,m.currency,m.recorded_at,m.actor,m.reference
   from hotel_private.operational_money_rows m
   where m.company_id=c and m.property_id=p and m.currency=cur and m.recorded_at>=start_at and m.recorded_at<end_at
   union all
   select m.id,'expense'::text,'bankTransfer'::text,m.amount_minor,a.currency,m.occurred_at,m.recorded_by,
          ('bank-fee:'||t.reference)::text
   from hotel_private.finance_account_movements m
   join hotel_private.finance_accounts a on a.id=m.account_id
   join hotel_private.finance_transfers t on t.id=m.transfer_id
   where m.company_id=c and m.property_id=p and m.movement_kind='transfer_fee' and m.direction='out'
     and m.occurred_at>=start_at and m.occurred_at<end_at and a.currency=cur
 ),
 daily as (
   select (recorded_at at time zone tz)::date as local_day,
     coalesce(sum(amount_minor) filter(where kind in ('room_receipt','cafe_receipt')),0)::bigint as receipts_minor,
     coalesce(sum(amount_minor) filter(where kind='room_refund'),0)::bigint as refunds_minor,
     coalesce(sum(amount_minor) filter(where kind='expense'),0)::bigint as expenses_minor,
     count(*)::int as transaction_count
   from rows group by (recorded_at at time zone tz)::date
 ),
 methods as (
   select method,coalesce(sum(amount_minor) filter(where kind in ('room_receipt','cafe_receipt')),0)::bigint as receipts_minor,
     coalesce(sum(amount_minor) filter(where kind='room_refund'),0)::bigint as refunds_minor,
     coalesce(sum(amount_minor) filter(where kind='expense'),0)::bigint as expenses_minor
   from rows group by method
 ),
 categories as (
   select e.category,coalesce(sum(e.amount_minor),0)::bigint as amount_minor,count(*)::int as transaction_count
   from hotel_private.operating_expenses e
   where e.company_id=c and e.property_id=p and e.currency=cur and e.recorded_at>=start_at and e.recorded_at<end_at
     and not exists(select 1 from hotel_private.operating_expense_voids v where v.expense_id=e.id)
   group by e.category
   union all
   select 'bank_fee',coalesce(sum(m.amount_minor),0)::bigint,count(*)::int
   from hotel_private.finance_account_movements m join hotel_private.finance_accounts a on a.id=m.account_id
   where m.company_id=c and m.property_id=p and a.currency=cur and m.movement_kind='transfer_fee' and m.direction='out'
     and m.occurred_at>=start_at and m.occurred_at<end_at
   having count(*)>0
 )
 select jsonb_build_object(
  'propertyId',p,'currency',cur,'timeZone',tz,'fromDate',from_day,'toDate',to_day,
  'totals',jsonb_build_object(
   'receiptsMinor',coalesce((select sum(receipts_minor) from daily),0),
   'refundsMinor',coalesce((select sum(refunds_minor) from daily),0),
   'expensesMinor',coalesce((select sum(expenses_minor) from daily),0),
   'netMovementMinor',coalesce((select sum(receipts_minor-refunds_minor-expenses_minor) from daily),0),
   'transactionCount',coalesce((select sum(transaction_count) from daily),0)),
  'daily',coalesce((select jsonb_agg(jsonb_build_object('date',local_day,'receiptsMinor',receipts_minor,'refundsMinor',refunds_minor,
    'expensesMinor',expenses_minor,'netMovementMinor',receipts_minor-refunds_minor-expenses_minor,'transactionCount',transaction_count) order by local_day) from daily),'[]'::jsonb),
  'paymentMethods',coalesce((select jsonb_agg(jsonb_build_object('method',method,'receiptsMinor',receipts_minor,'refundsMinor',refunds_minor,'expensesMinor',expenses_minor) order by method) from methods),'[]'::jsonb),
  'expenseCategories',coalesce((select jsonb_agg(jsonb_build_object('category',category,'amountMinor',amount_minor,'transactionCount',transaction_count) order by category) from categories),'[]'::jsonb),
  'generatedAt',clock_timestamp()
 ) into result;
 return result;
end $$;

revoke all on function hotel_private.finance_route_account(uuid,uuid,text,text,uuid),
  hotel_private.post_operational_settlement_to_finance(),
  hotel_private.post_operational_cafe_receipt_to_finance(),
  hotel_private.post_operational_expense_to_finance(),
  hotel_private.reverse_voided_operational_expense_in_finance(),
  hotel_private.finance_control(uuid,uuid,jsonb),
  hotel_private.operational_finance_report(uuid,uuid,jsonb),
  public.hotel_finance_control(uuid,uuid,jsonb)
from public,anon,authenticated,service_role;
grant execute on function hotel_private.finance_control(uuid,uuid,jsonb),public.hotel_finance_control(uuid,uuid,jsonb),
  hotel_private.operational_finance_report(uuid,uuid,jsonb),public.hotel_operational_finance_report(uuid,uuid,jsonb)
to authenticated;

commit;
),
 occurred_at timestamptz not null default clock_timestamp(),recorded_by uuid not null,
 unique(company_id,property_id,id),unique(company_id,property_id,reference),
 foreign key(company_id,property_id,account_id) references hotel_private.finance_accounts(company_id,property_id,id)
);
create index finance_fund_expenses_property_date_idx on hotel_private.finance_fund_expenses(company_id,property_id,occurred_at desc);
create table hotel_private.finance_fund_expense_voids(
 id uuid primary key,expense_id uuid not null unique references hotel_private.finance_fund_expenses(id),
 actor_id uuid not null,reason text not null check(length(btrim(reason)) between 1 and 500),
 voided_at timestamptz not null default clock_timestamp()
);

create table hotel_private.finance_control_requests(
 company_id uuid not null,
 property_id uuid not null,
 actor_id uuid not null,
 request_id uuid not null,
 command jsonb not null,
 created_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,actor_id,request_id)
);

do $$declare rel text; begin
 foreach rel in array array['finance_accounts','finance_transfers','finance_account_movements','finance_account_routes','finance_control_requests'] loop
   execute format('alter table hotel_private.%I enable row level security',rel);
   execute format('revoke all on hotel_private.%I from public,anon,authenticated,service_role',rel);
 end loop;
 foreach rel in array array['finance_transfers','finance_account_movements','finance_control_requests'] loop
   execute format('create trigger immutable_finance before update or delete or truncate on hotel_private.%I for each statement execute function hotel_private.pi07_immutable()',rel);
 end loop;
end $$;

create function hotel_private.finance_route_account(c uuid,p uuid,cur text,payment_method text,actor uuid)
returns uuid
language sql stable security definer set search_path=''
as $$
 select r.account_id
 from hotel_private.finance_account_routes r
 join hotel_private.finance_accounts a on a.id=r.account_id and a.company_id=r.company_id and a.property_id=r.property_id
 where r.company_id=c and r.property_id=p and r.currency=cur and r.method=payment_method
   and (r.actor_id=actor or r.actor_id is null) and a.active and a.currency=cur
 order by (r.actor_id is not null) desc
 limit 1
$$;

create function hotel_private.post_operational_settlement_to_finance()
returns trigger
language plpgsql security definer set search_path=''
as $$
declare account uuid; original hotel_private.finance_account_movements%rowtype;
begin
 if new.reversal_of is not null then
   select * into original from hotel_private.finance_account_movements m
   where m.company_id=new.company_id and m.property_id=new.property_id
     and m.source_kind='settlement' and m.source_id=new.reversal_of
     and m.movement_kind in ('operational_receipt','operational_refund')
   limit 1;
   if found then
     insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
     values(new.id,new.company_id,new.property_id,original.account_id,'reversal',
       case when original.direction='in' then 'out' else 'in' end,
       original.amount_minor,'settlement_reversal',new.id,
       coalesce(nullif(new.external_reference,''),'settlement reversal'),new.recorded_at,new.recorded_by)
     on conflict do nothing;
   end if;
   return new;
 end if;
 account:=hotel_private.finance_route_account(new.company_id,new.property_id,new.currency,new.method,new.recorded_by);
 if account is not null then
   insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
   values(new.id,new.company_id,new.property_id,account,
     case when new.kind='receipt' then 'operational_receipt' else 'operational_refund' end,
     case when new.kind='receipt' then 'in' else 'out' end,
     new.amount_minor,'settlement',new.id,new.external_reference,new.recorded_at,new.recorded_by)
   on conflict do nothing;
 end if;
 return new;
end $$;

create function hotel_private.post_operational_cafe_receipt_to_finance()
returns trigger
language plpgsql security definer set search_path=''
as $$
declare account uuid; payment_method text;
begin
 payment_method:=case when new.method='terminal' then 'externalCard' else 'cash' end;
 account:=hotel_private.finance_route_account(new.company_id,new.property_id,new.currency,payment_method,new.recorded_by);
 if account is not null then
   insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
   values(new.id,new.company_id,new.property_id,account,'operational_receipt','in',new.amount_minor,'cafe_receipt',new.id,new.reference,new.recorded_at,new.recorded_by)
   on conflict do nothing;
 end if;
 return new;
end $$;

create function hotel_private.post_operational_expense_to_finance()
returns trigger
language plpgsql security definer set search_path=''
as $$
declare account uuid;
begin
 account:=hotel_private.finance_route_account(new.company_id,new.property_id,new.currency,new.method,case when new.cashier_shift_id is not null then new.actor else null end);
 if account is not null then
   insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
   values(new.id,new.company_id,new.property_id,account,'operational_expense','out',new.amount_minor,'operating_expense',new.id,new.reference,new.recorded_at,new.actor)
   on conflict do nothing;
 end if;
 return new;
end $$;

create function hotel_private.reverse_voided_operational_expense_in_finance()
returns trigger
language plpgsql security definer set search_path=''
as $$
declare original hotel_private.finance_account_movements%rowtype; expense hotel_private.operating_expenses%rowtype;
begin
 select * into expense from hotel_private.operating_expenses e where e.id=new.expense_id;
 if not found then return new; end if;
 select * into original from hotel_private.finance_account_movements m
 where m.company_id=expense.company_id and m.property_id=expense.property_id
   and m.source_kind='operating_expense' and m.source_id=expense.id
   and m.movement_kind='operational_expense';
 if found then
   insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
   values(new.id,expense.company_id,expense.property_id,original.account_id,'reversal',
     'in',original.amount_minor,'expense_void',new.id,
     'void:'||expense.reference,new.voided_at,new.actor)
   on conflict do nothing;
 end if;
 return new;
end $$;

create trigger finance_post_settlement after insert on hotel_private.reservation_settlement_entries
for each row execute function hotel_private.post_operational_settlement_to_finance();
create trigger finance_post_cafe_receipt after insert on hotel_private.cafe_receipts
for each row execute function hotel_private.post_operational_cafe_receipt_to_finance();
create trigger finance_post_operating_expense after insert on hotel_private.operating_expenses
for each row execute function hotel_private.post_operational_expense_to_finance();
create trigger finance_reverse_expense_void after insert on hotel_private.operating_expense_voids
for each row execute function hotel_private.reverse_voided_operational_expense_in_finance();

create function hotel_private.finance_control(c uuid,p uuid,d jsonb)
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare
 actor uuid:=auth.uid();
 op text:=d->>'op';
 req uuid;
 prior jsonb;
 cur text;
 account_id uuid;
 account_code text;
 account_name text;
 account_type text;
 custodian uuid;
 opening bigint;
 method text;
 route_actor uuid;
 source_id uuid;
 destination_id uuid;
 source_account hotel_private.finance_accounts%rowtype;
 destination_account hotel_private.finance_accounts%rowtype;
 current_balance numeric;
 amount bigint;
 fee bigint;
 ref text;
 result jsonb;
begin
 if not hotel_private.branch_session(c,p,null) or not hotel_private.operational_finance_manager(c,p) then
   raise exception 'scope_forbidden' using errcode='42501';
 end if;
 select pr.currency into strict cur from public.hotel_properties pr
 where pr.company_id=c and pr.id=p and pr.active;

 if op in ('read','accountsRead') then
   return jsonb_build_object(
     'currency',cur,
     'accounts',coalesce((select jsonb_agg(jsonb_build_object(
       'id',a.id,'code',a.code,'name',a.name,'accountType',a.account_type,
       'currency',a.currency,'custodianId',a.custodian_id,'active',a.active,
       'openingMinor',coalesce((select sum(m.amount_minor) from hotel_private.finance_account_movements m where m.account_id=a.id and m.movement_kind='opening'),0),
       'balanceMinor',coalesce((select sum(case when m.direction='in' then m.amount_minor else -m.amount_minor end) from hotel_private.finance_account_movements m where m.account_id=a.id),0)
     ) order by a.account_type,a.code) from hotel_private.finance_accounts a
       where a.company_id=c and a.property_id=p and a.currency=cur),'[]'::jsonb),
     'routes',coalesce((select jsonb_agg(jsonb_build_object(
       'id',r.id,'method',r.method,'actorId',r.actor_id,'accountId',r.account_id,
       'accountName',a.name,'accountType',a.account_type
     ) order by r.method,r.actor_id nulls first) from hotel_private.finance_account_routes r
       join hotel_private.finance_accounts a on a.id=r.account_id
       where r.company_id=c and r.property_id=p and r.currency=cur),'[]'::jsonb),
     'transfers',coalesce((select jsonb_agg(to_jsonb(q) order by q.created_at desc) from (
       select t.id,t.from_account_id as "fromAccountId",fa.name as "fromAccountName",
         t.to_account_id as "toAccountId",ta.name as "toAccountName",
         t.amount_minor as "amountMinor",t.fee_minor as "feeMinor",t.currency,
         t.reference,t.created_at as "createdAt"
       from hotel_private.finance_transfers t
       join hotel_private.finance_accounts fa on fa.id=t.from_account_id
       join hotel_private.finance_accounts ta on ta.id=t.to_account_id
       where t.company_id=c and t.property_id=p order by t.created_at desc limit 100
     ) q),'[]'::jsonb),
     'unassigned',jsonb_build_object(
       'count',coalesce((select count(*) from hotel_private.operational_money_rows m
         where m.company_id=c and m.property_id=p and m.currency=cur and not exists(
           select 1 from hotel_private.finance_account_movements x where x.source_id=m.id and
             ((m.kind in ('room_receipt','room_refund') and x.source_kind='settlement')
              or (m.kind='cafe_receipt' and x.source_kind='cafe_receipt')
              or (m.kind='expense' and x.source_kind='operating_expense'))
         )),0),
       'amountMinor',coalesce((select sum(m.amount_minor) from hotel_private.operational_money_rows m
         where m.company_id=c and m.property_id=p and m.currency=cur and not exists(
           select 1 from hotel_private.finance_account_movements x where x.source_id=m.id and
             ((m.kind in ('room_receipt','room_refund') and x.source_kind='settlement')
              or (m.kind='cafe_receipt' and x.source_kind='cafe_receipt')
              or (m.kind='expense' and x.source_kind='operating_expense'))
         )),0)
     )
   );
 end if;

 req:=nullif(d->>'requestId','')::uuid;
 if req is null then raise exception 'invalid_request' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('finance-control:'||c::text||':'||p::text||':'||actor::text||':'||req::text,0));
 select r.command into prior from hotel_private.finance_control_requests r
 where r.company_id=c and r.property_id=p and r.actor_id=actor and r.request_id=req;
 if found then
   if prior is distinct from d then raise exception 'idempotency_conflict' using errcode='22023'; end if;
   return jsonb_build_object('ok',true,'id',req);
 end if;

 if op='createAccount' then
   account_code:=d->>'code'; account_name:=btrim(d->>'name'); account_type:=d->>'accountType';
   opening:=coalesce(nullif(d->>'openingMinor','')::bigint,0);
   custodian:=nullif(d->>'custodianId','')::uuid;
   if req is null or account_code !~ '^[A-Z0-9_-]{1,32}$'
      or account_name is null or length(account_name) not between 1 and 120
      or account_type not in ('cash_drawer','cash_safe','petty_cash','bank','card_clearing','wallet_clearing')
      or opening not between 0 and 28000000000
      or (account_type='cash_drawer' and custodian is null) then
     raise exception 'invalid_account' using errcode='22023';
   end if;
   if exists(select 1 from hotel_private.finance_accounts a where a.company_id=c and a.property_id=p and a.code=account_code) then
     raise exception 'account_code_conflict' using errcode='22023';
   end if;
   insert into hotel_private.finance_accounts(id,company_id,property_id,code,name,account_type,currency,custodian_id,created_by)
   values(req,c,p,account_code,account_name,account_type,cur,custodian,actor);
   if opening>0 then
     insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
     values(gen_random_uuid(),c,p,req,'opening','in',opening,'account_opening',req,'opening balance',clock_timestamp(),actor);
   end if;

 elsif op='setRoute' then
   method:=d->>'method'; account_id:=(d->>'accountId')::uuid;
   route_actor:=nullif(d->>'actorId','')::uuid;
   select * into strict source_account from hotel_private.finance_accounts a
   where a.company_id=c and a.property_id=p and a.id=account_id and a.currency=cur and a.active;
   if method not in ('cash','bankTransfer','externalCard')
      or (method='cash' and ((route_actor is null and source_account.account_type<>'cash_safe')
            or (route_actor is not null and (source_account.account_type<>'cash_drawer' or source_account.custodian_id<>route_actor))))
      or (method='bankTransfer' and (route_actor is not null or source_account.account_type<>'bank'))
      or (method='externalCard' and (route_actor is not null or source_account.account_type<>'card_clearing')) then
     raise exception 'incompatible_account_route' using errcode='22023';
   end if;
   if exists(select 1 from hotel_private.finance_account_routes r where r.company_id=c and r.property_id=p
       and r.currency=cur and r.method=method and r.actor_id is not distinct from route_actor
       and r.account_id<>account_id) then
     raise exception 'route_already_configured' using errcode='22023';
   end if;
   insert into hotel_private.finance_account_routes(id,company_id,property_id,currency,method,actor_id,account_id,created_by)
   values(req,c,p,cur,method,route_actor,account_id,actor)
   on conflict do nothing;

 elsif op='transfer' then
   source_id:=(d->>'fromAccountId')::uuid;
   destination_id:=(d->>'toAccountId')::uuid;
   amount:=(d->>'amountMinor')::bigint;
   fee:=coalesce(nullif(d->>'feeMinor','')::bigint,0);
   ref:=btrim(d->>'reference');
   if source_id=destination_id or amount not between 1 and 28000000000
      or fee not between 0 and 28000000000 or ref is null
      or ref !~ '^[A-Za-z0-9_.:-]{1,120}$' then
     raise exception 'invalid_transfer' using errcode='22023';
   end if;
   perform 1 from hotel_private.finance_accounts a
   where a.company_id=c and a.property_id=p and a.id in (source_id,destination_id)
   order by a.id for update;
   select * into strict source_account from hotel_private.finance_accounts a
   where a.company_id=c and a.property_id=p and a.id=source_id and a.active and a.currency=cur;
   select * into strict destination_account from hotel_private.finance_accounts a
   where a.company_id=c and a.property_id=p and a.id=destination_id and a.active and a.currency=cur;
   select coalesce(sum(case when m.direction='in' then m.amount_minor else -m.amount_minor end),0)
     into current_balance from hotel_private.finance_account_movements m
     where m.company_id=c and m.property_id=p and m.account_id=source_id;
   if current_balance<amount+fee then raise exception 'insufficient_funds' using errcode='22023'; end if;
   if fee>0 and source_account.account_type<>'bank' then
     raise exception 'transfer_fee_requires_bank_account' using errcode='22023';
   end if;
   insert into hotel_private.finance_transfers(id,company_id,property_id,from_account_id,to_account_id,currency,amount_minor,fee_minor,reference,created_by)
   values(req,c,p,source_id,destination_id,cur,amount,fee,ref,actor);
   insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,transfer_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
   values
     (gen_random_uuid(),c,p,source_id,req,'transfer_out','out',amount,'transfer',req,ref,clock_timestamp(),actor),
     (gen_random_uuid(),c,p,destination_id,req,'transfer_in','in',amount,'transfer',req,ref,clock_timestamp(),actor);
   if fee>0 then
     insert into hotel_private.finance_account_movements(id,company_id,property_id,account_id,transfer_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by)
     values(gen_random_uuid(),c,p,source_id,req,'transfer_fee','out',fee,'transfer',req,'bank-fee:'||ref,clock_timestamp(),actor);
   end if;

 else
   raise exception 'unknown_finance_operation' using errcode='22023';
 end if;

 insert into hotel_private.finance_control_requests(company_id,property_id,actor_id,request_id,command)
 values(c,p,actor,req,d);
 return jsonb_build_object('ok',true,'id',req);
end $$;

create function public.hotel_finance_control(c uuid,p uuid,d jsonb)
returns jsonb language sql security invoker set search_path=''
as $$ select hotel_private.finance_control(c,p,d) $$;

-- Include separately recorded transfer fees in the same live operating report. Transfer principal
-- remains a balance-sheet movement and never enters this report's income/expense totals.
create or replace function hotel_private.operational_finance_report(c uuid,p uuid,d jsonb)
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare
 cur text; tz text; from_day date; to_day date; start_at timestamptz; end_at timestamptz; result jsonb;
begin
 if not hotel_private.branch_session(c,p,null) or not hotel_private.operational_finance_manager(c,p) then
   raise exception 'scope_forbidden' using errcode='42501';
 end if;
 if jsonb_typeof(d)<>'object' or coalesce(d->>'op','')<>'report'
   or coalesce(d->>'fromDate','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
   or coalesce(d->>'toDate','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
   raise exception 'invalid_report_range' using errcode='22023';
 end if;
 from_day:=(d->>'fromDate')::date; to_day:=(d->>'toDate')::date;
 if to_day<from_day or to_day-from_day>366 then raise exception 'invalid_report_range' using errcode='22023'; end if;
 select pr.currency,pr.time_zone into strict cur,tz from public.hotel_properties pr
 where pr.company_id=c and pr.id=p and pr.active;
 start_at:=from_day::timestamp at time zone tz; end_at:=(to_day+1)::timestamp at time zone tz;
 with rows as (
   select m.id,m.kind,m.method,m.amount_minor,m.currency,m.recorded_at,m.actor,m.reference
   from hotel_private.operational_money_rows m
   where m.company_id=c and m.property_id=p and m.currency=cur and m.recorded_at>=start_at and m.recorded_at<end_at
   union all
   select m.id,'expense'::text,'bankTransfer'::text,m.amount_minor,a.currency,m.occurred_at,m.recorded_by,
          ('bank-fee:'||t.reference)::text
   from hotel_private.finance_account_movements m
   join hotel_private.finance_accounts a on a.id=m.account_id
   join hotel_private.finance_transfers t on t.id=m.transfer_id
   where m.company_id=c and m.property_id=p and m.movement_kind='transfer_fee' and m.direction='out'
     and m.occurred_at>=start_at and m.occurred_at<end_at and a.currency=cur
 ),
 daily as (
   select (recorded_at at time zone tz)::date as local_day,
     coalesce(sum(amount_minor) filter(where kind in ('room_receipt','cafe_receipt')),0)::bigint as receipts_minor,
     coalesce(sum(amount_minor) filter(where kind='room_refund'),0)::bigint as refunds_minor,
     coalesce(sum(amount_minor) filter(where kind='expense'),0)::bigint as expenses_minor,
     count(*)::int as transaction_count
   from rows group by (recorded_at at time zone tz)::date
 ),
 methods as (
   select method,coalesce(sum(amount_minor) filter(where kind in ('room_receipt','cafe_receipt')),0)::bigint as receipts_minor,
     coalesce(sum(amount_minor) filter(where kind='room_refund'),0)::bigint as refunds_minor,
     coalesce(sum(amount_minor) filter(where kind='expense'),0)::bigint as expenses_minor
   from rows group by method
 ),
 categories as (
   select e.category,coalesce(sum(e.amount_minor),0)::bigint as amount_minor,count(*)::int as transaction_count
   from hotel_private.operating_expenses e
   where e.company_id=c and e.property_id=p and e.currency=cur and e.recorded_at>=start_at and e.recorded_at<end_at
     and not exists(select 1 from hotel_private.operating_expense_voids v where v.expense_id=e.id)
   group by e.category
   union all
   select 'bank_fee',coalesce(sum(m.amount_minor),0)::bigint,count(*)::int
   from hotel_private.finance_account_movements m join hotel_private.finance_accounts a on a.id=m.account_id
   where m.company_id=c and m.property_id=p and a.currency=cur and m.movement_kind='transfer_fee' and m.direction='out'
     and m.occurred_at>=start_at and m.occurred_at<end_at
   having count(*)>0
 )
 select jsonb_build_object(
  'propertyId',p,'currency',cur,'timeZone',tz,'fromDate',from_day,'toDate',to_day,
  'totals',jsonb_build_object(
   'receiptsMinor',coalesce((select sum(receipts_minor) from daily),0),
   'refundsMinor',coalesce((select sum(refunds_minor) from daily),0),
   'expensesMinor',coalesce((select sum(expenses_minor) from daily),0),
   'netMovementMinor',coalesce((select sum(receipts_minor-refunds_minor-expenses_minor) from daily),0),
   'transactionCount',coalesce((select sum(transaction_count) from daily),0)),
  'daily',coalesce((select jsonb_agg(jsonb_build_object('date',local_day,'receiptsMinor',receipts_minor,'refundsMinor',refunds_minor,
    'expensesMinor',expenses_minor,'netMovementMinor',receipts_minor-refunds_minor-expenses_minor,'transactionCount',transaction_count) order by local_day) from daily),'[]'::jsonb),
  'paymentMethods',coalesce((select jsonb_agg(jsonb_build_object('method',method,'receiptsMinor',receipts_minor,'refundsMinor',refunds_minor,'expensesMinor',expenses_minor) order by method) from methods),'[]'::jsonb),
  'expenseCategories',coalesce((select jsonb_agg(jsonb_build_object('category',category,'amountMinor',amount_minor,'transactionCount',transaction_count) order by category) from categories),'[]'::jsonb),
  'generatedAt',clock_timestamp()
 ) into result;
 return result;
end $$;

revoke all on function hotel_private.finance_route_account(uuid,uuid,text,text,uuid),
  hotel_private.post_operational_settlement_to_finance(),
  hotel_private.post_operational_cafe_receipt_to_finance(),
  hotel_private.post_operational_expense_to_finance(),
  hotel_private.reverse_voided_operational_expense_in_finance(),
  hotel_private.finance_control(uuid,uuid,jsonb),
  hotel_private.operational_finance_report(uuid,uuid,jsonb),
  public.hotel_finance_control(uuid,uuid,jsonb)
from public,anon,authenticated,service_role;
grant execute on function hotel_private.finance_control(uuid,uuid,jsonb),public.hotel_finance_control(uuid,uuid,jsonb),
  hotel_private.operational_finance_report(uuid,uuid,jsonb),public.hotel_operational_finance_report(uuid,uuid,jsonb)
to authenticated;

commit;

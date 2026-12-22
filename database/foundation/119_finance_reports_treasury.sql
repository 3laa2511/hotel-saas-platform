begin;
-- Cash-basis management reports and treasury transfers. Existing receipts and
-- expenses remain the sole source of operating inflows/outflows.
create table hotel_private.treasury_entries(
 id uuid primary key,company_id uuid not null,property_id uuid not null,actor uuid not null,
 currency text not null check(currency ~ '^[A-Z]{3}$'),
 kind text not null check(kind in ('opening','transfer','reversal')),
 from_method text check(from_method in ('cash','externalCard','bankTransfer')),
 to_method text not null check(to_method in ('cash','externalCard','bankTransfer')),
 amount_minor bigint not null check(amount_minor between 1 and 28000000000),
 reference text not null check(reference ~ '^[A-Za-z0-9_.:-]{1,120}$'),
 reason text not null check(length(btrim(reason)) between 1 and 500),
 original_id uuid unique,recorded_at timestamptz not null default clock_timestamp(),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 unique(company_id,property_id,currency,id),
 foreign key(company_id,property_id,currency,original_id) references hotel_private.treasury_entries(company_id,property_id,currency,id),
 unique(company_id,property_id,reference),
 check((kind='opening' and from_method is null and original_id is null)
 or (kind='transfer' and from_method is not null and from_method<>to_method and original_id is null)
 or (kind='reversal' and from_method is not null and from_method<>to_method and original_id is not null))
);
create unique index treasury_opening_once on hotel_private.treasury_entries(company_id,property_id,currency,to_method) where kind='opening';
create index treasury_property_time on hotel_private.treasury_entries(company_id,property_id,currency,recorded_at desc,id);
create index finance_expense_period on hotel_private.operating_expenses(company_id,property_id,recorded_at,currency,category);
create index finance_room_period on hotel_private.reservation_settlement_entries(company_id,property_id,recorded_at,currency);
create index finance_cafe_period on hotel_private.cafe_receipts(company_id,property_id,recorded_at,currency);
alter table hotel_private.treasury_entries enable row level security;
revoke all on hotel_private.treasury_entries from public,anon,authenticated,service_role;
create trigger immutable_treasury before update or delete or truncate on hotel_private.treasury_entries for each statement execute function hotel_private.pi07_immutable();

-- Serialize changes to spendable funds, including older money recording APIs.
-- Take the lock after existing row/shift locks. Treasury commands themselves do
-- not lock reservation or shift rows, avoiding an inverse lock order.
create function hotel_private.lock_treasury(c uuid,p uuid) returns void language sql volatile security invoker set search_path='' as $$
 select pg_advisory_xact_lock(hashtextextended('hotel-treasury:'||c::text||':'||p::text,0))
$$;
create function hotel_private.guard_treasury_money() returns trigger
language plpgsql security definer set search_path='' as $$
declare c uuid;p uuid;
begin
 if tg_table_name='operating_expense_voids' then
 select e.company_id,e.property_id into strict c,p from hotel_private.operating_expenses e where e.id=new.expense_id;
 else c:=new.company_id;p:=new.property_id;end if;
 perform hotel_private.lock_treasury(c,p);
 return new;
end $$;
create trigger zz_treasury_lock before insert on hotel_private.reservation_settlement_entries for each row execute function hotel_private.guard_treasury_money();
create trigger zz_treasury_lock before insert on hotel_private.cafe_receipts for each row execute function hotel_private.guard_treasury_money();
create trigger zz_treasury_lock before insert on hotel_private.operating_expenses for each row execute function hotel_private.guard_treasury_money();
create trigger zz_treasury_lock before insert on hotel_private.operating_expense_voids for each row execute function hotel_private.guard_treasury_money();
create trigger zz_treasury_lock before insert or update on hotel_private.cashier_shifts for each row execute function hotel_private.guard_treasury_money();

-- Each internal transfer is exactly one outflow and one inflow in the same
-- currency. No transfer is added to operational_money_rows or to revenue.
create view hotel_private.treasury_money_rows with (security_invoker=true) as
 select m.company_id,m.property_id,m.currency,m.method,
 case when m.kind in ('room_receipt','cafe_receipt') then m.amount_minor else -m.amount_minor end as delta_minor
 from hotel_private.operational_money_rows m
 union all select e.company_id,e.property_id,e.currency,e.to_method,e.amount_minor from hotel_private.treasury_entries e
 union all select e.company_id,e.property_id,e.currency,e.from_method,-e.amount_minor from hotel_private.treasury_entries e where e.from_method is not null;
revoke all on hotel_private.treasury_money_rows from public,anon,authenticated,service_role;
create function hotel_private.treasury_balances(c uuid,p uuid,cur text) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('cash',coalesce(sum(m.delta_minor) filter(where m.method='cash'),0),
 'card',coalesce(sum(m.delta_minor) filter(where m.method='externalCard'),0),
 'bank',coalesce(sum(m.delta_minor) filter(where m.method='bankTransfer'),0))
 from hotel_private.treasury_money_rows m where m.company_id=c and m.property_id=p and m.currency=cur
$$;
create function hotel_private.treasury_reserved_cash(c uuid,p uuid,cur text) returns numeric
language sql stable security invoker set search_path='' as $$
 select coalesce(sum(greatest(s.opening_minor+coalesce(m.net,0),0)),0)
 from hotel_private.cashier_shifts s
 left join lateral (select sum(case when r.kind in ('room_receipt','cafe_receipt') then r.amount_minor else -r.amount_minor end) as net
 from hotel_private.operational_money_rows r where r.company_id=c and r.property_id=p and r.currency=cur and r.cashier_shift_id=s.id and r.method='cash') m on true
 where s.company_id=c and s.property_id=p and s.currency=cur and s.closed_at is null
$$;
-- Central owners and financial directors can read a company-wide report.
-- A verified branch-bound employee cannot broaden their scope.
create function hotel_private.company_finance_reporter(c uuid) returns boolean
language sql stable security invoker set search_path='' as $$
 select hotel_private.branch_session(c,null,null) and not exists(select 1 from hotel_private.login_branches b where b.sid=(auth.jwt()->>'session_id')::uuid)
 and exists(select 1 from public.hotel_company_grants g join public.hotel_memberships m using(company_id,user_id)
 join public.hotel_companies co on co.id=m.company_id
 where g.company_id=c and g.user_id=auth.uid() and m.active and co.active and g.role in ('companyOwner','headOfficeAdmin','financeDirector')
 and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
$$;
create function hotel_private.finance_reporting(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare central boolean:=hotel_private.company_finance_reporter(c); whole boolean:=d->>'scope'='company'; anchor date; first_day date; last_day date; period text:=d->>'period'; pg int:=coalesce((d->>'page')::int,0); cat text:=coalesce(d->>'category','all'); tz text;
begin
 if auth.uid() is null or not exists(select 1 from public.hotel_properties h where h.company_id=c and h.id=p) or
 not coalesce(central or hotel_private.operational_finance_manager(c,p),false) or (whole and not central) then raise insufficient_privilege;end if;
 if period is null or period not in ('day','month','year') or d->>'scope' is null or d->>'scope' not in ('property','company') or pg not between 0 and 100000
 or cat not in ('all','payroll','cafe_supplier','electricity','water','operating_service','salary','worker_wages','room_supplies','maintenance','other') then raise invalid_parameter_value;end if;
 select h.time_zone into strict tz from public.hotel_properties h where h.company_id=c and h.id=p;
 anchor:=coalesce((d->>'anchor')::date,(now() at time zone tz)::date);
 if anchor<'2000-01-01'::date or anchor>'2100-12-31'::date then raise invalid_parameter_value;end if;
 first_day:=case period when 'day' then anchor when 'month' then date_trunc('month',anchor::timestamp)::date else date_trunc('year',anchor::timestamp)::date end;
 last_day:=case period when 'day' then first_day+1 when 'month' then (first_day+interval '1 month')::date else (first_day+interval '1 year')::date end;
 return (
 with hotels as materialized (
 select h.id,h.name,h.currency,h.active,h.time_zone,(first_day::timestamp at time zone h.time_zone) as starts,(last_day::timestamp at time zone h.time_zone) as ends
 from public.hotel_properties h where h.company_id=c and (whole or h.id=p)
 ), period_money as materialized (
 select m.* from hotel_private.operational_money_rows m join hotels h on h.id=m.property_id where m.company_id=c and m.recorded_at>=h.starts and m.recorded_at<h.ends
 ), all_vouchers as materialized (
 select e.*,h.name as hotel_name,v.reason as void_reason from hotel_private.operating_expenses e join hotels h on h.id=e.property_id
 left join hotel_private.operating_expense_voids v on v.expense_id=e.id
 where e.company_id=c and e.recorded_at>=h.starts and e.recorded_at<h.ends
 ), period_expenses as materialized (
 select * from all_vouchers e where e.void_reason is null
 ), hotel_currencies as (
 select h.id as property_id,h.currency from hotels h
 union select m.property_id,m.currency from period_money m
 union select m.property_id,m.currency from hotel_private.treasury_money_rows m join hotels h on h.id=m.property_id where m.company_id=c
 ), report_rows as (
 select h.id as property_id,h.name as hotel_name,h.active,hc.currency,
 coalesce(sum(m.amount_minor) filter(where m.kind='room_receipt'),0) as room,
 coalesce(sum(m.amount_minor) filter(where m.kind='cafe_receipt'),0) as cafe,
 coalesce(sum(m.amount_minor) filter(where m.kind='room_refund'),0) as refunds,
 coalesce(sum(m.amount_minor) filter(where m.kind='expense'),0) as expenses,
 coalesce(sum(m.amount_minor) filter(where m.kind='expense' and e.category='salary'),0) as salaries,
 coalesce(sum(m.amount_minor) filter(where m.kind='expense' and e.category='worker_wages'),0) as wages,
 coalesce(sum(case when m.kind in ('room_receipt','cafe_receipt') then m.amount_minor else -m.amount_minor end) filter(where m.method='cash'),0) as cash,
 coalesce(sum(case when m.kind in ('room_receipt','cafe_receipt') then m.amount_minor else -m.amount_minor end) filter(where m.method='externalCard'),0) as card,
 coalesce(sum(case when m.kind in ('room_receipt','cafe_receipt') then m.amount_minor else -m.amount_minor end) filter(where m.method='bankTransfer'),0) as bank
 from hotel_currencies hc join hotels h on h.id=hc.property_id
 left join period_money m on m.property_id=h.id and m.currency=hc.currency
 left join period_expenses e on m.kind='expense' and e.id=m.id and e.property_id=m.property_id
 group by h.id,h.name,h.active,hc.currency
 ), category_rows as (
 select e.property_id,e.hotel_name,e.currency,e.category,sum(e.amount_minor) as amount_minor,count(*) as vouchers
 from period_expenses e group by e.property_id,e.hotel_name,e.currency,e.category
 ), filtered_vouchers as materialized (
 select e.id,e.property_id,e.hotel_name,e.currency,e.category,e.description,e.payee,e.amount_minor,e.method,e.reference,e.recorded_at,e.cashier_shift_id is not null as drawer,e.void_reason
 from all_vouchers e where cat='all' or (cat='payroll' and e.category in ('salary','worker_wages')) or e.category=cat
 ), page_vouchers as (
 select * from filtered_vouchers order by recorded_at desc,id desc limit 100 offset pg*100
 )
 select jsonb_build_object('central',central,'scope',d->>'scope','period',period,'anchor',anchor,'from',first_day,'to',last_day-1,'category',cat,'page',pg,
 'properties',coalesce((select jsonb_agg(jsonb_build_object('id',h.id,'name',h.name,'currency',h.currency,'active',h.active) order by h.name,h.id) from public.hotel_properties h where h.company_id=c and (central or h.id=p)),'[]'::jsonb),
 'rows',coalesce((select jsonb_agg(to_jsonb(q)||jsonb_build_object('funds',hotel_private.treasury_balances(c,q.property_id,q.currency)) order by q.hotel_name,q.property_id,q.currency) from report_rows q),'[]'::jsonb),
 'categories',coalesce((select jsonb_agg(to_jsonb(q) order by q.hotel_name,q.currency,q.category) from category_rows q),'[]'::jsonb),
 'voucherCount',(select count(*) from filtered_vouchers),'vouchers',coalesce((select jsonb_agg(to_jsonb(q) order by q.recorded_at desc,q.id desc) from page_vouchers q),'[]'::jsonb))
 );
end $$;

create function hotel_private.treasury_operation(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare cur text; a uuid:=auth.uid(); op text:=d->>'op'; req uuid; src text:=d->>'fromMethod'; dst text:=d->>'toMethod';
 amount bigint; ref text:=d->>'reference'; why text:=btrim(d->>'reason'); prior jsonb; balances jsonb; available numeric; reserved numeric; old hotel_private.treasury_entries; pg int;
begin
 if a is null or not coalesce(hotel_private.operational_finance_manager(c,p),false) then raise insufficient_privilege;end if;
 select h.currency into strict cur from public.hotel_properties h where h.company_id=c and h.id=p and h.active;
 if op='read' then
 pg:=coalesce((d->>'page')::int,0);if pg not between 0 and 100000 then raise invalid_parameter_value;end if;
 balances:=hotel_private.treasury_balances(c,p,cur);reserved:=hotel_private.treasury_reserved_cash(c,p,cur);
 return jsonb_build_object('currency',cur,'balances',balances,'reservedCash',reserved,'availableCash',(balances->>'cash')::numeric-reserved,
 'openings',coalesce((select jsonb_agg(e.to_method order by e.to_method) from hotel_private.treasury_entries e where e.company_id=c and e.property_id=p and e.currency=cur and e.kind='opening'),'[]'::jsonb),
 'count',(select count(*) from hotel_private.treasury_entries e where e.company_id=c and e.property_id=p and e.currency=cur),'page',pg,
 'entries',coalesce((select jsonb_agg(to_jsonb(q) order by q.recorded_at desc,q.id desc) from (
 select e.id,e.kind,e.from_method,e.to_method,e.amount_minor,e.reference,e.reason,e.original_id,e.recorded_at,
 coalesce(u.email,e.actor::text) as employee,exists(select 1 from hotel_private.treasury_entries v where v.original_id=e.id) as reversed
 from hotel_private.treasury_entries e left join auth.users u on u.id=e.actor
 where e.company_id=c and e.property_id=p and e.currency=cur order by e.recorded_at desc,e.id desc limit 100 offset pg*100) q),'[]'::jsonb));
 end if;
 if op not in ('opening','transfer','reverse') or op is null or why is null or length(why) not between 1 and 500 or ref is null or ref !~ '^[A-Za-z0-9_.:-]{1,120}$' then raise invalid_parameter_value;end if;
 req:=(d->>'requestId')::uuid;if req is null then raise invalid_parameter_value;end if;
 perform hotel_private.lock_treasury(c,p);
 -- Keep idempotency separate from the existing operational command namespace.
 select r.command into prior from hotel_private.operational_finance_requests r where r.company_id=c and r.property_id=p and r.actor=a and r.request_id=req;
 if found then if prior is distinct from jsonb_build_object('treasury',d) then raise exception 'idempotency_conflict' using errcode='22023';end if;return jsonb_build_object('ok',true);end if;
 if op='reverse' then
 select * into strict old from hotel_private.treasury_entries e where e.company_id=c and e.property_id=p and e.currency=cur and e.id=(d->>'originalId')::uuid and e.kind='transfer';
 if exists(select 1 from hotel_private.treasury_entries e where e.original_id=old.id) then raise invalid_parameter_value;end if;
 src:=old.to_method;dst:=old.from_method;amount:=old.amount_minor;
 else amount:=(d->>'amountMinor')::bigint;end if;
 if dst is null or dst not in ('cash','externalCard','bankTransfer') or amount is null or amount not between 1 and 28000000000 then raise invalid_parameter_value;end if;
 if op<>'opening' then
 if src is null or src not in ('cash','externalCard','bankTransfer') or src=dst then raise invalid_parameter_value;end if;
 balances:=hotel_private.treasury_balances(c,p,cur);
 available:=case src when 'cash' then (balances->>'cash')::numeric-hotel_private.treasury_reserved_cash(c,p,cur)
 when 'externalCard' then (balances->>'card')::numeric else (balances->>'bank')::numeric end;
 if amount>available then raise exception 'insufficient_treasury_balance' using errcode='22023';end if;
 else src:=null;end if;
 insert into hotel_private.treasury_entries(id,company_id,property_id,actor,currency,kind,from_method,to_method,amount_minor,reference,reason,original_id)
 values(req,c,p,a,cur,case when op='reverse' then 'reversal' else op end,src,dst,amount,ref,why,case when op='reverse' then old.id end);
 insert into hotel_private.operational_finance_requests values(c,p,a,req,jsonb_build_object('treasury',d));
 return jsonb_build_object('ok',true);
end $$;
create function public.hotel_finance_reporting(c uuid,p uuid,d jsonb) returns jsonb
language sql stable security invoker set search_path='' as $$select hotel_private.finance_reporting(c,p,d)$$;
create function public.hotel_treasury_operation(c uuid,p uuid,d jsonb) returns jsonb
language sql security invoker set search_path='' as $$select hotel_private.treasury_operation(c,p,d)$$;
revoke all on function hotel_private.lock_treasury(uuid,uuid),hotel_private.guard_treasury_money(),hotel_private.treasury_balances(uuid,uuid,text),hotel_private.treasury_reserved_cash(uuid,uuid,text),hotel_private.company_finance_reporter(uuid),hotel_private.finance_reporting(uuid,uuid,jsonb),hotel_private.treasury_operation(uuid,uuid,jsonb),public.hotel_finance_reporting(uuid,uuid,jsonb),public.hotel_treasury_operation(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function hotel_private.finance_reporting(uuid,uuid,jsonb),hotel_private.treasury_operation(uuid,uuid,jsonb),public.hotel_finance_reporting(uuid,uuid,jsonb),public.hotel_treasury_operation(uuid,uuid,jsonb) to authenticated;
commit;

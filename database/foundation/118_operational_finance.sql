begin;
-- Operational hotel cashbook; no statutory general-ledger or payroll automation.
create function hotel_private.operational_finance_manager(c uuid,p uuid) returns boolean
language sql stable security invoker set search_path='' as $$
 select hotel_private.branch_session(c,p,null) and (hotel_private.can_record_settlement(c,p) or hotel_private.stock_manager(c,p))
$$;
create table hotel_private.cashier_shifts(
 id uuid primary key, company_id uuid not null, property_id uuid not null, actor uuid not null,
 currency text not null, opened_at timestamptz not null default clock_timestamp(),
 opening_minor bigint not null check(opening_minor between 0 and 28000000000),
 closed_at timestamptz, counted_minor bigint check(counted_minor between 0 and 28000000000),
 expected_minor bigint, close_reason text check(length(close_reason)<=500), closing_totals jsonb,
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 unique(company_id,property_id,actor,id),
 check((closed_at is null and counted_minor is null and expected_minor is null and closing_totals is null) or
 (closed_at is not null and counted_minor is not null and expected_minor is not null and closing_totals is not null))
);
create unique index cashier_one_open_shift on hotel_private.cashier_shifts(company_id,property_id,actor) where closed_at is null;
create table hotel_private.operating_expenses(
 id uuid primary key,company_id uuid not null,property_id uuid not null,actor uuid not null,
 category text not null check(category in ('cafe_supplier','electricity','water','operating_service','salary','worker_wages','room_supplies','maintenance','other')),
 description text not null check(length(btrim(description)) between 1 and 500),
 payee text not null check(length(btrim(payee)) between 1 and 120),
 amount_minor bigint not null check(amount_minor between 1 and 28000000000),currency text not null,
 method text not null check(method in ('cash','bankTransfer','externalCard')),
 reference text not null check(reference ~ '^[A-Za-z0-9_.:-]{1,120}$'),
 cashier_shift_id uuid, recorded_at timestamptz not null default clock_timestamp(),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 foreign key(company_id,property_id,actor,cashier_shift_id) references hotel_private.cashier_shifts(company_id,property_id,actor,id),
 unique(company_id,property_id,method,reference),check(cashier_shift_id is null or method='cash')
);
create table hotel_private.operating_expense_voids(
 id uuid primary key,expense_id uuid not null unique references hotel_private.operating_expenses(id),actor uuid not null,
 reason text not null check(length(btrim(reason)) between 1 and 500),voided_at timestamptz not null default clock_timestamp()
);
create table hotel_private.reservation_extra_entries(
 id uuid primary key,company_id uuid not null,property_id uuid not null,reservation_id uuid not null,actor uuid not null,
 title text not null check(length(btrim(title)) between 1 and 120),quantity int not null check(quantity between 1 and 999),
 unit_minor bigint not null check(unit_minor between 1 and 28000000000),amount_minor bigint generated always as (quantity*unit_minor) stored check(amount_minor between 1 and 28000000000),
 currency text not null,kind text not null check(kind in ('extra_charge','extra_credit')),
 original_id uuid unique references hotel_private.reservation_extra_entries(id),
 occurred_at timestamptz not null default clock_timestamp(),
 check((kind='extra_charge' and original_id is null) or (kind='extra_credit' and original_id is not null)),
 foreign key(company_id,property_id,reservation_id) references hotel_private.reservations(company_id,property_id,id)
);
create index operational_extra_reservation on hotel_private.reservation_extra_entries(company_id,property_id,reservation_id);
create table hotel_private.operational_finance_requests(
 company_id uuid not null,property_id uuid not null,actor uuid not null,request_id uuid not null,command jsonb not null,
 primary key(company_id,property_id,actor,request_id)
);
do $$declare rel text; begin
 foreach rel in array array['cashier_shifts','operating_expenses','operating_expense_voids','reservation_extra_entries','operational_finance_requests'] loop
 execute format('alter table hotel_private.%I enable row level security',rel);
 execute format('revoke all on hotel_private.%I from public,anon,authenticated,service_role',rel);
 end loop;
 foreach rel in array array['operating_expenses','operating_expense_voids','reservation_extra_entries','operational_finance_requests'] loop
 execute format('create trigger immutable_finance before update or delete or truncate on hotel_private.%I for each statement execute function hotel_private.pi07_immutable()',rel);
 end loop;
end $$;
alter table hotel_private.reservation_settlement_entries add column cashier_shift_id uuid,
 add foreign key(company_id,property_id,recorded_by,cashier_shift_id) references hotel_private.cashier_shifts(company_id,property_id,actor,id);
alter table hotel_private.cafe_receipts add column cashier_shift_id uuid,
 add foreign key(company_id,property_id,recorded_by,cashier_shift_id) references hotel_private.cashier_shifts(company_id,property_id,actor,id);
create index room_shift_records on hotel_private.reservation_settlement_entries(cashier_shift_id);
create index cafe_shift_records on hotel_private.cafe_receipts(cashier_shift_id);
create function hotel_private.lock_cashier_shift(c uuid,p uuid,a uuid,cur text) returns uuid
language plpgsql security invoker set search_path='' as $$
declare sid uuid;
begin
 select s.id into sid from hotel_private.cashier_shifts s where s.company_id=c and s.property_id=p and s.actor=a and s.currency=cur and s.closed_at is null for update;
 if sid is null then raise exception 'open_cashier_shift_required' using errcode='22023'; end if;
 return sid;
end $$;
create function hotel_private.attach_cashier_shift() returns trigger language plpgsql security definer set search_path='' as $$
begin
 -- Accounting correction rows do not move cash; the original remains attributed to its own shift.
 if tg_table_name='reservation_settlement_entries' then
 if new.reversal_of is not null then return new; end if;
 end if;
 new.cashier_shift_id:=hotel_private.lock_cashier_shift(new.company_id,new.property_id,new.recorded_by,new.currency);
 if tg_table_name='cafe_receipts' then
 insert into hotel_private.payment_reference_claims values(new.company_id,new.property_id,case when new.method='terminal' then 'externalCard' else 'cash' end,new.reference);
 end if;
 return new;
end $$;
-- Retain old receipts without inventing historical shift assignments.
insert into hotel_private.payment_reference_claims select company_id,property_id,case when method='terminal' then 'externalCard' else 'cash' end,reference from hotel_private.cafe_receipts on conflict do nothing;
create trigger attach_cashier_shift before insert on hotel_private.reservation_settlement_entries for each row execute function hotel_private.attach_cashier_shift();
create trigger attach_cashier_shift before insert on hotel_private.cafe_receipts for each row execute function hotel_private.attach_cashier_shift();
alter table hotel_private.reservation_subledger drop constraint reservation_subledger_source_kind_check,drop constraint reservation_subledger_check1;
alter table hotel_private.reservation_subledger add check(source_kind in ('initial_charge','date_adjustment','receipt','refund','cancellation_credit','extra_charge','extra_credit')),
 add check((source_kind in ('initial_charge','extra_charge') and debit_account='booking_receivable' and credit_account='contracted_stay')
 or (source_kind='date_adjustment' and ((debit_account='booking_receivable' and credit_account='contracted_stay') or (debit_account='contracted_stay' and credit_account='booking_receivable')))
 or (source_kind='receipt' and debit_account='receipt_clearing' and credit_account='booking_receivable')
 or (source_kind='refund' and debit_account='booking_receivable' and credit_account='receipt_clearing')
 or (source_kind in ('cancellation_credit','extra_credit') and debit_account='contracted_stay' and credit_account='booking_receivable'));
create or replace view hotel_private.reservation_posting_sources as
 select q.company_id,q.property_id,q.reservation_id,'initial_charge'::text as source_kind,q.reservation_id as source_id,q.currency,
 'booking_receivable'::text as debit_account,'contracted_stay'::text as credit_account,q.initial_total_minor as amount_minor,b.created_at as occurred_at
 from hotel_private.reservation_prices q join hotel_private.reservations b on b.id=q.reservation_id and b.company_id=q.company_id and b.property_id=q.property_id
 union all
 select x.company_id,x.property_id,x.reservation_id,'date_adjustment',x.amendment_id,x.currency,
 case when x.delta_minor>=0 then 'booking_receivable' else 'contracted_stay' end,
 case when x.delta_minor>=0 then 'contracted_stay' else 'booking_receivable' end,abs(x.delta_minor),a.changed_at
 from hotel_private.reservation_price_adjustments x join hotel_private.reservation_date_changes a on a.id=x.amendment_id
 union all
 select e.company_id,e.property_id,e.reservation_id,e.kind,e.id,e.currency,
 case when e.kind='receipt' then 'receipt_clearing' else 'booking_receivable' end,
 case when e.kind='receipt' then 'booking_receivable' else 'receipt_clearing' end,e.amount_minor,e.recorded_at
 from hotel_private.reservation_settlement_entries e
 union all select v.company_id,v.property_id,v.reservation_id,'cancellation_credit',v.id,v.currency,'contracted_stay','booking_receivable',v.amount_minor,v.occurred_at from hotel_private.reservation_cancellation_credits v
 union all select e.company_id,e.property_id,e.reservation_id,e.kind,e.id,e.currency,
 case when e.kind='extra_charge' then 'booking_receivable' else 'contracted_stay' end,
 case when e.kind='extra_charge' then 'contracted_stay' else 'booking_receivable' end,e.amount_minor,e.occurred_at
 from hotel_private.reservation_extra_entries e;
create function hotel_private.post_extra_source() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into hotel_private.reservation_subledger(company_id,property_id,reservation_id,source_kind,source_id,currency,debit_account,credit_account,amount_minor,occurred_at)
 select company_id,property_id,reservation_id,source_kind,source_id,currency,debit_account,credit_account,amount_minor,occurred_at from hotel_private.reservation_posting_sources where source_kind=new.kind and source_id=new.id;
 return new;
end $$;
create trigger post_extra_source after insert on hotel_private.reservation_extra_entries for each row execute function hotel_private.post_extra_source();
create or replace function hotel_private.settlement_summary_internal(c uuid,p uuid,res uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('currency',q.currency,'totalMinor',(case when v.reservation_id is not null then 0 else q.total_minor+x.extra end),'roomBaseMinor',q.total_minor,'extrasMinor',x.extra,'recordedReceiptsMinor',s.receipts,'recordedRefundsMinor',s.refunds,
 'recordedNetMinor',s.receipts-s.refunds,
 'dueMinor',case when (b.status in ('hold','confirmed') or v.reservation_id is not null) then greatest((case when v.reservation_id is not null then 0 else q.total_minor+x.extra end)-s.receipts+s.refunds,0) end,
 'creditMinor',case when (b.status in ('hold','confirmed') or v.reservation_id is not null) then greatest(s.receipts-s.refunds-(case when v.reservation_id is not null then 0 else q.total_minor+x.extra end),0) end,
 'reviewRequired',(b.status not in ('hold','confirmed') and v.reservation_id is null))
 from hotel_private.reservations b join hotel_private.reservation_prices q on q.reservation_id=b.id
 left join hotel_private.reservation_cancellation_credits v on v.reservation_id=b.id
 cross join lateral(select coalesce(sum(case when e.kind='extra_charge' then e.amount_minor else -e.amount_minor end),0) as extra
 from hotel_private.reservation_extra_entries e where e.company_id=c and e.property_id=p and e.reservation_id=res) x
 cross join lateral(select coalesce(sum(e.amount_minor) filter(where e.kind='receipt'),0) as receipts,
 coalesce(sum(e.amount_minor) filter(where e.kind='refund'),0) as refunds
 from hotel_private.reservation_settlement_entries e where e.company_id=c and e.property_id=p and e.reservation_id=res and e.reversal_of is null and not exists(select 1 from hotel_private.reservation_settlement_entries v where v.reversal_of=e.id)) s
 where b.company_id=c and b.property_id=p and b.id=res
$$;


create or replace function hotel_private.record_reservation_settlement(c uuid,p uuid,res uuid,req uuid,entry_kind text,amount bigint,entry_currency text,entry_method text,reference text)
returns uuid language plpgsql security definer set search_path='' as $$
declare prior hotel_private.reservation_settlement_entries%rowtype; summary jsonb; result uuid;
begin
 if not hotel_private.branch_session(c,p,null) or not (hotel_private.operational_finance_manager(c,p) or (entry_kind='receipt' and hotel_private.can_manage_stays(c,p))) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if req is null or res is null or entry_kind is null or entry_kind not in ('receipt','refund') or amount is null or amount not between 1 and 28000000000 or entry_currency is null or entry_method is null or entry_method not in ('cash','bankTransfer','externalCard') or reference is null or reference !~ '^[A-Za-z0-9_.:-]{1,120}$' then raise exception 'invalid_settlement' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('settlement:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.reservation_settlement_entries e where e.company_id=c and e.property_id=p and e.request_id=req;
 if found then
 if prior.reservation_id<>res or prior.kind<>entry_kind or prior.amount_minor<>amount or prior.currency<>entry_currency or prior.method<>entry_method or prior.external_reference<>reference or prior.recorded_by<>auth.uid() then raise exception 'idempotency_conflict' using errcode='22023'; end if;
 return prior.id;
 end if;
 perform 1 from hotel_private.reservations b where b.company_id=c and b.property_id=p and b.id=res for update;
 if not found then raise exception 'settlement_unavailable' using errcode='22023'; end if;
 summary:=hotel_private.settlement_summary_internal(c,p,res);
 if summary is null or (summary->>'reviewRequired')::boolean or summary->>'currency' is distinct from entry_currency then raise exception 'settlement_unavailable' using errcode='22023'; end if;
 if (entry_kind='receipt' and amount>(summary->>'dueMinor')::bigint) or (entry_kind='refund' and amount>(summary->>'creditMinor')::bigint) then raise exception 'settlement_exceeds_balance' using errcode='22023'; end if;
 insert into hotel_private.reservation_settlement_entries(company_id,property_id,reservation_id,currency,kind,amount_minor,method,external_reference,request_id,recorded_by)
 values(c,p,res,entry_currency,entry_kind,amount,entry_method,reference,req,auth.uid()) returning id into result;
 return result;
end $$;
create or replace function hotel_private.finance_settlement_worklist(c uuid,p uuid)
returns table(reservation_id uuid,arrival date,departure date,status text,summary jsonb)
language plpgsql stable security definer set search_path='' as $$
begin
 if not hotel_private.branch_session(c,p,null) or not (hotel_private.operational_finance_manager(c,p) or hotel_private.can_manage_stays(c,p)) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 return query select b.id,a.arrival,a.departure,b.status,hotel_private.settlement_summary_internal(c,p,b.id)
 from hotel_private.reservations b join hotel_private.room_allocations a on a.id=b.allocation_id and a.company_id=c and a.property_id=p
 join hotel_private.reservation_prices q on q.reservation_id=b.id and q.company_id=c and q.property_id=p
 where b.company_id=c and b.property_id=p
 order by b.created_at desc,b.id limit 100;
end $$;
create or replace function hotel_private.guest_folio_snapshot(c uuid,p uuid,res uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('room',hotel_private.settlement_summary_internal(c,p,res),
 'services',coalesce((select jsonb_agg(jsonb_build_object('currency',v.currency,'charged',v.charged,'collected',v.collected,'due',greatest(v.charged-v.collected,0)) order by v.currency)
 from (select j.currency,coalesce(sum(j.amount_minor) filter(where j.kind='cafe_charge'),0) as charged,coalesce(sum(j.amount_minor) filter(where j.kind='cafe_collection'),0) as collected from hotel_private.guest_service_posting_sources j where j.company_id=c and j.property_id=p and j.reservation_id=res group by j.currency) v),'[]'::jsonb),
 'extras',coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'title',e.title,'quantity',e.quantity,'amountMinor',e.amount_minor,'currency',e.currency,'credited',exists(select 1 from hotel_private.reservation_extra_entries x where x.original_id=e.id)) order by e.occurred_at) from hotel_private.reservation_extra_entries e where e.company_id=c and e.property_id=p and e.reservation_id=res and e.kind='extra_charge'),'[]'::jsonb),
 'outstandingItems',coalesce((select sum(t.qty-t.returned_qty) from hotel_private.guest_tickets t where t.res=$3 and t.kind='supply' and t.returnable and t.state='done'),0),
 'pendingOrders',coalesce((select count(*) from hotel_private.guest_tickets t where t.res=$3 and t.kind='cafe' and t.state in ('open','exception','sent','delivered')),0),
 'consumptionSources',(select count(*) from hotel_private.guest_consumption_events e where e.company_id=c and e.property_id=p and e.reservation_id=res))
$$;
-- Effective recorded transactions. Group collections are counted once via their allocations.
create view hotel_private.operational_money_rows as
 select e.id,e.company_id,e.property_id,e.recorded_by as actor,e.cashier_shift_id,e.currency,
 case when e.kind='receipt' then 'room_receipt' else 'room_refund' end as kind,e.method,e.amount_minor,e.recorded_at,e.reservation_id,e.external_reference as reference
 from hotel_private.reservation_settlement_entries e where e.reversal_of is null and not exists(select 1 from hotel_private.reservation_settlement_entries v where v.reversal_of=e.id)
 union all
 select e.id,e.company_id,e.property_id,e.recorded_by,e.cashier_shift_id,e.currency,'cafe_receipt',case when e.method='terminal' then 'externalCard' else 'cash' end,e.amount_minor,e.recorded_at,t.res,e.reference
 from hotel_private.cafe_receipts e join hotel_private.guest_tickets t on t.id=e.ticket
 union all
 select e.id,e.company_id,e.property_id,e.actor,e.cashier_shift_id,e.currency,'expense',e.method,e.amount_minor,e.recorded_at,null::uuid,e.reference
 from hotel_private.operating_expenses e where not exists(select 1 from hotel_private.operating_expense_voids v where v.expense_id=e.id);
create function hotel_private.operational_totals(c uuid,p uuid,cur text,a uuid,sid uuid,start_at timestamptz,end_at timestamptz) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('room',coalesce(sum(m.amount_minor) filter(where m.kind='room_receipt'),0),
 'cafe',coalesce(sum(m.amount_minor) filter(where m.kind='cafe_receipt'),0),
 'refunds',coalesce(sum(m.amount_minor) filter(where m.kind='room_refund'),0),
 'expenses',coalesce(sum(m.amount_minor) filter(where m.kind='expense'),0),
 'cash',coalesce(sum(case when m.kind in ('room_receipt','cafe_receipt') then m.amount_minor else -m.amount_minor end) filter(where m.method='cash'),0),
 'card',coalesce(sum(case when m.kind in ('room_receipt','cafe_receipt') then m.amount_minor else -m.amount_minor end) filter(where m.method='externalCard'),0),
 'bank',coalesce(sum(case when m.kind in ('room_receipt','cafe_receipt') then m.amount_minor else -m.amount_minor end) filter(where m.method='bankTransfer'),0))
 from hotel_private.operational_money_rows m where m.company_id=c and m.property_id=p and m.currency=cur
 and (a is null or m.actor=a) and (sid is null or m.cashier_shift_id=sid)
 and (start_at is null or m.recorded_at>=start_at) and (end_at is null or m.recorded_at<end_at)
$$;
create function hotel_private.operational_finance(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare a uuid:=auth.uid(); op text:=d->>'op'; mgr boolean:=hotel_private.operational_finance_manager(c,p);
 cur text; tz text; dy date; start_at timestamptz; end_at timestamptz; sid uuid; req uuid; prior jsonb; t jsonb; sh hotel_private.cashier_shifts;
 res uuid; amount bigint; price bigint; qty int; title text; why text; method text; ref text; ex hotel_private.reservation_extra_entries; summary jsonb;
begin
 if not hotel_private.branch_session(c,p,null) or not (mgr or hotel_private.can_manage_stays(c,p)) then raise insufficient_privilege;end if;
 select pr.currency,pr.time_zone into strict cur,tz from public.hotel_properties pr where pr.company_id=c and pr.id=p and pr.active;
 if op='read' then
 dy:=coalesce((nullif(d->>'day',''))::date,(now() at time zone tz)::date);
 start_at:=dy::timestamp at time zone tz; end_at:=(dy+1)::timestamp at time zone tz;
 return jsonb_build_object('manager',mgr,'currency',cur,'day',dy,'actor',a,
 'totals',hotel_private.operational_totals(c,p,cur,case when mgr then null else a end,null,start_at,end_at),
 'shifts',coalesce((select jsonb_agg(to_jsonb(q) order by q.opened_at desc) from (
 select s.id,s.actor,coalesce(u.email,s.actor::text) as employee,s.opened_at,s.closed_at,s.opening_minor,s.counted_minor,s.expected_minor,s.close_reason,
 coalesce(s.closing_totals,hotel_private.operational_totals(c,p,cur,s.actor,s.id,null,null)) as totals,
 (case when s.closed_at is not null then s.expected_minor else s.opening_minor+(hotel_private.operational_totals(c,p,cur,s.actor,s.id,null,null)->>'cash')::bigint end) as expected
 from hotel_private.cashier_shifts s left join auth.users u on u.id=s.actor where s.company_id=c and s.property_id=p and s.currency=cur and (mgr or s.actor=a)
 and (s.closed_at is null or (s.opened_at<end_at and s.closed_at>=start_at)) order by s.opened_at desc limit 100) q),'[]'::jsonb),
 'expenses',case when mgr then coalesce((select jsonb_agg(to_jsonb(q) order by q.recorded_at desc) from (
 select e.id,e.category,e.description,e.payee,e.amount_minor,e.method,e.reference,e.recorded_at,e.cashier_shift_id is not null as drawer,v.reason as void_reason
 from hotel_private.operating_expenses e left join hotel_private.operating_expense_voids v on v.expense_id=e.id
 where e.company_id=c and e.property_id=p and e.currency=cur and e.recorded_at>=start_at and e.recorded_at<end_at order by e.recorded_at desc limit 200) q),'[]'::jsonb) else '[]'::jsonb end,
 'stays',coalesce((select jsonb_agg(to_jsonb(q)) from (select b.id,b.guest_name,b.status,
 exists(select 1 from hotel_private.reservation_stays s where s.reservation_id=b.id and s.checked_out_at is null) as in_house,
 not exists(select 1 from hotel_private.reservation_group_members g where g.reservation_id=b.id) as individual,
 hotel_private.guest_folio_snapshot(c,p,b.id) as folio
 from hotel_private.reservations b join hotel_private.reservation_prices pr on pr.reservation_id=b.id
 where b.company_id=c and b.property_id=p and pr.currency=cur
 order by exists(select 1 from hotel_private.reservation_stays s where s.reservation_id=b.id and s.checked_out_at is null) desc,b.created_at desc limit 100) q),'[]'::jsonb),
 'unassigned',coalesce((select sum(m.amount_minor) from hotel_private.operational_money_rows m where m.company_id=c and m.property_id=p and m.currency=cur and m.kind<>'expense' and m.cashier_shift_id is null and (mgr or m.actor=a) and m.recorded_at>=start_at and m.recorded_at<end_at),0),
 'entries',coalesce((select jsonb_agg(to_jsonb(q) order by q.recorded_at desc) from (
 select m.id,m.kind,m.method,m.amount_minor,m.reference,m.recorded_at,m.cashier_shift_id,coalesce(u.email,m.actor::text) as employee,b.guest_name
 from hotel_private.operational_money_rows m left join auth.users u on u.id=m.actor left join hotel_private.reservations b on b.id=m.reservation_id
 where m.company_id=c and m.property_id=p and m.currency=cur and (mgr or m.actor=a) and m.recorded_at>=start_at and m.recorded_at<end_at
 order by m.recorded_at desc limit 200) q),'[]'::jsonb));
 end if;
 req:=(d->>'requestId')::uuid;if req is null then raise invalid_parameter_value;end if;
 perform pg_advisory_xact_lock(hashtextextended('operational-finance:'||c||':'||p||':'||a||':'||req,0));
 select r.command into prior from hotel_private.operational_finance_requests r where r.company_id=c and r.property_id=p and r.actor=a and r.request_id=req;
 if found then if prior is distinct from d then raise exception 'idempotency_conflict' using errcode='22023';end if;return jsonb_build_object('ok',true);end if;
 amount:=(d->>'amountMinor')::bigint;why:=nullif(btrim(d->>'reason'),'');method:=d->>'method';ref:=d->>'reference';
 if op='openShift' then
 insert into hotel_private.cashier_shifts(id,company_id,property_id,actor,currency,opening_minor) values(req,c,p,a,cur,amount);
 elsif op='closeShift' then
 select * into strict sh from hotel_private.cashier_shifts s where s.company_id=c and s.property_id=p and s.actor=a and s.id=(d->>'shiftId')::uuid and s.closed_at is null for update;
 t:=hotel_private.operational_totals(c,p,cur,a,sh.id,null,null);
 if amount is null or amount not between 0 and 28000000000 or (amount<>sh.opening_minor+(t->>'cash')::bigint and why is null) then raise exception 'cash_count_or_reason_required' using errcode='22023';end if;
 update hotel_private.cashier_shifts set closed_at=clock_timestamp(),counted_minor=amount,expected_minor=sh.opening_minor+(t->>'cash')::bigint,close_reason=why,closing_totals=t where id=sh.id;
 elsif op='expense' then
 if not mgr then raise insufficient_privilege;end if;
 if coalesce((d->>'drawer')::boolean,false) then
 if method<>'cash' then raise invalid_parameter_value;end if; sid:=hotel_private.lock_cashier_shift(c,p,a,cur);
 end if;
 insert into hotel_private.payment_reference_claims values(c,p,method,ref);
 insert into hotel_private.operating_expenses(id,company_id,property_id,actor,category,description,payee,amount_minor,currency,method,reference,cashier_shift_id)
 values(req,c,p,a,d->>'category',d->>'description',d->>'payee',amount,cur,method,ref,sid);
 elsif op='voidExpense' then
 if not mgr then raise insufficient_privilege;end if;
 -- A corrected drawer expense is only editable while the original shift is open.
 select e.cashier_shift_id into sid from hotel_private.operating_expenses e where e.company_id=c and e.property_id=p and e.id=(d->>'expenseId')::uuid;
 if not found then raise invalid_parameter_value;end if;
 if sid is not null then perform 1 from hotel_private.cashier_shifts s where s.id=sid and s.closed_at is null for update;if not found then raise invalid_parameter_value;end if;end if;
 insert into hotel_private.operating_expense_voids(id,expense_id,actor,reason) values(req,(d->>'expenseId')::uuid,a,why);
 elsif op in ('addExtra','creditExtra') then
 res:=(d->>'reservationId')::uuid;
 perform 1 from hotel_private.reservations b where b.company_id=c and b.property_id=p and b.id=res and b.status='confirmed' for update;
 if not found or exists(select 1 from hotel_private.reservation_group_members g where g.reservation_id=res) then raise invalid_parameter_value;end if;
 summary:=hotel_private.settlement_summary_internal(c,p,res);
 if summary is null or summary->>'currency'<>cur then raise invalid_parameter_value;end if;
 if op='addExtra' then
 if not exists(select 1 from hotel_private.reservation_stays s where s.company_id=c and s.property_id=p and s.reservation_id=res and s.checked_out_at is null) then raise invalid_parameter_value;end if;
 qty:=(d->>'quantity')::int;price:=(d->>'unitMinor')::bigint;title:=btrim(d->>'title');
 if qty is null or qty not between 1 and 999 or price is null or price not between 1 and 28000000000 or (summary->>'totalMinor')::bigint+qty*price>28000000000 then raise invalid_parameter_value;end if;
 insert into hotel_private.reservation_extra_entries(id,company_id,property_id,reservation_id,actor,title,quantity,unit_minor,currency,kind) values(req,c,p,res,a,title,qty,price,cur,'extra_charge');
 else
 if not mgr or why is null then raise insufficient_privilege;end if;
 select * into strict ex from hotel_private.reservation_extra_entries e where e.company_id=c and e.property_id=p and e.reservation_id=res and e.id=(d->>'extraId')::uuid and e.kind='extra_charge';
 insert into hotel_private.reservation_extra_entries(id,company_id,property_id,reservation_id,actor,title,quantity,unit_minor,currency,kind,original_id) values(req,c,p,res,a,ex.title,ex.quantity,ex.unit_minor,cur,'extra_credit',ex.id);
 end if;
 elsif op in ('receipt','refund') then
 if op='refund' and not mgr then raise insufficient_privilege;end if;
 perform hotel_private.record_reservation_settlement(c,p,(d->>'reservationId')::uuid,req,op,amount,cur,method,ref);
 else raise invalid_parameter_value;end if;
 insert into hotel_private.operational_finance_requests values(c,p,a,req,d);
 return jsonb_build_object('ok',true);
end $$;
create function public.hotel_operational_finance(c uuid,p uuid,d jsonb) returns jsonb
language sql security invoker set search_path='' as $$select hotel_private.operational_finance(c,p,d)$$;
revoke all on hotel_private.operational_money_rows from public,anon,authenticated,service_role;
revoke all on function hotel_private.operational_finance_manager(uuid,uuid),hotel_private.lock_cashier_shift(uuid,uuid,uuid,text),hotel_private.attach_cashier_shift(),hotel_private.post_extra_source(),hotel_private.operational_totals(uuid,uuid,text,uuid,uuid,timestamptz,timestamptz),hotel_private.operational_finance(uuid,uuid,jsonb),public.hotel_operational_finance(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function hotel_private.operational_finance(uuid,uuid,jsonb),public.hotel_operational_finance(uuid,uuid,jsonb) to authenticated;
create or replace function hotel_private.reservation_settlement_summary(c uuid,p uuid,res uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if not hotel_private.current_session_exists() or not (hotel_private.operational_finance_manager(c,p) or hotel_private.can_allocate_room(auth.uid(),c,p) or hotel_private.owns_booking(c,p,res)) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 return hotel_private.settlement_summary_internal(c,p,res);
end $$;
create or replace function hotel_private.reservation_financial_statement(c uuid,p uuid,res uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare balance jsonb; postings jsonb; net numeric; issue_count bigint;
begin
 if not hotel_private.current_session_exists() or not (hotel_private.operational_finance_manager(c,p) or hotel_private.can_allocate_room(auth.uid(),c,p) or hotel_private.owns_booking(c,p,res)) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 balance:=hotel_private.settlement_summary_internal(c,p,res);
 if balance is null then return null; end if;
 select coalesce(sum(case when j.debit_account='booking_receivable' then j.amount_minor when j.credit_account='booking_receivable' then -j.amount_minor else 0 end),0)
 into net from hotel_private.reservation_subledger j where j.company_id=c and j.property_id=p and j.reservation_id=res;
 -- Exact source-to-posting comparison, detects missing/extra/mismatched entries.
 select count(*) into issue_count from
 (select * from hotel_private.reservation_posting_sources x where x.company_id=c and x.property_id=p and x.reservation_id=res) s
 full join
 (select * from hotel_private.reservation_subledger x where x.company_id=c and x.property_id=p and x.reservation_id=res) j
 on j.source_kind=s.source_kind and j.source_id=s.source_id
 where s.source_id is null or j.id is null or (j.currency,j.debit_account,j.credit_account,j.amount_minor,j.occurred_at) is distinct from (s.currency,s.debit_account,s.credit_account,s.amount_minor,s.occurred_at);
 select coalesce(jsonb_agg(to_jsonb(x) order by x.occurred_at,x.id),'[]'::jsonb) into postings from (
 select j.id,j.source_kind,j.amount_minor,j.currency,j.occurred_at,j.debit_account,j.credit_account,exists(select 1 from hotel_private.reservation_settlement_entries e where e.id=j.source_id and e.reversal_of is not null and j.source_kind in ('receipt','refund')) as is_correction
 from hotel_private.reservation_subledger j where j.company_id=c and j.property_id=p and j.reservation_id=res
 order by j.occurred_at desc,j.id desc limit 200) x;
 return jsonb_build_object('summary',balance,'ledgerNetMinor',net,'reconciled',issue_count=0 and net=(balance->>'totalMinor')::numeric-(balance->>'recordedNetMinor')::numeric,'postings',postings,
 'truncated',(select count(*)>200 from hotel_private.reservation_subledger j where j.company_id=c and j.property_id=p and j.reservation_id=res),'documentType','reservation_statement');
end $$;
commit;

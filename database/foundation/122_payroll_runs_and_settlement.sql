begin;

-- First-class property payroll. Employee identities reuse hotel memberships and the
-- established workforce directory; this migration adds only payroll-specific records.
alter table hotel_private.finance_account_movements
 drop constraint finance_account_movements_movement_kind_check;
alter table hotel_private.finance_account_movements
 add constraint finance_account_movements_movement_kind_check
 check(movement_kind in (
  'opening','operational_receipt','operational_refund','operational_expense',
  'petty_cash_expense','payroll_payment','reversal','transfer_in','transfer_out','transfer_fee'
 ));

create table hotel_private.payroll_runs(
 id uuid primary key,
 company_id uuid not null,
 property_id uuid not null,
 period_start date not null,
 period_end date not null,
 currency text not null,
 status text not null default 'draft' check(status in ('draft','accrued','partially_paid','paid','voided')),
 total_gross_minor bigint not null default 0 check(total_gross_minor between 0 and 28000000000),
 total_deductions_minor bigint not null default 0 check(total_deductions_minor between 0 and 28000000000),
 total_advance_recovery_minor bigint not null default 0 check(total_advance_recovery_minor between 0 and 28000000000),
 total_employer_contributions_minor bigint not null default 0 check(total_employer_contributions_minor between 0 and 28000000000),
 total_net_minor bigint not null default 0 check(total_net_minor between 0 and 28000000000),
 total_cost_minor bigint not null default 0 check(total_cost_minor between 0 and 28000000000),
 created_by uuid not null,
 created_at timestamptz not null default clock_timestamp(),
 accrued_by uuid,
 accrued_at timestamptz,
 unique(company_id,property_id,id),
 unique(company_id,property_id,period_start,period_end),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 check(period_end>=period_start),
 check((status='draft' and accrued_at is null and accrued_by is null)
    or (status<>'draft' and accrued_at is not null and accrued_by is not null))
);
create index payroll_runs_property_period_idx on hotel_private.payroll_runs(company_id,property_id,period_start desc);

create table hotel_private.payroll_lines(
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null,
 property_id uuid not null,
 run_id uuid not null,
 employee_id uuid not null,
 employee_name text not null check(length(btrim(employee_name)) between 1 and 160),
 base_minor bigint not null check(base_minor between 0 and 28000000000),
 allowances_minor bigint not null default 0 check(allowances_minor between 0 and 28000000000),
 overtime_minor bigint not null default 0 check(overtime_minor between 0 and 28000000000),
 incentives_minor bigint not null default 0 check(incentives_minor between 0 and 28000000000),
 deductions_minor bigint not null default 0 check(deductions_minor between 0 and 28000000000),
 advance_recovery_minor bigint not null default 0 check(advance_recovery_minor between 0 and 28000000000),
 employer_contributions_minor bigint not null default 0 check(employer_contributions_minor between 0 and 28000000000),
 gross_minor bigint generated always as (base_minor+allowances_minor+overtime_minor+incentives_minor) stored,
 net_minor bigint generated always as (base_minor+allowances_minor+overtime_minor+incentives_minor-deductions_minor-advance_recovery_minor) stored,
 employer_cost_minor bigint generated always as (base_minor+allowances_minor+overtime_minor+incentives_minor+employer_contributions_minor) stored,
 created_by uuid not null,
 updated_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,id),
 unique(company_id,property_id,run_id,employee_id),
 foreign key(company_id,property_id,run_id) references hotel_private.payroll_runs(company_id,property_id,id),
 foreign key(company_id,employee_id) references public.hotel_memberships(company_id,user_id),
 check(base_minor+allowances_minor+overtime_minor+incentives_minor<=28000000000),
 check(base_minor+allowances_minor+overtime_minor+incentives_minor>=deductions_minor+advance_recovery_minor),
 check(base_minor+allowances_minor+overtime_minor+incentives_minor+employer_contributions_minor<=28000000000)
);
create index payroll_lines_run_idx on hotel_private.payroll_lines(company_id,property_id,run_id,employee_name);

create table hotel_private.payroll_payments(
 id uuid primary key,
 company_id uuid not null,
 property_id uuid not null,
 run_id uuid not null,
 account_id uuid not null,
 amount_minor bigint not null check(amount_minor between 1 and 28000000000),
 currency text not null,
 reference text not null check(reference ~ '^[A-Za-z0-9_.:-]{1,120}$'),
 paid_by uuid not null,
 paid_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,id),
 unique(company_id,property_id,reference),
 foreign key(company_id,property_id,run_id) references hotel_private.payroll_runs(company_id,property_id,id),
 foreign key(company_id,property_id,account_id) references hotel_private.finance_accounts(company_id,property_id,id)
);
create index payroll_payments_run_idx on hotel_private.payroll_payments(company_id,property_id,run_id,paid_at);

create table hotel_private.payroll_events(
 company_id uuid not null,
 property_id uuid not null,
 run_id uuid not null,
 request_id uuid not null,
 actor_id uuid not null,
 action text not null check(action in ('created','line_saved','accrued','payment_recorded','voided')),
 reason text not null check(length(btrim(reason)) between 1 and 500),
 occurred_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,request_id),
 foreign key(company_id,property_id,run_id) references hotel_private.payroll_runs(company_id,property_id,id)
);

create table hotel_private.payroll_control_requests(
 company_id uuid not null,
 property_id uuid not null,
 actor_id uuid not null,
 request_id uuid not null,
 command jsonb not null,
 created_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,actor_id,request_id)
);

do $$declare rel text; begin
 foreach rel in array array['payroll_runs','payroll_lines','payroll_payments','payroll_events','payroll_control_requests'] loop
  execute format('alter table hotel_private.%I enable row level security',rel);
  execute format('revoke all on hotel_private.%I from public,anon,authenticated,service_role',rel);
 end loop;
 foreach rel in array array['payroll_payments','payroll_events','payroll_control_requests'] loop
  execute format('create trigger immutable_payroll before update or delete or truncate on hotel_private.%I for each statement execute function hotel_private.pi07_immutable()',rel);
 end loop;
end $$;

create function hotel_private.payroll_manager(c uuid,p uuid)
returns boolean language sql stable security definer set search_path=''
as $$
 select hotel_private.branch_session(c,p,null)
  and (
   hotel_private.workforce_manager(c,p)
   or exists(
    select 1 from public.hotel_company_grants g
    join public.hotel_memberships m on m.company_id=g.company_id and m.user_id=g.user_id and m.active
    where g.company_id=c and g.user_id=auth.uid()
     and g.role in ('financeDirector','companyOwner','headOfficeAdmin','hrManager')
     and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())
   )
  )
$$;

create function hotel_private.guard_payroll_line_draft()
returns trigger language plpgsql security definer set search_path=''
as $$
declare run_status text;
begin
 select r.status into run_status from hotel_private.payroll_runs r
 where r.company_id=coalesce(new.company_id,old.company_id)
  and r.property_id=coalesce(new.property_id,old.property_id)
  and r.id=coalesce(new.run_id,old.run_id);
 if run_status is distinct from 'draft' then
  raise exception 'payroll_run_locked' using errcode='22023';
 end if;
 if tg_op='DELETE' then return old; end if;
 new.updated_at:=clock_timestamp();
 return new;
end $$;
create trigger payroll_lines_draft_guard before insert or update or delete on hotel_private.payroll_lines
for each row execute function hotel_private.guard_payroll_line_draft();

create function hotel_private.payroll_control(c uuid,p uuid,d jsonb)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare
 actor uuid:=auth.uid();
 op text:=d->>'op';
 req uuid;
 prior jsonb;
 cur text;
 rid uuid;
 employee uuid;
 account uuid;
 amount bigint;
 ref text;
 run_row hotel_private.payroll_runs%rowtype;
 line_row hotel_private.payroll_lines%rowtype;
 source_account hotel_private.finance_accounts%rowtype;
 employee_name text;
 nlines bigint;
 gross bigint;
 deductions bigint;
 advances bigint;
 contributions bigint;
 net_payable bigint;
 total_cost bigint;
 paid bigint;
 remaining bigint;
 result jsonb;
begin
 if not hotel_private.payroll_manager(c,p) then
  raise exception 'scope_forbidden' using errcode='42501';
 end if;
 select pr.currency into strict cur from public.hotel_properties pr
 where pr.company_id=c and pr.id=p and pr.active;

 if op='payrollRead' then
  rid:=nullif(d->>'runId','')::uuid;
  select jsonb_build_object(
   'currency',cur,
   'employees',coalesce((
    select jsonb_agg(jsonb_build_object(
     'userId',m.user_id,'displayName',coalesce(nullif(l.display_name,''),'موظف'),
     'roles',coalesce((select jsonb_agg(distinct g.role order by g.role) from (
      select pg.role from public.hotel_property_grants pg where pg.company_id=c and pg.property_id=p and pg.user_id=m.user_id and pg.revoked_at is null and pg.starts_at<=now() and (pg.ends_at is null or pg.ends_at>now())
      union select dg.role from public.hotel_department_grants dg where dg.company_id=c and dg.property_id=p and dg.user_id=m.user_id and dg.revoked_at is null and dg.starts_at<=now() and (dg.ends_at is null or dg.ends_at>now())
      union select lg.role from public.hotel_limited_grants lg where lg.company_id=c and lg.property_id=p and lg.user_id=m.user_id and lg.subject_id=m.user_id and lg.role in ('employee','maintenance') and lg.revoked_at is null and lg.starts_at<=now() and (lg.ends_at is null or lg.ends_at>now())
     ) g),'[]'::jsonb)
    ) order by coalesce(l.display_name,m.user_id::text),m.user_id)
    from public.hotel_memberships m
    left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=m.user_id
    where m.company_id=c and m.active and hotel_private.workforce_eligible(c,p,m.user_id)
   ),'[]'::jsonb),
   'accounts',coalesce((
    select jsonb_agg(jsonb_build_object('id',a.id,'name',a.name,'accountType',a.account_type,'balanceMinor',
     coalesce((select sum(case when x.direction='in' then x.amount_minor else -x.amount_minor end)
      from hotel_private.finance_account_movements x where x.account_id=a.id),0))
     order by a.account_type,a.name)
    from hotel_private.finance_accounts a
    where a.company_id=c and a.property_id=p and a.currency=cur and a.active
      and a.account_type in ('cash_safe','cash_drawer','bank')
   ),'[]'::jsonb),
   'runs',coalesce((
    select jsonb_agg(to_jsonb(q) order by q."periodStart" desc,q."createdAt" desc)
    from (
     select r.id,r.period_start as "periodStart",r.period_end as "periodEnd",r.status,
      r.total_gross_minor as "grossMinor",r.total_deductions_minor as "deductionsMinor",
      r.total_advance_recovery_minor as "advanceRecoveryMinor",
      r.total_employer_contributions_minor as "employerContributionsMinor",
      r.total_net_minor as "netMinor",r.total_cost_minor as "costMinor",
      r.created_at as "createdAt",r.created_by as "createdBy",r.accrued_at as "accruedAt",
      coalesce((select sum(pay.amount_minor) from hotel_private.payroll_payments pay where pay.run_id=r.id),0) as "paidMinor",
      (select count(*) from hotel_private.payroll_lines x where x.run_id=r.id) as "employeeCount"
     from hotel_private.payroll_runs r
     where r.company_id=c and r.property_id=p and r.currency=cur
     order by r.period_start desc,r.created_at desc limit 60
    ) q
   ),'[]'::jsonb),
   'lines',case when rid is null then '[]'::jsonb else coalesce((
    select jsonb_agg(jsonb_build_object(
     'id',l.id,'employeeId',l.employee_id,'employeeName',l.employee_name,
     'baseMinor',l.base_minor,'allowancesMinor',l.allowances_minor,'overtimeMinor',l.overtime_minor,
     'incentivesMinor',l.incentives_minor,'deductionsMinor',l.deductions_minor,
     'advanceRecoveryMinor',l.advance_recovery_minor,'employerContributionsMinor',l.employer_contributions_minor,
     'grossMinor',l.gross_minor,'netMinor',l.net_minor,'employerCostMinor',l.employer_cost_minor
    ) order by l.employee_name,l.employee_id)
    from hotel_private.payroll_lines l
    join hotel_private.payroll_runs r on r.id=l.run_id and r.company_id=l.company_id and r.property_id=l.property_id
    where l.company_id=c and l.property_id=p and l.run_id=rid and r.currency=cur
   ),'[]'::jsonb) end
  ) into result;
  return result;
 end if;

 req:=nullif(d->>'requestId','')::uuid;
 if req is null then raise exception 'invalid_request' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('payroll-control:'||c::text||':'||p::text||':'||actor::text||':'||req::text,0));
 select q.command into prior from hotel_private.payroll_control_requests q
 where q.company_id=c and q.property_id=p and q.actor_id=actor and q.request_id=req;
 if found then
  if prior is distinct from d then raise exception 'idempotency_conflict' using errcode='22023'; end if;
  return jsonb_build_object('ok',true,'id',req);
 end if;

 if op='createPayrollRun' then
  if (d->>'periodStart')::date is null or (d->>'periodEnd')::date is null
   or (d->>'periodEnd')::date<(d->>'periodStart')::date
   or (d->>'periodEnd')::date-(d->>'periodStart')::date>62 then
   raise exception 'invalid_payroll_period' using errcode='22023';
  end if;
  if exists(select 1 from hotel_private.payroll_runs r where r.company_id=c and r.property_id=p
    and r.period_start=(d->>'periodStart')::date and r.period_end=(d->>'periodEnd')::date) then
   raise exception 'payroll_period_exists' using errcode='22023';
  end if;
  insert into hotel_private.payroll_runs(id,company_id,property_id,period_start,period_end,currency,created_by)
  values(req,c,p,(d->>'periodStart')::date,(d->>'periodEnd')::date,cur,actor);
  insert into hotel_private.payroll_events(company_id,property_id,run_id,request_id,actor_id,action,reason)
  values(c,p,req,req,actor,'created','Payroll run created');

 elsif op='setPayrollLine' then
  rid:=(d->>'runId')::uuid;
  employee:=(d->>'employeeId')::uuid;
  select * into strict run_row from hotel_private.payroll_runs r
   where r.company_id=c and r.property_id=p and r.id=rid for update;
  if run_row.status<>'draft' or not hotel_private.workforce_eligible(c,p,employee) then
   raise exception 'payroll_line_requires_review' using errcode='22023';
  end if;
  if exists(select 1 from (values
    ((d->>'baseMinor')::bigint),((d->>'allowancesMinor')::bigint),((d->>'overtimeMinor')::bigint),
    ((d->>'incentivesMinor')::bigint),((d->>'deductionsMinor')::bigint),((d->>'advanceRecoveryMinor')::bigint),
    ((d->>'employerContributionsMinor')::bigint)
  ) v(n) where n not between 0 and 28000000000) then
   raise exception 'invalid_payroll_amount' using errcode='22023';
  end if;
  select coalesce(l.display_name,'موظف') into employee_name
  from hotel_private.operational_staff_labels l
  where l.company_id=c and l.property_id=p and l.user_id=employee;
  employee_name:=coalesce(employee_name,'موظف');
  insert into hotel_private.payroll_lines(
   company_id,property_id,run_id,employee_id,employee_name,base_minor,allowances_minor,overtime_minor,
   incentives_minor,deductions_minor,advance_recovery_minor,employer_contributions_minor,created_by
  ) values(
   c,p,rid,employee,employee_name,(d->>'baseMinor')::bigint,
   (d->>'allowancesMinor')::bigint,(d->>'overtimeMinor')::bigint,(d->>'incentivesMinor')::bigint,
   (d->>'deductionsMinor')::bigint,(d->>'advanceRecoveryMinor')::bigint,
   (d->>'employerContributionsMinor')::bigint,actor
  )
  on conflict(company_id,property_id,run_id,employee_id) do update set
   employee_name=excluded.employee_name,base_minor=excluded.base_minor,allowances_minor=excluded.allowances_minor,
   overtime_minor=excluded.overtime_minor,incentives_minor=excluded.incentives_minor,
   deductions_minor=excluded.deductions_minor,advance_recovery_minor=excluded.advance_recovery_minor,
   employer_contributions_minor=excluded.employer_contributions_minor,updated_at=clock_timestamp();
  insert into hotel_private.payroll_events(company_id,property_id,run_id,request_id,actor_id,action,reason)
  values(c,p,rid,req,actor,'line_saved','Draft payroll line saved');

 elsif op='approvePayrollRun' then
  rid:=(d->>'runId')::uuid;
  select * into strict run_row from hotel_private.payroll_runs r
  where r.company_id=c and r.property_id=p and r.id=rid for update;
  if run_row.status<>'draft' or run_row.created_by=actor then
   raise exception 'payroll_approval_requires_independent_reviewer' using errcode='42501';
  end if;
  select count(*),coalesce(sum(l.gross_minor),0),coalesce(sum(l.deductions_minor),0),
   coalesce(sum(l.advance_recovery_minor),0),coalesce(sum(l.employer_contributions_minor),0),
   coalesce(sum(l.net_minor),0),coalesce(sum(l.employer_cost_minor),0)
  into nlines,gross,deductions,advances,contributions,net_payable,total_cost
  from hotel_private.payroll_lines l
  where l.company_id=c and l.property_id=p and l.run_id=rid;
  if nlines=0 or gross>28000000000 or deductions>28000000000 or advances>28000000000
   or contributions>28000000000 or net_payable>28000000000 or total_cost>28000000000 then
   raise exception 'payroll_totals_invalid' using errcode='22023';
  end if;
  update hotel_private.payroll_runs set status='accrued',total_gross_minor=gross,
   total_deductions_minor=deductions,total_advance_recovery_minor=advances,
   total_employer_contributions_minor=contributions,total_net_minor=net_payable,
   total_cost_minor=total_cost,accrued_by=actor,accrued_at=clock_timestamp()
  where company_id=c and property_id=p and id=rid;
  insert into hotel_private.payroll_events(company_id,property_id,run_id,request_id,actor_id,action,reason)
  values(c,p,rid,req,actor,'accrued',coalesce(nullif(btrim(d->>'reason'),''),'Payroll approved and accrued'));

 elsif op='payrollPayment' then
  rid:=(d->>'runId')::uuid;
  account:=(d->>'accountId')::uuid;
  amount:=(d->>'amountMinor')::bigint;
  ref:=btrim(d->>'reference');
  select * into strict run_row from hotel_private.payroll_runs r
  where r.company_id=c and r.property_id=p and r.id=rid for update;
  if run_row.status not in ('accrued','partially_paid') or amount not between 1 and 28000000000
   or ref is null or ref !~ '^[A-Za-z0-9_.:-]{1,120}$' then
   raise exception 'invalid_payroll_payment' using errcode='22023';
  end if;
  select * into strict source_account from hotel_private.finance_accounts a
  where a.company_id=c and a.property_id=p and a.id=account and a.currency=cur and a.active
   and a.account_type in ('cash_safe','cash_drawer','bank') for update;
  select coalesce(sum(x.amount_minor),0) into paid from hotel_private.payroll_payments x
  where x.company_id=c and x.property_id=p and x.run_id=rid;
  remaining:=run_row.total_net_minor-paid;
  if amount>remaining then raise exception 'payroll_payment_exceeds_due' using errcode='22023'; end if;
  insert into hotel_private.payroll_payments(id,company_id,property_id,run_id,account_id,amount_minor,currency,reference,paid_by)
  values(req,c,p,rid,account,amount,cur,ref,actor);
  insert into hotel_private.finance_account_movements(
   id,company_id,property_id,account_id,movement_kind,direction,amount_minor,source_kind,source_id,reference,occurred_at,recorded_by
  ) values(gen_random_uuid(),c,p,account,'payroll_payment','out',amount,'payroll_payment',req,ref,clock_timestamp(),actor);
  update hotel_private.payroll_runs set status=case when paid+amount=total_net_minor then 'paid' else 'partially_paid' end
  where company_id=c and property_id=p and id=rid;
  insert into hotel_private.payroll_events(company_id,property_id,run_id,request_id,actor_id,action,reason)
  values(c,p,rid,req,actor,'payment_recorded','Payroll payment recorded');

 else
  raise exception 'unknown_payroll_operation' using errcode='22023';
 end if;

 insert into hotel_private.payroll_control_requests(company_id,property_id,actor_id,request_id,command)
 values(c,p,actor,req,d);
 return jsonb_build_object('ok',true,'id',req);
end $$;

create function public.hotel_payroll_control(c uuid,p uuid,d jsonb)
returns jsonb language sql security invoker set search_path=''
as $$ select hotel_private.payroll_control(c,p,d) $$;

-- Payroll cost is recognized once on approval/accrual, not again when the net salary is paid.
create or replace function hotel_private.operational_finance_report(c uuid,p uuid,d jsonb)
returns jsonb language plpgsql security definer set search_path=''
as $$
declare cur text; tz text; from_day date; to_day date; start_at timestamptz; end_at timestamptz; result jsonb;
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
  select m.id,'expense'::text,'bankTransfer'::text,m.amount_minor,a.currency,m.occurred_at,m.recorded_by,('bank-fee:'||t.reference)::text
  from hotel_private.finance_account_movements m
  join hotel_private.finance_accounts a on a.id=m.account_id
  join hotel_private.finance_transfers t on t.id=m.transfer_id
  where m.company_id=c and m.property_id=p and m.movement_kind='transfer_fee' and m.direction='out'
   and m.occurred_at>=start_at and m.occurred_at<end_at and a.currency=cur
  union all
  select e.id,'expense'::text,'cash'::text,e.amount_minor,e.currency,e.occurred_at,e.recorded_by,e.reference
  from hotel_private.finance_fund_expenses e
  where e.company_id=c and e.property_id=p and e.currency=cur and e.occurred_at>=start_at and e.occurred_at<end_at
   and not exists(select 1 from hotel_private.finance_fund_expense_voids v where v.expense_id=e.id)
  union all
  select r.id,'expense'::text,'bankTransfer'::text,r.total_cost_minor,r.currency,r.accrued_at,r.accrued_by,('payroll:'||r.id)::text
  from hotel_private.payroll_runs r
  where r.company_id=c and r.property_id=p and r.currency=cur and r.status<>'voided'
   and r.accrued_at>=start_at and r.accrued_at<end_at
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
 category_rows as (
  select e.category,e.amount_minor
  from hotel_private.operating_expenses e
  where e.company_id=c and e.property_id=p and e.currency=cur and e.recorded_at>=start_at and e.recorded_at<end_at
   and not exists(select 1 from hotel_private.operating_expense_voids v where v.expense_id=e.id)
  union all
  select e.category,e.amount_minor
  from hotel_private.finance_fund_expenses e
  where e.company_id=c and e.property_id=p and e.currency=cur and e.occurred_at>=start_at and e.occurred_at<end_at
   and not exists(select 1 from hotel_private.finance_fund_expense_voids v where v.expense_id=e.id)
  union all
  select 'bank_fee',m.amount_minor
  from hotel_private.finance_account_movements m
  join hotel_private.finance_accounts a on a.id=m.account_id
  where m.company_id=c and m.property_id=p and a.currency=cur and m.movement_kind='transfer_fee' and m.direction='out'
   and m.occurred_at>=start_at and m.occurred_at<end_at
  union all
  select 'salary',r.total_cost_minor
  from hotel_private.payroll_runs r
  where r.company_id=c and r.property_id=p and r.currency=cur and r.status<>'voided'
   and r.accrued_at>=start_at and r.accrued_at<end_at
 ),
 categories as (
  select category,sum(amount_minor)::bigint as amount_minor,count(*)::int as transaction_count
  from category_rows group by category
 )
 select jsonb_build_object(
  'propertyId',p,'currency',cur,'timeZone',tz,'fromDate',from_day,'toDate',to_day,
  'totals',jsonb_build_object(
   'receiptsMinor',coalesce((select sum(receipts_minor) from daily),0),
   'refundsMinor',coalesce((select sum(refunds_minor) from daily),0),
   'expensesMinor',coalesce((select sum(expenses_minor) from daily),0),
   'netMovementMinor',coalesce((select sum(receipts_minor-refunds_minor-expenses_minor) from daily),0),
   'transactionCount',coalesce((select sum(transaction_count) from daily),0)
  ),
  'daily',coalesce((select jsonb_agg(jsonb_build_object('date',local_day,'receiptsMinor',receipts_minor,'refundsMinor',refunds_minor,
   'expensesMinor',expenses_minor,'netMovementMinor',receipts_minor-refunds_minor-expenses_minor,'transactionCount',transaction_count) order by local_day) from daily),'[]'::jsonb),
  'paymentMethods',coalesce((select jsonb_agg(jsonb_build_object('method',method,'receiptsMinor',receipts_minor,'refundsMinor',refunds_minor,'expensesMinor',expenses_minor) order by method) from methods),'[]'::jsonb),
  'expenseCategories',coalesce((select jsonb_agg(jsonb_build_object('category',category,'amountMinor',amount_minor,'transactionCount',transaction_count) order by category) from categories),'[]'::jsonb),
  'generatedAt',clock_timestamp()
 ) into result;
 return result;
end $$;

revoke all on function hotel_private.payroll_manager(uuid,uuid),hotel_private.guard_payroll_line_draft(),
 hotel_private.payroll_control(uuid,uuid,jsonb),public.hotel_payroll_control(uuid,uuid,jsonb)
from public,anon,authenticated,service_role;
grant execute on function hotel_private.payroll_control(uuid,uuid,jsonb),public.hotel_payroll_control(uuid,uuid,jsonb) to authenticated;

commit;

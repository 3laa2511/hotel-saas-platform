begin;
-- Distinguish recognized payroll cost from the cash payment that settles it.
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
  select r.id,'payroll_accrual'::text,'payrollAccrual'::text,r.total_cost_minor,r.currency,r.accrued_at,r.accrued_by,('payroll:'||r.id)::text
  from hotel_private.payroll_runs r
  where r.company_id=c and r.property_id=p and r.currency=cur and r.status<>'voided'
   and r.accrued_at>=start_at and r.accrued_at<end_at
  union all
  select pay.id,'payroll_payment'::text,
   case when a.account_type in ('cash_safe','cash_drawer') then 'cash' else 'bankTransfer' end,
   pay.amount_minor,pay.currency,pay.paid_at,pay.paid_by,pay.reference
  from hotel_private.payroll_payments pay
  join hotel_private.finance_accounts a on a.id=pay.account_id
  where pay.company_id=c and pay.property_id=p and pay.currency=cur
   and pay.paid_at>=start_at and pay.paid_at<end_at
 ),
 daily as (
  select (recorded_at at time zone tz)::date as local_day,
   coalesce(sum(amount_minor) filter(where kind in ('room_receipt','cafe_receipt')),0)::bigint as receipts_minor,
   coalesce(sum(amount_minor) filter(where kind='room_refund'),0)::bigint as refunds_minor,
   coalesce(sum(amount_minor) filter(where kind in ('expense','payroll_accrual')),0)::bigint as expenses_minor,
   coalesce(sum(amount_minor) filter(where kind='expense'),0)::bigint as paid_expenses_minor,
   coalesce(sum(amount_minor) filter(where kind='payroll_accrual'),0)::bigint as payroll_accrued_minor,
   coalesce(sum(amount_minor) filter(where kind='payroll_payment'),0)::bigint as payroll_payments_minor,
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
   'paidExpensesMinor',coalesce((select sum(paid_expenses_minor) from daily),0),
   'payrollAccruedMinor',coalesce((select sum(payroll_accrued_minor) from daily),0),
   'payrollPaymentsMinor',coalesce((select sum(payroll_payments_minor) from daily),0),
   'netMovementMinor',coalesce((select sum(receipts_minor-refunds_minor-paid_expenses_minor-payroll_payments_minor) from daily),0),
   'transactionCount',coalesce((select sum(transaction_count) from daily),0)
  ),
  'daily',coalesce((select jsonb_agg(jsonb_build_object('date',local_day,'receiptsMinor',receipts_minor,'refundsMinor',refunds_minor,
   'expensesMinor',expenses_minor,'paidExpensesMinor',paid_expenses_minor,
   'payrollAccruedMinor',payroll_accrued_minor,'payrollPaymentsMinor',payroll_payments_minor,
   'netMovementMinor',receipts_minor-refunds_minor-paid_expenses_minor-payroll_payments_minor,'transactionCount',transaction_count) order by local_day) from daily),'[]'::jsonb),
  'paymentMethods',coalesce((select jsonb_agg(jsonb_build_object('method',method,'receiptsMinor',receipts_minor,'refundsMinor',refunds_minor,'expensesMinor',expenses_minor) order by method) from methods),'[]'::jsonb),
  'expenseCategories',coalesce((select jsonb_agg(jsonb_build_object('category',category,'amountMinor',amount_minor,'transactionCount',transaction_count) order by category) from categories),'[]'::jsonb),
  'generatedAt',clock_timestamp()
 ) into result;
 return result;
end $$;

commit;

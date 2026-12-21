begin;

-- Live financial reporting over the canonical operational cashbook introduced in migration 118.
-- This deliberately does not infer payroll accruals or bank-account balances from payment methods.
create or replace function hotel_private.operational_finance_report(c uuid,p uuid,d jsonb)
returns jsonb
language plpgsql
security definer
set search_path=''
as $$
declare
  a uuid:=auth.uid();
  cur text;
  tz text;
  from_day date;
  to_day date;
  start_at timestamptz;
  end_at timestamptz;
  result jsonb;
begin
  if not hotel_private.branch_session(c,p,null)
     or not hotel_private.operational_finance_manager(c,p) then
    raise exception 'scope_forbidden' using errcode='42501';
  end if;

  if jsonb_typeof(d)<>'object'
     or coalesce(d->>'op','')<>'report'
     or coalesce(d->>'fromDate','') !~ '^\\d{4}-\\d{2}-\\d{2}$'
     or coalesce(d->>'toDate','') !~ '^\\d{4}-\\d{2}-\\d{2}$' then
    raise exception 'invalid_report_range' using errcode='22023';
  end if;

  from_day:=(d->>'fromDate')::date;
  to_day:=(d->>'toDate')::date;
  if to_day<from_day or to_day-from_day>366 then
    raise exception 'invalid_report_range' using errcode='22023';
  end if;

  select pr.currency,pr.time_zone into strict cur,tz
  from public.hotel_properties pr
  where pr.company_id=c and pr.id=p and pr.active;

  start_at:=from_day::timestamp at time zone tz;
  end_at:=(to_day+1)::timestamp at time zone tz;

  with rows as (
    select m.id,m.kind,m.method,m.amount_minor,m.currency,m.recorded_at,
           (m.recorded_at at time zone tz)::date as local_day,
           m.actor,m.reference
    from hotel_private.operational_money_rows m
    where m.company_id=c and m.property_id=p and m.currency=cur
      and m.recorded_at>=start_at and m.recorded_at<end_at
  ),
  daily as (
    select local_day,
      coalesce(sum(amount_minor) filter(where kind in ('room_receipt','cafe_receipt')),0)::bigint as receipts_minor,
      coalesce(sum(amount_minor) filter(where kind='room_refund'),0)::bigint as refunds_minor,
      coalesce(sum(amount_minor) filter(where kind='expense'),0)::bigint as expenses_minor,
      count(*)::int as transaction_count
    from rows group by local_day
  ),
  methods as (
    select method,
      coalesce(sum(amount_minor) filter(where kind in ('room_receipt','cafe_receipt')),0)::bigint as receipts_minor,
      coalesce(sum(amount_minor) filter(where kind='room_refund'),0)::bigint as refunds_minor,
      coalesce(sum(amount_minor) filter(where kind='expense'),0)::bigint as expenses_minor
    from rows group by method
  ),
  categories as (
    select e.category,
      coalesce(sum(e.amount_minor),0)::bigint as amount_minor,
      count(*)::int as transaction_count
    from hotel_private.operating_expenses e
    where e.company_id=c and e.property_id=p and e.currency=cur
      and e.recorded_at>=start_at and e.recorded_at<end_at
      and not exists(select 1 from hotel_private.operating_expense_voids v where v.expense_id=e.id)
    group by e.category
  )
  select jsonb_build_object(
    'propertyId',p,
    'currency',cur,
    'timeZone',tz,
    'fromDate',from_day,
    'toDate',to_day,
    'totals',jsonb_build_object(
      'receiptsMinor',coalesce((select sum(receipts_minor) from daily),0),
      'refundsMinor',coalesce((select sum(refunds_minor) from daily),0),
      'expensesMinor',coalesce((select sum(expenses_minor) from daily),0),
      'netMovementMinor',
        coalesce((select sum(receipts_minor-refunds_minor-expenses_minor) from daily),0),
      'transactionCount',coalesce((select sum(transaction_count) from daily),0)
    ),
    'daily',coalesce((select jsonb_agg(jsonb_build_object(
      'date',local_day,'receiptsMinor',receipts_minor,'refundsMinor',refunds_minor,
      'expensesMinor',expenses_minor,
      'netMovementMinor',receipts_minor-refunds_minor-expenses_minor,
      'transactionCount',transaction_count
    ) order by local_day) from daily),'[]'::jsonb),
    'paymentMethods',coalesce((select jsonb_agg(jsonb_build_object(
      'method',method,'receiptsMinor',receipts_minor,'refundsMinor',refunds_minor,
      'expensesMinor',expenses_minor
    ) order by method) from methods),'[]'::jsonb),
    'expenseCategories',coalesce((select jsonb_agg(jsonb_build_object(
      'category',category,'amountMinor',amount_minor,'transactionCount',transaction_count
    ) order by category) from categories),'[]'::jsonb),
    'generatedAt',clock_timestamp()
  ) into result;

  return result;
end $$;

create or replace function public.hotel_operational_finance_report(c uuid,p uuid,d jsonb)
returns jsonb
language sql
security invoker
set search_path=''
as $$ select hotel_private.operational_finance_report(c,p,d) $$;

revoke all on function hotel_private.operational_finance_report(uuid,uuid,jsonb),
  public.hotel_operational_finance_report(uuid,uuid,jsonb)
from public,anon,authenticated,service_role;
grant execute on function public.hotel_operational_finance_report(uuid,uuid,jsonb) to authenticated;

commit;

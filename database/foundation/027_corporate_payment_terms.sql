-- B1.3v: explicit corporate payment terms and operational receivables aging.
-- Dates are based on payer approval, not statutory invoice issuance.
begin;
alter table hotel_private.corporate_accounts add column payment_days integer check(payment_days between 0 and 180);
create table hotel_private.corporate_term_changes(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,account_id uuid not null,
 request_id uuid not null,actor_id uuid not null,previous_days integer check(previous_days between 0 and 180),
 next_days integer not null check(next_days between 0 and 180),changed_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,request_id),
 foreign key(company_id,property_id,account_id) references hotel_private.corporate_accounts(company_id,property_id,id)
);
create table hotel_private.group_payment_terms(
 group_id uuid primary key,company_id uuid not null,property_id uuid not null,account_id uuid not null,
 approval_date date not null,payment_days integer not null check(payment_days between 0 and 180),
 due_date date generated always as (approval_date+payment_days) stored,
 approved_by uuid not null,created_at timestamptz not null default clock_timestamp(),
 foreign key(company_id,property_id,group_id) references hotel_private.reservation_groups(company_id,property_id,id),
 foreign key(company_id,property_id,account_id) references hotel_private.corporate_accounts(company_id,property_id,id)
);
alter table hotel_private.corporate_term_changes enable row level security;
alter table hotel_private.group_payment_terms enable row level security;
revoke all on hotel_private.corporate_term_changes,hotel_private.group_payment_terms from public,anon,authenticated;
create function hotel_private.set_corporate_payment_terms(c uuid,p uuid,acct uuid,req uuid,expected_days integer,days integer)
returns uuid language plpgsql security definer set search_path='' as $$
declare x hotel_private.corporate_accounts%rowtype; prior hotel_private.corporate_term_changes%rowtype; result uuid;
begin
 if not hotel_private.can_record_settlement(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if acct is null or req is null or days is null or days not between 0 and 180 or (expected_days is not null and expected_days not between 0 and 180) then raise exception 'invalid_terms' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('corporate-terms:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.corporate_term_changes t where t.company_id=c and t.property_id=p and t.request_id=req;
 if found then
  if prior.account_id<>acct or prior.actor_id<>auth.uid() or prior.previous_days is distinct from expected_days or prior.next_days<>days then raise exception 'idempotency_conflict' using errcode='22023'; end if;
  return prior.id;
 end if;
 select * into x from hotel_private.corporate_accounts a where a.company_id=c and a.property_id=p and a.id=acct for update;
 if not found or x.payment_days is distinct from expected_days then raise exception 'terms_changed_or_unavailable' using errcode='22023'; end if;
 update hotel_private.corporate_accounts a set payment_days=days where a.id=acct;
 insert into hotel_private.corporate_term_changes(company_id,property_id,account_id,request_id,actor_id,previous_days,next_days)
 values(c,p,acct,req,auth.uid(),expected_days,days) returning id into result;
 return result;
end $$;
create function hotel_private.snapshot_group_payment_terms()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into hotel_private.group_payment_terms(group_id,company_id,property_id,account_id,approval_date,payment_days,approved_by)
 select new.group_id,new.company_id,new.property_id,new.account_id,(new.assigned_at at time zone p.time_zone)::date,a.payment_days,new.assigned_by
 from hotel_private.corporate_accounts a join public.hotel_properties p on p.company_id=a.company_id and p.id=a.property_id
 where a.company_id=new.company_id and a.property_id=new.property_id and a.id=new.account_id and a.payment_days is not null;
 return new;
end $$;
revoke all on function hotel_private.snapshot_group_payment_terms() from public,anon,authenticated;
create trigger snapshot_group_terms after insert on hotel_private.group_corporate_payers for each row execute function hotel_private.snapshot_group_payment_terms();
-- Explicit one-time approval for previously assigned groups lacking a schedule.
create function hotel_private.approve_existing_group_terms(c uuid,p uuid,g uuid,days integer)
returns date language plpgsql security definer set search_path='' as $$
declare x hotel_private.group_corporate_payers%rowtype; existing hotel_private.group_payment_terms%rowtype; result date; tz text;
begin
 if not hotel_private.can_record_settlement(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if g is null or days is null or days not between 0 and 180 then raise exception 'invalid_terms' using errcode='22023'; end if;
 perform 1 from hotel_private.reservation_groups v where v.company_id=c and v.property_id=p and v.id=g for update;
 if not found then raise exception 'group_unavailable' using errcode='22023'; end if;
 select * into x from hotel_private.group_corporate_payers v where v.company_id=c and v.property_id=p and v.group_id=g;
 if not found then raise exception 'payer_unapproved' using errcode='22023'; end if;
 select * into existing from hotel_private.group_payment_terms t where t.group_id=g;
 if found then
  if existing.payment_days<>days then raise exception 'group_terms_already_fixed' using errcode='22023'; end if;
  return existing.due_date;
 end if;
 select pr.time_zone into tz from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 insert into hotel_private.group_payment_terms(group_id,company_id,property_id,account_id,approval_date,payment_days,approved_by)
 values(g,c,p,x.account_id,(x.assigned_at at time zone tz)::date,days,auth.uid()) returning due_date into result;
 return result;
end $$;
create function hotel_private.aging_bucket(due date,today date,review boolean)
returns text language sql immutable set search_path='' as $$
 select case when review or due is null then 'review' when due>=today then 'current'
 when today-due<=30 then 'days1to30' when today-due<=60 then 'days31to60'
 when today-due<=90 then 'days61to90' else 'daysOver90' end
$$;
revoke all on function hotel_private.aging_bucket(date,date,boolean) from public,anon,authenticated;
create function hotel_private.corporate_aging_report(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare today date; items jsonb; totals jsonb; curr text;
begin
 if not hotel_private.can_record_settlement(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 select (now() at time zone pr.time_zone)::date,pr.currency into today,curr from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 with balances as (
 select a.account_id,a.group_id,t.due_date,hotel_private.aging_bucket(t.due_date,today,r.status not in ('confirmed','hold') or q.currency<>curr) as bucket,
 greatest(q.total_minor-coalesce(s.net,0),0) as amount
 from hotel_private.group_corporate_payers a
 join hotel_private.reservation_group_members m on m.group_id=a.group_id and m.company_id=a.company_id and m.property_id=a.property_id
 join hotel_private.reservations r on r.id=m.reservation_id
 join hotel_private.reservation_prices q on q.reservation_id=r.id
 left join hotel_private.group_payment_terms t on t.group_id=a.group_id
 cross join lateral(select sum(case when e.kind='receipt' then e.amount_minor else -e.amount_minor end) as net from hotel_private.reservation_settlement_entries e where e.company_id=c and e.property_id=p and e.reservation_id=m.reservation_id) s
 where a.company_id=c and a.property_id=p
 ), account_rows as (
 select a.id,a.code,a.name,a.payment_days,a.currency,
 coalesce(sum(b.amount),0) as exposure_minor,
 coalesce(sum(b.amount) filter(where b.bucket='current'),0) as current_minor,
 coalesce(sum(b.amount) filter(where b.bucket='days1to30'),0) as days_1_30_minor,
 coalesce(sum(b.amount) filter(where b.bucket='days31to60'),0) as days_31_60_minor,
 coalesce(sum(b.amount) filter(where b.bucket='days61to90'),0) as days_61_90_minor,
 coalesce(sum(b.amount) filter(where b.bucket='daysOver90'),0) as days_over_90_minor,
 coalesce(sum(b.amount) filter(where b.bucket='review'),0) as review_minor
 from hotel_private.corporate_accounts a left join balances b on b.account_id=a.id
 where a.company_id=c and a.property_id=p group by a.id
 ), top_rows as (select * from account_rows order by exposure_minor desc,code,id limit 100)
 select (select coalesce(jsonb_agg(to_jsonb(x) order by x.exposure_minor desc,x.code,x.id),'[]'::jsonb) from top_rows x),
 jsonb_build_object('exposureMinor',coalesce(sum(exposure_minor),0),'currentMinor',coalesce(sum(current_minor),0),'days1to30Minor',coalesce(sum(days_1_30_minor),0),'days31to60Minor',coalesce(sum(days_31_60_minor),0),'days61to90Minor',coalesce(sum(days_61_90_minor),0),'daysOver90Minor',coalesce(sum(days_over_90_minor),0),'reviewMinor',coalesce(sum(review_minor),0),'accountCount',count(*))
 into items,totals from account_rows;
 return jsonb_build_object('asOf',today,'currency',curr,'totals',totals,'accounts',items);
end $$;
create function hotel_private.group_terms_summary(c uuid,p uuid,g uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if not hotel_private.can_record_settlement(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 select jsonb_build_object('groupId',v.id,'accountId',a.account_id,'approvalDate',t.approval_date,'paymentDays',t.payment_days,'dueDate',t.due_date)
 into result from hotel_private.reservation_groups v left join hotel_private.group_corporate_payers a on a.group_id=v.id
 left join hotel_private.group_payment_terms t on t.group_id=v.id where v.company_id=c and v.property_id=p and v.id=g;
 return result;
end $$;
revoke all on function hotel_private.set_corporate_payment_terms(uuid,uuid,uuid,uuid,integer,integer),hotel_private.approve_existing_group_terms(uuid,uuid,uuid,integer),hotel_private.corporate_aging_report(uuid,uuid),hotel_private.group_terms_summary(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.set_corporate_payment_terms(uuid,uuid,uuid,uuid,integer,integer),hotel_private.approve_existing_group_terms(uuid,uuid,uuid,integer),hotel_private.corporate_aging_report(uuid,uuid),hotel_private.group_terms_summary(uuid,uuid,uuid) to authenticated;
create function public.hotel_set_corporate_payment_terms(c uuid,p uuid,acct uuid,req uuid,expected_days integer,days integer) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.set_corporate_payment_terms(c,p,acct,req,expected_days,days) $$;
create function public.hotel_approve_existing_group_terms(c uuid,p uuid,g uuid,days integer) returns date language sql security invoker set search_path='' as $$ select hotel_private.approve_existing_group_terms(c,p,g,days) $$;
create function public.hotel_corporate_aging_report(c uuid,p uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.corporate_aging_report(c,p) $$;
create function public.hotel_group_terms_summary(c uuid,p uuid,g uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.group_terms_summary(c,p,g) $$;
revoke all on function public.hotel_set_corporate_payment_terms(uuid,uuid,uuid,uuid,integer,integer),public.hotel_approve_existing_group_terms(uuid,uuid,uuid,integer),public.hotel_corporate_aging_report(uuid,uuid),public.hotel_group_terms_summary(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_set_corporate_payment_terms(uuid,uuid,uuid,uuid,integer,integer),public.hotel_approve_existing_group_terms(uuid,uuid,uuid,integer),public.hotel_corporate_aging_report(uuid,uuid),public.hotel_group_terms_summary(uuid,uuid,uuid) to authenticated;
commit;

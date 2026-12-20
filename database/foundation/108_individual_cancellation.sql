begin;
-- Individual pre-arrival cancellation. No automatic cancellation fees or money movement.
create table hotel_private.reservation_cancel_requests(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,
 reservation_id uuid not null,allocation_id uuid not null,requested_by uuid not null,reason text not null check(length(btrim(reason)) between 1 and 500),
 total_minor bigint not null,currency text not null,net_minor bigint not null,
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 decided_by uuid,decision_reason text,decided_at timestamptz,requested_at timestamptz not null default clock_timestamp(),
 foreign key(company_id,property_id,reservation_id) references hotel_private.reservations(company_id,property_id,id),
 check((status='pending' and decided_by is null and decision_reason is null and decided_at is null) or (status<>'pending' and decided_by<>requested_by and decision_reason is not null and decided_at is not null))
);
create unique index reservation_cancel_pending on hotel_private.reservation_cancel_requests(reservation_id) where status='pending';
create table hotel_private.reservation_cancellation_credits(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,reservation_id uuid not null unique,
 amount_minor bigint not null check(amount_minor between 0 and 28000000000),currency text not null,occurred_at timestamptz not null default clock_timestamp(),
 foreign key(company_id,property_id,reservation_id) references hotel_private.reservations(company_id,property_id,id)
);
alter table hotel_private.reservation_cancel_requests enable row level security;
alter table hotel_private.reservation_cancellation_credits enable row level security;
revoke all on hotel_private.reservation_cancel_requests,hotel_private.reservation_cancellation_credits from public,anon,authenticated;
alter table hotel_private.reservation_subledger drop constraint reservation_subledger_source_kind_check,drop constraint reservation_subledger_check1;
alter table hotel_private.reservation_subledger add check(source_kind in ('initial_charge','date_adjustment','receipt','refund','cancellation_credit')),
 add check((source_kind='initial_charge' and debit_account='booking_receivable' and credit_account='contracted_stay')
 or (source_kind='date_adjustment' and ((debit_account='booking_receivable' and credit_account='contracted_stay') or (debit_account='contracted_stay' and credit_account='booking_receivable')))
 or (source_kind='receipt' and debit_account='receipt_clearing' and credit_account='booking_receivable')
 or (source_kind='refund' and debit_account='booking_receivable' and credit_account='receipt_clearing')
 or (source_kind='cancellation_credit' and debit_account='contracted_stay' and credit_account='booking_receivable'));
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
 union all select v.company_id,v.property_id,v.reservation_id,'cancellation_credit',v.id,v.currency,'contracted_stay','booking_receivable',v.amount_minor,v.occurred_at from hotel_private.reservation_cancellation_credits v;
create or replace function hotel_private.settlement_summary_internal(c uuid,p uuid,res uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('currency',q.currency,'totalMinor',(case when v.reservation_id is not null then 0 else q.total_minor end),'recordedReceiptsMinor',s.receipts,'recordedRefundsMinor',s.refunds,
 'recordedNetMinor',s.receipts-s.refunds,
 'dueMinor',case when (b.status in ('hold','confirmed') or v.reservation_id is not null) then greatest((case when v.reservation_id is not null then 0 else q.total_minor end)-s.receipts+s.refunds,0) end,
 'creditMinor',case when (b.status in ('hold','confirmed') or v.reservation_id is not null) then greatest(s.receipts-s.refunds-(case when v.reservation_id is not null then 0 else q.total_minor end),0) end,
 'reviewRequired',(b.status not in ('hold','confirmed') and v.reservation_id is null))
 from hotel_private.reservations b join hotel_private.reservation_prices q on q.reservation_id=b.id
 left join hotel_private.reservation_cancellation_credits v on v.reservation_id=b.id
 cross join lateral(select coalesce(sum(e.amount_minor) filter(where e.kind='receipt'),0) as receipts,
 coalesce(sum(e.amount_minor) filter(where e.kind='refund'),0) as refunds
 from hotel_private.reservation_settlement_entries e where e.company_id=c and e.property_id=p and e.reservation_id=res and e.reversal_of is null and not exists(select 1 from hotel_private.reservation_settlement_entries v where v.reversal_of=e.id)) s
 where b.company_id=c and b.property_id=p and b.id=res
$$;


create function hotel_private.guard_individual_cancellation() returns trigger language plpgsql security definer set search_path='' as $$
declare x jsonb; prior hotel_private.reservation_cancel_requests;
begin
 if old.status=new.status or new.status<>'cancelled' or old.status not in ('confirmed','hold')
 or exists(select from hotel_private.reservation_group_members m where m.reservation_id=new.id) or not exists(select from hotel_private.reservation_prices q where q.reservation_id=new.id) then return new;end if;
 x:=hotel_private.settlement_summary_internal(new.company_id,new.property_id,new.id);
 if x is null then raise invalid_parameter_value;end if;
 if exists(select from hotel_private.reservation_settlement_entries e where e.reservation_id=new.id) then
  select * into strict prior from hotel_private.reservation_cancel_requests q where q.reservation_id=new.id and q.status='approved' and q.allocation_id=old.allocation_id
   and q.total_minor=(x->>'totalMinor')::bigint and q.net_minor=(x->>'recordedNetMinor')::bigint and q.currency=x->>'currency';
  if prior.decided_by is distinct from auth.uid() then raise insufficient_privilege;end if;
 end if;
 return new;
end $$;
create trigger guard_individual_cancellation before update of status on hotel_private.reservations for each row execute function hotel_private.guard_individual_cancellation();
create function hotel_private.post_individual_cancellation() returns trigger language plpgsql security definer set search_path='' as $$
declare k uuid;
begin
 if old.status=new.status or new.status<>'cancelled' or old.status not in ('confirmed','hold')
 or exists(select from hotel_private.reservation_group_members m where m.reservation_id=new.id) or not exists(select from hotel_private.reservation_prices q where q.reservation_id=new.id) then return new;end if;
 insert into hotel_private.reservation_cancellation_credits(company_id,property_id,reservation_id,amount_minor,currency)
 select new.company_id,new.property_id,new.id,q.total_minor,q.currency from hotel_private.reservation_prices q where q.reservation_id=new.id returning id into strict k;
 insert into hotel_private.reservation_subledger(company_id,property_id,reservation_id,source_kind,source_id,currency,debit_account,credit_account,amount_minor,occurred_at)
 select company_id,property_id,reservation_id,source_kind,source_id,currency,debit_account,credit_account,amount_minor,occurred_at from hotel_private.reservation_posting_sources where source_kind='cancellation_credit' and source_id=k;
 update hotel_private.customer_date_requests set status='rejected',decided_by=auth.uid(),decided_at=clock_timestamp(),decision_reason='Reservation cancelled' where reservation_id=new.id and status='pending';
 return new;
end $$;
create trigger post_individual_cancellation after update of status on hotel_private.reservations for each row execute function hotel_private.post_individual_cancellation();
revoke all on function hotel_private.guard_individual_cancellation(),hotel_private.post_individual_cancellation() from public,anon,authenticated;
alter function hotel_private.room_desk(uuid,uuid,jsonb) rename to room_desk_v105;
revoke all on function hotel_private.room_desk_v105(uuid,uuid,jsonb) from public,anon,authenticated;
create function hotel_private.room_desk(c uuid,p uuid,d jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare op text:=d->>'op'; cat jsonb; b hotel_private.reservations; req hotel_private.reservation_cancel_requests; x jsonb; mgr boolean; ref uuid; result text; why text:=nullif(btrim(d->>'reason'),'');
begin
 if not hotel_private.branch_session(c,p,null) or not hotel_private.can_allocate_room(auth.uid(),c,p) then raise insufficient_privilege;end if;
 mgr:=exists(select from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=auth.uid() and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()));
 if op='catalog' then
  cat:=hotel_private.room_desk_v105(c,p,d);
  return cat||jsonb_build_object('cancellations',coalesce((select jsonb_agg(jsonb_build_object('id',q.id,'reservation',q.reservation_id,'guest',v.guest_name,'reason',q.reason,'total',q.total_minor,'net',q.net_minor,'currency',q.currency,'canDecide',mgr and q.requested_by<>auth.uid()) order by q.requested_at) from hotel_private.reservation_cancel_requests q join hotel_private.reservations v on v.id=q.reservation_id where q.company_id=c and q.property_id=p and q.status='pending'),'[]'::jsonb));
 elsif op='cancel' then
  select * into strict b from hotel_private.reservations where company_id=c and property_id=p and id=(d->>'id')::uuid and allocation_id=(d->>'allocation')::uuid for update;
  if not exists(select from hotel_private.reservation_settlement_entries e where e.reservation_id=b.id) then return hotel_private.room_desk_v105(c,p,d);end if;
  if b.status not in ('confirmed','hold') or why is null or length(why)>500 or exists(select from hotel_private.reservation_stays s where s.reservation_id=b.id) or exists(select from hotel_private.reservation_group_members m where m.reservation_id=b.id) then raise invalid_parameter_value;end if;
  select * into req from hotel_private.reservation_cancel_requests where reservation_id=b.id and status='pending';
  if found then return jsonb_build_object('id',req.id,'status','pendingApproval');end if;
  x:=hotel_private.settlement_summary_internal(c,p,b.id);
  insert into hotel_private.reservation_cancel_requests(company_id,property_id,reservation_id,allocation_id,requested_by,reason,total_minor,currency,net_minor)
   values(c,p,b.id,b.allocation_id,auth.uid(),why,(x->>'totalMinor')::bigint,x->>'currency',(x->>'recordedNetMinor')::bigint) returning id into ref;
  return jsonb_build_object('id',ref,'status','pendingApproval');
 elsif op in ('approveCancel','rejectCancel') then
  if not mgr or why is null or length(why)>500 then raise insufficient_privilege;end if;
  select * into strict req from hotel_private.reservation_cancel_requests where id=(d->>'id')::uuid and company_id=c and property_id=p and status='pending';
  -- Lock the reservation first, matching cancellation request/payment lock order.
  select * into strict b from hotel_private.reservations where id=req.reservation_id and company_id=c and property_id=p for update;
  select * into strict req from hotel_private.reservation_cancel_requests where id=req.id and status='pending' for update;
  if req.requested_by=auth.uid() then raise insufficient_privilege;end if;
  if op='approveCancel' then
   if b.allocation_id<>req.allocation_id or b.status not in ('hold','confirmed') or exists(select from hotel_private.reservation_stays s where s.reservation_id=b.id) or exists(select from hotel_private.reservation_group_members m where m.reservation_id=b.id) then raise invalid_parameter_value;end if;
   x:=hotel_private.settlement_summary_internal(c,p,b.id);
   if req.total_minor is distinct from (x->>'totalMinor')::bigint or req.net_minor is distinct from (x->>'recordedNetMinor')::bigint or req.currency is distinct from x->>'currency' then raise invalid_parameter_value;end if;
   update hotel_private.reservation_cancel_requests set status='approved',decided_by=auth.uid(),decision_reason=why,decided_at=clock_timestamp() where id=req.id;
   result:=hotel_private.transition_reservation(c,p,b.id,'cancel',req.reason);
   return jsonb_build_object('id',req.id,'status',result);
  else
   update hotel_private.reservation_cancel_requests set status='rejected',decided_by=auth.uid(),decision_reason=why,decided_at=clock_timestamp() where id=req.id;
   return jsonb_build_object('id',req.id);
  end if;
 end if;
 return hotel_private.room_desk_v105(c,p,d);
end $$;
create or replace function public.hotel_room_desk(c uuid,p uuid,d jsonb) returns jsonb language sql security invoker set search_path='' as $$select hotel_private.room_desk(c,p,d)$$;
revoke all on function hotel_private.room_desk(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function hotel_private.room_desk(uuid,uuid,jsonb) to authenticated;
commit;

begin;
-- Store network metadata separately from the immutable settlement ledger.
create table hotel_private.receipt_networks(
 entry_id uuid primary key references hotel_private.reservation_settlement_entries(id),
 network text not null check(network in ('mada','visa','mastercard','other'))
);
alter table hotel_private.receipt_networks enable row level security;
revoke all on hotel_private.receipt_networks from public,anon,authenticated,service_role;

create function hotel_private.booking_cashier(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 a uuid:=auth.uid(); op text:=d->>'op'; rid uuid:=(d->>'reservationId')::uuid;
 req uuid:=(d->>'requestId')::uuid; b hotel_private.reservations;
 net text:=d->>'network'; payment text:=d->>'method'; addr text:=lower(btrim(d->>'email'));
 summary jsonb; entry uuid; prior uuid; sid uuid; cur text; desk boolean;
begin
 if not coalesce(hotel_private.branch_session(c,p,null),false) then raise insufficient_privilege;end if;
 desk:=coalesce(hotel_private.can_manage_stays(c,p),false);
 if op='access' then return jsonb_build_object('reception',desk);end if;
 if not desk and not coalesce(hotel_private.operational_finance_manager(c,p),false) then raise insufficient_privilege;end if;
 select currency into strict cur from public.hotel_properties where id=p and company_id=c and active;
 if op='collect' then
  if req is null or (d->>'amountMinor')::bigint<=0 or d->>'currency' is distinct from cur
    or (payment='externalCard' and coalesce(net,'') not in ('mada','visa','mastercard','other'))
    or (payment is distinct from 'externalCard' and net is not null)
  then raise invalid_parameter_value;end if;
  perform pg_advisory_xact_lock(hashtextextended('settlement:'||c::text||':'||p::text||':'||req::text,0));
  select id into prior from hotel_private.reservation_settlement_entries where company_id=c and property_id=p and request_id=req;
 end if;
 if op in ('collect','invite') then
  select * into strict b from hotel_private.reservations where company_id=c and property_id=p and id=rid for update;
 else
  select * into strict b from hotel_private.reservations where company_id=c and property_id=p and id=rid;
 end if;
 if exists(select from hotel_private.reservation_group_members where reservation_id=rid) then raise invalid_parameter_value;end if;
 if op='invite' then
  if not desk then raise insufficient_privilege;end if;
  if b.status<>'confirmed' or addr is null or length(addr)>254 or addr !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
   or (b.guest_email is not null and b.guest_email<>addr)
   or exists(select from hotel_private.reservation_stays where reservation_id=rid and checked_out_at is not null)
   then raise invalid_parameter_value;end if;
  update hotel_private.reservations set guest_email=addr where id=rid and guest_email is null;
  return jsonb_build_object('code',hotel_private.issue_booking_claim(c,p,rid));
 end if;
 select id into sid from hotel_private.cashier_shifts where company_id=c and property_id=p and actor=a and currency=cur and closed_at is null;
 summary:=hotel_private.settlement_summary_internal(c,p,rid);
 if summary is null then raise invalid_parameter_value;end if;
 if op='collect' then
  if prior is null then
   if b.status<>'confirmed' or sid is null or sid is distinct from (d->>'shiftId')::uuid or
    (summary->>'dueMinor')::bigint is distinct from (d->>'expectedDue')::bigint or summary->>'dueMinor' is null then raise invalid_parameter_value;end if;
   perform 1 from hotel_private.cashier_shifts where id=sid and closed_at is null for update;
   if not found then raise invalid_parameter_value;end if;
  elsif (select network from hotel_private.receipt_networks where entry_id=prior) is distinct from net then raise invalid_parameter_value;
  end if;
  entry:=hotel_private.record_reservation_settlement(c,p,rid,req,'receipt',(d->>'amountMinor')::bigint,cur,payment,d->>'reference');
  if prior is null and net is not null then insert into hotel_private.receipt_networks values(entry,net);end if;
  summary:=hotel_private.settlement_summary_internal(c,p,rid);
 elsif op is distinct from 'balance' then raise invalid_parameter_value;end if;
 return jsonb_build_object('id',rid,'guest',b.guest_name,'status',b.status,'shiftId',sid,'summary',summary,'entryId',entry,
 'linked',exists(select from hotel_private.customer_reservation_links where reservation_id=rid and user_id is not null and revoked_at is null),
 'receipts',coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'method',e.method,'network',n.network,
 'amount',e.amount_minor,'reference',e.external_reference,'at',e.recorded_at,'kind',e.kind) order by e.recorded_at desc)
 from hotel_private.reservation_settlement_entries e left join hotel_private.receipt_networks n on n.entry_id=e.id
 where e.company_id=c and e.property_id=p and e.reservation_id=rid and e.reversal_of is null
 and not exists(select from hotel_private.reservation_settlement_entries z where z.reversal_of=e.id)),'[]'::jsonb));
end $$;
create function public.hotel_booking_cashier(c uuid,p uuid,d jsonb) returns jsonb
language sql security invoker set search_path='' as $$select hotel_private.booking_cashier(c,p,d)$$;
revoke all on function hotel_private.booking_cashier(uuid,uuid,jsonb),public.hotel_booking_cashier(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function hotel_private.booking_cashier(uuid,uuid,jsonb),public.hotel_booking_cashier(uuid,uuid,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;

-- Preserve all existing tickets and historic stays. Limits are opt-in.
alter table hotel_private.guest_menu
 add column per_order integer check(per_order between 0 and 999),
 add column per_day integer check(per_day between 0 and 999);

-- guest_services already serializes requests on the stay before ticket insertion.
create function hotel_private.limit_guest_request() returns trigger
language plpgsql security definer set search_path='' as $$
declare lim hotel_private.guest_menu; zone_name text;
begin
 select m.* into strict lim from hotel_private.guest_menu m where m.id=new.item;
 select pr.time_zone into strict zone_name from public.hotel_properties pr
 join hotel_private.reservation_stays s on s.company_id=pr.company_id and s.property_id=pr.id
 where s.reservation_id=new.res and s.checked_out_at is null and pr.id=lim.property_id and pr.company_id=lim.company_id for update of s;
 if new.qty>lim.per_order or (lim.per_day is not null and new.qty+(
   select coalesce(sum(t.qty-t.returned_qty),0) from hotel_private.guest_tickets t
   where t.res=new.res and t.item=new.item and t.state not in ('rejected','returned')
   and (t.created at time zone zone_name)::date=(new.created at time zone zone_name)::date
 )>lim.per_day) then new.state:='exception'; end if;
 return new;
end $$;
revoke all on function hotel_private.limit_guest_request() from public,anon,authenticated;
create trigger check_guest_request_limits before insert on hotel_private.guest_tickets
 for each row when(new.kind in ('supply','cafe')) execute function hotel_private.limit_guest_request();

alter function hotel_private.guest_services(uuid,uuid,jsonb) rename to guest_services_v151;
revoke all on function hotel_private.guest_services_v151(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
create function hotel_private.guest_services(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 result:=hotel_private.guest_services_v151(c,p,d-'orderCap'-'dayCap');
 if d->>'op'='menu' and (d?'orderCap' or d?'dayCap') then
  update hotel_private.guest_menu set
   per_order=case when d?'orderCap' then (d->>'orderCap')::int else per_order end,
   per_day=case when d?'dayCap' then (d->>'dayCap')::int else per_day end
  where company_id=c and property_id=p and id=(result->>'id')::uuid;
  if not found then raise insufficient_privilege; end if;
 elsif d->>'op'='view' then
  return result||jsonb_build_object('hotelZone',(select time_zone from public.hotel_properties where company_id=c and id=p),'serverTime',now(),'menu',coalesce((select jsonb_agg(j||jsonb_build_object(
   'orderCap',m.per_order,'dayCap',m.per_day) order by ord)
   from jsonb_array_elements(result->'menu') with ordinality as a(j,ord)
   join hotel_private.guest_menu m on m.id=(j->>'id')::uuid and m.company_id=c and m.property_id=p),'[]'));
 end if;
 return result;
end $$;
create or replace function public.hotel_guest_services(c uuid,p uuid,d jsonb) returns jsonb
language sql security invoker set search_path='' as $$select hotel_private.guest_services(c,p,d)$$;
revoke all on function hotel_private.guest_services(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function hotel_private.guest_services(uuid,uuid,jsonb) to authenticated;

create function hotel_private.guard_open_orders() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select from hotel_private.guest_tickets t where t.res=new.reservation_id
  and t.kind in ('supply','cafe') and t.state in ('open','exception','sent','delivered'))
 then raise exception 'stay_open_orders' using errcode='22023'; end if;
 return new;
end $$;
revoke all on function hotel_private.guard_open_orders() from public,anon,authenticated;
create trigger block_open_order_checkout before update of checked_out_at on hotel_private.reservation_stays
 for each row when(old.checked_out_at is null and new.checked_out_at is not null) execute function hotel_private.guard_open_orders();

create or replace function hotel_private.front_office_worklist(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare today date; items jsonb; tz text; cutoff time; due bigint;
begin
 if not hotel_private.can_manage_stays(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 select (now() at time zone pr.time_zone)::date  ,pr.time_zone into today,tz from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 select coalesce((select sp.check_out from hotel_private.property_stay_policy sp where sp.company_id=c and sp.property_id=p),'12:00'::time) into cutoff;
 select count(*) into due from hotel_private.reservation_stays s join hotel_private.room_allocations a on a.id=s.allocation_id
 where s.company_id=c and s.property_id=p and s.checked_out_at is null and a.departure=today;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.priority,x.arrival,x.reservation_id),'[]'::jsonb) into items from (
 select b.id as reservation_id,b.allocation_id,b.room_id,r.code as room_code,b.guest_name,case when s.checked_in_at is not null and s.checked_out_at is null then b.guest_phone end as phone,
 (a.departure+cutoff) at time zone tz as expected_at,
 orders.open_orders,orders.approvals,orders.oldest_order,a.arrival,a.departure,
 case when s.checked_out_at is not null then 'checkedOut' when s.reservation_id is not null then 'inHouse' when a.departure<=today then 'noShowReview' else 'arrivalDue' end as status,
 s.checked_in_at,s.checked_out_at,(select d.kind from hotel_private.stay_release_decisions d where d.reservation_id=b.id) as release_kind,
 case when s.reservation_id is not null and s.checked_out_at is null and a.departure<=today then 0 when s.reservation_id is not null and s.checked_out_at is null then 1 when s.reservation_id is null and a.departure<=today then 2 when s.reservation_id is null then 3 else 4 end as priority,
 exists(select 1 from hotel_private.customer_date_requests v where v.reservation_id=b.id and v.status='pending') as pending_date_request
 from hotel_private.reservations b join hotel_private.room_allocations a on a.id=b.allocation_id
 join hotel_private.rooms r on r.id=b.room_id left join hotel_private.reservation_stays s on s.reservation_id=b.id
 cross join lateral (select count(*) as open_orders,count(*) filter(where t.state='exception') as approvals,min(t.created) as oldest_order
 from hotel_private.guest_tickets t where t.res=b.id and t.kind in ('supply','cafe') and t.state in ('open','exception','sent','delivered')) orders
 where b.company_id=c and b.property_id=p and b.status='confirmed'
 and ((s.reservation_id is null and a.arrival<=today) or (s.reservation_id is not null and (s.checked_out_at is null or s.checked_out_at>=now()-interval '7 days')))
 order by priority,a.arrival,b.id limit 100) x;
 return jsonb_build_object('businessDate',today,'items',items,'serverTime',now(),'cutoff',left(cutoff::text,5),'dueToday',due);
end $$;
create or replace function hotel_private.guest_folio_snapshot(c uuid,p uuid,res uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('room',hotel_private.settlement_summary_internal(c,p,res),
 'services',coalesce((select jsonb_agg(jsonb_build_object('currency',v.currency,'charged',v.charged,'collected',v.collected,'due',greatest(v.charged-v.collected,0)) order by v.currency)
 from (select j.currency,coalesce(sum(j.amount_minor) filter(where j.kind='cafe_charge'),0) as charged,coalesce(sum(j.amount_minor) filter(where j.kind='cafe_collection'),0) as collected from hotel_private.guest_service_posting_sources j where j.company_id=c and j.property_id=p and j.reservation_id=res group by j.currency) v),'[]'::jsonb),
 'extras',coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'title',e.title,'quantity',e.quantity,'amountMinor',e.amount_minor,'currency',e.currency,'credited',exists(select 1 from hotel_private.reservation_extra_entries x where x.original_id=e.id)) order by e.occurred_at) from hotel_private.reservation_extra_entries e where e.company_id=c and e.property_id=p and e.reservation_id=res and e.kind='extra_charge'),'[]'::jsonb),
 'outstandingItems',coalesce((select sum(t.qty-t.returned_qty) from hotel_private.guest_tickets t where t.res=$3 and t.kind='supply' and t.returnable and t.state='done'),0),
 'pendingOrders',coalesce((select count(*) from hotel_private.guest_tickets t where t.res=$3 and t.kind in ('supply','cafe') and t.state in ('open','exception','sent','delivered')),0),
 'consumptionSources',(select count(*) from hotel_private.guest_consumption_events e where e.company_id=c and e.property_id=p and e.reservation_id=res))
$$;

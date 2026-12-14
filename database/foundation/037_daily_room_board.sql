-- B1.4h: daily physical-room planning board. Read-only, no booking or financial writes.
begin;
create function hotel_private.daily_room_board(c uuid,p uuid,day date,after_code text,after_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare today date; rows jsonb; totals jsonb; next_cursor jsonb; total bigint;
begin
 if not hotel_private.can_manage_stays(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select (now() at time zone pr.time_zone)::date into today from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 day:=coalesce(day,today);
 if not isfinite(day) or day<today or day>today+14 or (after_code is null)<>(after_id is null) or length(after_code)>32 then raise exception 'invalid_board_request' using errcode='22023';end if;
 with base as (
 select r.id as room_id,r.code as room_code,t.code as room_type,r.inventory_status,t.active as type_active,
 coalesce(v.state,'unknown') as readiness,
 s.reservation_id as occupant_id,sa.departure as occupant_departure,
 n.allocation_id as booked_allocation_id,b.id as booked_reservation_id,b.status as booking_status,
 coalesce(b.status='hold' and b.hold_expires_at<=now(),false) as expired_hold,
 exists(select 1 from hotel_private.maintenance_tickets m where m.company_id=c and m.property_id=p and m.room_id=r.id and m.severity='urgent' and m.status<>'closed') as urgent_maintenance,
 (select count(*) from hotel_private.reservations z join hotel_private.room_allocations a on a.id=z.allocation_id left join hotel_private.reservation_stays st on st.reservation_id=z.id where z.company_id=c and z.property_id=p and z.room_id=r.id and z.status='confirmed' and a.arrival=day and st.reservation_id is null) as scheduled_arrivals,
 (select count(*) from hotel_private.reservations z join hotel_private.room_allocations a on a.id=z.allocation_id left join hotel_private.reservation_stays st on st.reservation_id=z.id where z.company_id=c and z.property_id=p and z.room_id=r.id and z.status='confirmed' and a.departure=day and (st.reservation_id is null or st.checked_out_at is null)) as scheduled_departures
 from hotel_private.rooms r join hotel_private.room_types t on t.company_id=r.company_id and t.property_id=r.property_id and t.id=r.room_type_id
 left join hotel_private.room_readiness v on v.company_id=r.company_id and v.property_id=r.property_id and v.room_id=r.id
 left join hotel_private.reservation_stays s on s.company_id=r.company_id and s.property_id=r.property_id and s.room_id=r.id and s.checked_out_at is null
 left join hotel_private.room_allocations sa on sa.id=s.allocation_id
 left join hotel_private.room_nights n on n.company_id=r.company_id and n.property_id=r.property_id and n.room_id=r.id and n.night=day
 left join hotel_private.reservations b on b.company_id=r.company_id and b.property_id=r.property_id and b.allocation_id=n.allocation_id
 where r.company_id=c and r.property_id=p
 ), classified as (
 select x.*,case when x.inventory_status<>'active' or not x.type_active then 'blocked'
 when x.urgent_maintenance then 'urgentReview'
 when x.booked_allocation_id is not null then 'allocated'
 when day=today and x.occupant_id is not null then 'occupied'
 when day=today and x.readiness<>'ready' then 'notReady'
 when day=today then 'readyVacant' else 'unallocated' end as state,
 (x.occupant_id is not null and x.occupant_departure<=today) as departure_review
 from base x
 ), page as (
 select * from classified x where after_code is null or (x.room_code,x.room_id)>(after_code,after_id) order by x.room_code,x.room_id limit 101
 ), shown as (select * from page order by room_code,room_id limit 100)
 select (select coalesce(jsonb_agg(to_jsonb(x) order by x.room_code,x.room_id),'[]'::jsonb) from shown x),
 jsonb_build_object('rooms',count(*),'blocked',count(*) filter(where state='blocked'),'urgentReview',count(*) filter(where state='urgentReview'),'allocated',count(*) filter(where state='allocated'),'occupied',count(*) filter(where state='occupied'),'notReady',count(*) filter(where state='notReady'),'readyVacant',count(*) filter(where state='readyVacant'),'unallocated',count(*) filter(where state='unallocated'),
 'actualOccupied',count(*) filter(where occupant_id is not null),'departureReview',count(*) filter(where departure_review),'scheduledArrivals',coalesce(sum(scheduled_arrivals),0),'scheduledDepartures',coalesce(sum(scheduled_departures),0)),
 (select case when (select count(*) from page)>100 then (select jsonb_build_object('code',x.room_code,'id',x.room_id) from shown x order by x.room_code desc,x.room_id desc limit 1) else null end)
 into rows,totals,next_cursor from classified;
 return jsonb_build_object('businessDate',today,'date',day,'totals',totals,'items',rows,'nextCursor',next_cursor);
end $$;
revoke all on function hotel_private.daily_room_board(uuid,uuid,date,text,uuid) from public,anon,authenticated;
grant execute on function hotel_private.daily_room_board(uuid,uuid,date,text,uuid) to authenticated;
create function public.hotel_daily_room_board(c uuid,p uuid,day date,after_code text,after_id uuid)
returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.daily_room_board(c,p,day,after_code,after_id) $$;
revoke all on function public.hotel_daily_room_board(uuid,uuid,date,text,uuid) from public,anon,authenticated;
grant execute on function public.hotel_daily_room_board(uuid,uuid,date,text,uuid) to authenticated;
commit;

-- B1.4e: same-category physical move during a confirmed active stay.
begin;
alter table hotel_private.reservation_stays add column check_in_allocation_id uuid;
update hotel_private.reservation_stays set check_in_allocation_id=allocation_id;
alter table hotel_private.reservation_stays alter column check_in_allocation_id set not null,
 add foreign key(company_id,property_id,check_in_allocation_id) references hotel_private.room_allocations(company_id,property_id,id);
alter table hotel_private.reservation_room_changes add column in_house_effective_date date;
create unique index in_house_move_allocation_once on hotel_private.reservation_room_changes(next_allocation_id) where in_house_effective_date is not null;

create or replace function hotel_private.guard_arrived_reservation()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if (new.status,new.allocation_id,new.room_id) is distinct from (old.status,old.allocation_id,old.room_id)
 and exists(select 1 from hotel_private.reservation_stays s where s.reservation_id=old.id) then
  if new.status=old.status and exists(
   select 1 from hotel_private.reservation_room_changes m join hotel_private.reservation_stays s on s.reservation_id=m.reservation_id
   where m.company_id=old.company_id and m.property_id=old.property_id and m.reservation_id=old.id and m.in_house_effective_date is not null
   and m.previous_allocation_id=old.allocation_id and m.previous_room_id=old.room_id and m.next_allocation_id=new.allocation_id and m.next_room_id=new.room_id
   and m.actor_id=auth.uid() and s.checked_out_at is null and s.allocation_id=old.allocation_id and s.room_id=old.room_id
  ) then return new;end if;
  raise exception 'stay_already_started' using errcode='22023';
 end if;
 return new;
end $$;
create or replace function hotel_private.record_stay_action(c uuid,p uuid,res uuid,alloc uuid,req uuid,op text,confirmed boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); b hotel_private.reservations%rowtype; a hotel_private.room_allocations%rowtype; s hotel_private.reservation_stays%rowtype; today date;
begin
 if not hotel_private.can_manage_stays(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if res is null or alloc is null or req is null or op is null or op not in ('checkIn','checkOut') or confirmed is distinct from true then raise exception 'invalid_stay_action' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('stay:'||c::text||':'||p::text||':'||op||':'||req::text,0));
 select * into s from hotel_private.reservation_stays v where v.company_id=c and v.property_id=p and
 ((op='checkIn' and v.check_in_request_id=req) or (op='checkOut' and v.check_out_request_id=req));
 if found then
  if s.reservation_id<>res or (case when op='checkIn' then s.check_in_allocation_id else s.allocation_id end)<>alloc or (op='checkIn' and s.checked_in_by<>actor) or (op='checkOut' and s.checked_out_by<>actor) then raise exception 'idempotency_conflict' using errcode='22023'; end if;
  return jsonb_build_object('reservationId',res,'status',case when s.checked_out_at is null then 'inHouse' else 'checkedOut' end,'checkedInAt',s.checked_in_at,'checkedOutAt',s.checked_out_at);
 end if;
 select * into b from hotel_private.reservations v where v.company_id=c and v.property_id=p and v.id=res for update;
 if not found or b.status<>'confirmed' or b.allocation_id<>alloc then raise exception 'stay_unavailable' using errcode='22023'; end if;
 select * into a from hotel_private.room_allocations v where v.company_id=c and v.property_id=p and v.id=alloc;
 select (clock_timestamp() at time zone pr.time_zone)::date into today from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 perform 1 from hotel_private.rooms r where r.company_id=c and r.property_id=p and r.id=b.room_id for update;
 if op='checkIn' then
  if today<a.arrival or today>=a.departure or exists(select 1 from hotel_private.reservation_stays v where v.reservation_id=res)
   or exists(select 1 from hotel_private.customer_date_requests v where v.reservation_id=res and v.status='pending')
   or not exists(select 1 from hotel_private.reservation_prices v where v.reservation_id=res)
   then raise exception 'check_in_requires_review' using errcode='22023'; end if;
  if not exists(select 1 from hotel_private.rooms r join hotel_private.room_types t on t.company_id=r.company_id and t.property_id=r.property_id and t.id=r.room_type_id
  where r.company_id=c and r.property_id=p and r.id=b.room_id and r.inventory_status='active' and t.active and a.adults+a.children<=least(r.capacity,t.max_occupancy))
  or (select count(*) from hotel_private.room_nights n where n.company_id=c and n.property_id=p and n.room_id=b.room_id and n.allocation_id=alloc and n.night>=a.arrival and n.night<a.departure)<>a.departure-a.arrival
  then raise exception 'room_unavailable' using errcode='22023'; end if;
  insert into hotel_private.reservation_stays(company_id,property_id,reservation_id,allocation_id,room_id,checked_in_by,check_in_request_id,check_in_allocation_id)
  values(c,p,res,alloc,b.room_id,actor,req,alloc) returning * into s;
 else
  update hotel_private.reservation_stays v set checked_out_at=clock_timestamp(),checked_out_by=actor,check_out_request_id=req
  where v.company_id=c and v.property_id=p and v.reservation_id=res and v.allocation_id=alloc and v.checked_out_at is null returning * into s;
  if not found then raise exception 'check_out_requires_active_stay' using errcode='22023'; end if;
 end if;
 return jsonb_build_object('reservationId',res,'status',case when s.checked_out_at is null then 'inHouse' else 'checkedOut' end,'checkedInAt',s.checked_in_at,'checkedOutAt',s.checked_out_at);
end $$;

create function hotel_private.in_house_room_options(c uuid,p uuid,res uuid,expected_alloc uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare b hotel_private.reservations%rowtype;a hotel_private.room_allocations%rowtype;today date;items jsonb;
begin
 if not hotel_private.can_manage_stays(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select * into b from hotel_private.reservations x where x.company_id=c and x.property_id=p and x.id=res and x.allocation_id=expected_alloc and x.status='confirmed';
 if not found or not exists(select 1 from hotel_private.reservation_stays s where s.reservation_id=res and s.allocation_id=expected_alloc and s.checked_out_at is null) then raise exception 'active_stay_required' using errcode='22023';end if;
 select * into a from hotel_private.room_allocations x where x.id=expected_alloc;
 select (now() at time zone pr.time_zone)::date into today from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 if today<a.arrival or today>=a.departure then raise exception 'remaining_stay_required' using errcode='22023';end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.room_code,x.room_id),'[]'::jsonb) into items from (
 select r.id as room_id,r.code as room_code from hotel_private.rooms r join hotel_private.rooms old on old.id=b.room_id and old.room_type_id=r.room_type_id
 join hotel_private.room_types t on t.company_id=r.company_id and t.property_id=r.property_id and t.id=r.room_type_id
 join hotel_private.room_readiness v on v.company_id=r.company_id and v.property_id=r.property_id and v.room_id=r.id and v.state='ready'
 where r.company_id=c and r.property_id=p and r.id<>b.room_id and r.inventory_status='active' and t.active and a.adults+a.children<=least(r.capacity,t.max_occupancy)
 and not exists(select 1 from hotel_private.room_nights n where n.company_id=c and n.property_id=p and n.room_id=r.id and n.night>=today and n.night<a.departure)
 and not exists(select 1 from hotel_private.reservation_stays s where s.company_id=c and s.property_id=p and s.room_id=r.id and s.checked_out_at is null)
 and not exists(select 1 from hotel_private.maintenance_tickets m where m.company_id=c and m.property_id=p and m.room_id=r.id and m.severity='urgent' and m.status<>'closed')
 order by r.code,r.id limit 100) x;
 return jsonb_build_object('reservationId',res,'allocationId',expected_alloc,'effectiveDate',today,'departure',a.departure,'items',items);
end $$;
create function hotel_private.move_in_house_room(c uuid,p uuid,res uuid,expected_alloc uuid,target uuid,expected_date date,req uuid,why text,confirmed boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();b hotel_private.reservations%rowtype;a hotel_private.room_allocations%rowtype;s hotel_private.reservation_stays%rowtype;prior hotel_private.reservation_room_changes%rowtype;today date;next_alloc uuid;move_id uuid;clean text:=nullif(btrim(why),'');room_type uuid;
begin
 if not hotel_private.can_manage_stays(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if res is null or expected_alloc is null or target is null or expected_date is null or not isfinite(expected_date) or req is null or clean is null or length(clean)>500 or confirmed is distinct from true then raise exception 'invalid_room_move' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('in-house-move:'||c::text||':'||p::text||':'||actor::text||':'||req::text,0));
 select * into prior from hotel_private.reservation_room_changes m where m.company_id=c and m.property_id=p and m.actor_id=actor and m.request_id=req;
 if found then
  if prior.reservation_id<>res or prior.previous_allocation_id<>expected_alloc or prior.next_room_id<>target or prior.in_house_effective_date is distinct from expected_date or prior.reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return prior.id;
 end if;
 select * into b from hotel_private.reservations x where x.company_id=c and x.property_id=p and x.id=res for update;
 if not found or b.status<>'confirmed' or b.allocation_id<>expected_alloc or b.room_id=target then raise exception 'stay_changed' using errcode='22023';end if;
 select * into s from hotel_private.reservation_stays x where x.company_id=c and x.property_id=p and x.reservation_id=res for update;
 if not found or s.checked_out_at is not null or s.allocation_id<>expected_alloc or s.room_id<>b.room_id then raise exception 'active_stay_required' using errcode='22023';end if;
 select * into a from hotel_private.room_allocations x where x.id=expected_alloc;
 select (clock_timestamp() at time zone pr.time_zone)::date into today from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 if today<>expected_date or today<a.arrival or today>=a.departure then raise exception 'remaining_stay_changed' using errcode='22023';end if;
 perform 1 from hotel_private.rooms x where x.company_id=c and x.property_id=p and x.id in (b.room_id,target) order by x.id for update;
 select x.room_type_id into room_type from hotel_private.rooms x where x.id=b.room_id;
 perform 1 from hotel_private.room_types x where x.company_id=c and x.property_id=p and x.id=room_type for share;
 if not exists(select 1 from hotel_private.rooms r join hotel_private.room_types t on t.company_id=r.company_id and t.property_id=r.property_id and t.id=r.room_type_id
 join hotel_private.room_readiness v on v.company_id=r.company_id and v.property_id=r.property_id and v.room_id=r.id and v.state='ready'
 where r.company_id=c and r.property_id=p and r.id=target and r.room_type_id=room_type and r.inventory_status='active' and t.active and a.adults+a.children<=least(r.capacity,t.max_occupancy))
 or exists(select 1 from hotel_private.reservation_stays x where x.company_id=c and x.property_id=p and x.room_id=target and x.checked_out_at is null)
 or exists(select 1 from hotel_private.maintenance_tickets x where x.company_id=c and x.property_id=p and x.room_id=target and x.severity='urgent' and x.status<>'closed')
 then raise exception 'target_room_not_ready' using errcode='22023';end if;
 if exists(select 1 from hotel_private.room_nights n where n.company_id=c and n.property_id=p and n.room_id=target and n.night>=today and n.night<a.departure) then raise exception 'room_already_allocated' using errcode='23505';end if;
 if (select count(*) from hotel_private.room_nights n where n.company_id=c and n.property_id=p and n.room_id=b.room_id and n.allocation_id=expected_alloc and n.night>=today and n.night<a.departure)<>a.departure-today then raise exception 'remaining_allocation_incomplete' using errcode='22023';end if;
 -- Preserve contracted dates on the new allocation; only today's and future booked nights move.
 insert into hotel_private.room_allocations(company_id,property_id,room_id,arrival,departure,adults,children,request_id,created_by)
 values(c,p,target,a.arrival,a.departure,a.adults,a.children,gen_random_uuid(),actor) returning id into next_alloc;
 insert into hotel_private.room_nights(company_id,property_id,room_id,night,allocation_id)
 select c,p,target,today+n,next_alloc from generate_series(0,a.departure-today-1) as days(n);
 insert into hotel_private.reservation_room_changes(company_id,property_id,reservation_id,previous_allocation_id,next_allocation_id,previous_room_id,next_room_id,request_id,actor_id,reason,in_house_effective_date)
 values(c,p,res,expected_alloc,next_alloc,b.room_id,target,req,actor,clean,today) returning id into move_id;
 update hotel_private.reservations x set allocation_id=next_alloc,room_id=target where x.id=res;
 update hotel_private.reservation_stays x set allocation_id=next_alloc,room_id=target where x.reservation_id=res;
 delete from hotel_private.room_nights n where n.company_id=c and n.property_id=p and n.allocation_id=expected_alloc and n.night>=today;
 if not exists(select 1 from hotel_private.room_readiness v where v.company_id=c and v.property_id=p and v.room_id=b.room_id and v.state='dirty') then
  perform hotel_private.write_room_readiness(c,p,b.room_id,actor,gen_random_uuid(),null,'dirty','Room vacated by in-house move');
 end if;
 return move_id;
end $$;
revoke all on function hotel_private.in_house_room_options(uuid,uuid,uuid,uuid),hotel_private.move_in_house_room(uuid,uuid,uuid,uuid,uuid,date,uuid,text,boolean) from public,anon,authenticated;
grant execute on function hotel_private.in_house_room_options(uuid,uuid,uuid,uuid),hotel_private.move_in_house_room(uuid,uuid,uuid,uuid,uuid,date,uuid,text,boolean) to authenticated;
create function public.hotel_in_house_room_options(c uuid,p uuid,res uuid,expected_alloc uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.in_house_room_options(c,p,res,expected_alloc) $$;
create function public.hotel_move_in_house_room(c uuid,p uuid,res uuid,expected_alloc uuid,target uuid,expected_date date,req uuid,why text,confirmed boolean) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.move_in_house_room(c,p,res,expected_alloc,target,expected_date,req,why,confirmed) $$;
revoke all on function public.hotel_in_house_room_options(uuid,uuid,uuid,uuid),public.hotel_move_in_house_room(uuid,uuid,uuid,uuid,uuid,date,uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.hotel_in_house_room_options(uuid,uuid,uuid,uuid),public.hotel_move_in_house_room(uuid,uuid,uuid,uuid,uuid,date,uuid,text,boolean) to authenticated;
commit;

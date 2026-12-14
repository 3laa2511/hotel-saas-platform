-- B1.4a: actual occupancy lifecycle, independent of booked room nights and financial posting.
begin;
create table hotel_private.reservation_stays(
 reservation_id uuid primary key,company_id uuid not null,property_id uuid not null,
 allocation_id uuid not null,room_id uuid not null,
 checked_in_at timestamptz not null default clock_timestamp(),checked_in_by uuid not null,check_in_request_id uuid not null,
 checked_out_at timestamptz,checked_out_by uuid,check_out_request_id uuid,
 unique(company_id,property_id,check_in_request_id),unique(company_id,property_id,check_out_request_id),
 foreign key(company_id,property_id,reservation_id) references hotel_private.reservations(company_id,property_id,id),
 foreign key(company_id,property_id,allocation_id,room_id) references hotel_private.room_allocations(company_id,property_id,id,room_id),
 check((checked_out_at is null and checked_out_by is null and check_out_request_id is null) or (checked_out_at>=checked_in_at and checked_out_by is not null and check_out_request_id is not null))
);
create unique index one_actual_occupant_per_room on hotel_private.reservation_stays(company_id,property_id,room_id) where checked_out_at is null;
alter table hotel_private.reservation_stays enable row level security;
revoke all on hotel_private.reservation_stays from public,anon,authenticated;

create function hotel_private.can_manage_stays(c uuid,p uuid)
returns boolean language sql stable security invoker set search_path='' as $$
 select hotel_private.current_session_exists() and hotel_private.can_allocate_room(auth.uid(),c,p) and (
 exists(select 1 from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=auth.uid() and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
 or exists(select 1 from public.hotel_department_grants g join public.hotel_departments d on d.company_id=g.company_id and d.property_id=g.property_id and d.id=g.department_id where g.company_id=c and g.property_id=p and g.user_id=auth.uid() and g.role in ('frontDeskManager','frontDesk') and d.code='frontOffice' and d.active and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())))
$$;
revoke all on function hotel_private.can_manage_stays(uuid,uuid) from public,anon,authenticated;
-- Freeze the original allocation after arrival. In-house moves, extensions and early-release policies require dedicated operations.
create function hotel_private.guard_arrived_reservation()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if (new.status,new.allocation_id,new.room_id) is distinct from (old.status,old.allocation_id,old.room_id)
 and exists(select 1 from hotel_private.reservation_stays s where s.reservation_id=old.id)
 then raise exception 'stay_already_started' using errcode='22023'; end if;
 return new;
end $$;
revoke all on function hotel_private.guard_arrived_reservation() from public,anon,authenticated;
create trigger guard_arrived_reservation before update of status,allocation_id,room_id on hotel_private.reservations for each row execute function hotel_private.guard_arrived_reservation();

create function hotel_private.guard_arrived_date_request()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform 1 from hotel_private.reservations b where b.company_id=new.company_id and b.property_id=new.property_id and b.id=new.reservation_id for update;
 if exists(select 1 from hotel_private.reservation_stays s where s.reservation_id=new.reservation_id) then raise exception 'stay_already_started' using errcode='22023'; end if;
 return new;
end $$;
revoke all on function hotel_private.guard_arrived_date_request() from public,anon,authenticated;
create trigger guard_arrived_date_request before insert on hotel_private.customer_date_requests for each row execute function hotel_private.guard_arrived_date_request();

create function hotel_private.record_stay_action(c uuid,p uuid,res uuid,alloc uuid,req uuid,op text,confirmed boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); b hotel_private.reservations%rowtype; a hotel_private.room_allocations%rowtype; s hotel_private.reservation_stays%rowtype; today date;
begin
 if not hotel_private.can_manage_stays(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if res is null or alloc is null or req is null or op is null or op not in ('checkIn','checkOut') or confirmed is distinct from true then raise exception 'invalid_stay_action' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('stay:'||c::text||':'||p::text||':'||op||':'||req::text,0));
 select * into s from hotel_private.reservation_stays v where v.company_id=c and v.property_id=p and
 ((op='checkIn' and v.check_in_request_id=req) or (op='checkOut' and v.check_out_request_id=req));
 if found then
  if s.reservation_id<>res or s.allocation_id<>alloc or (op='checkIn' and s.checked_in_by<>actor) or (op='checkOut' and s.checked_out_by<>actor) then raise exception 'idempotency_conflict' using errcode='22023'; end if;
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
  insert into hotel_private.reservation_stays(company_id,property_id,reservation_id,allocation_id,room_id,checked_in_by,check_in_request_id)
  values(c,p,res,alloc,b.room_id,actor,req) returning * into s;
 else
  update hotel_private.reservation_stays v set checked_out_at=clock_timestamp(),checked_out_by=actor,check_out_request_id=req
  where v.company_id=c and v.property_id=p and v.reservation_id=res and v.allocation_id=alloc and v.checked_out_at is null returning * into s;
  if not found then raise exception 'check_out_requires_active_stay' using errcode='22023'; end if;
 end if;
 return jsonb_build_object('reservationId',res,'status',case when s.checked_out_at is null then 'inHouse' else 'checkedOut' end,'checkedInAt',s.checked_in_at,'checkedOutAt',s.checked_out_at);
end $$;
create function hotel_private.front_office_worklist(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare today date; items jsonb;
begin
 if not hotel_private.can_manage_stays(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 select (now() at time zone pr.time_zone)::date into today from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.priority,x.arrival,x.reservation_id),'[]'::jsonb) into items from (
 select b.id as reservation_id,b.allocation_id,b.room_id,r.code as room_code,b.guest_name,a.arrival,a.departure,
 case when s.checked_out_at is not null then 'checkedOut' when s.reservation_id is not null then 'inHouse' when a.departure<=today then 'noShowReview' else 'arrivalDue' end as status,
 s.checked_in_at,s.checked_out_at,
 case when s.reservation_id is not null and s.checked_out_at is null and a.departure<=today then 0 when s.reservation_id is not null and s.checked_out_at is null then 1 when s.reservation_id is null and a.departure<=today then 2 when s.reservation_id is null then 3 else 4 end as priority,
 exists(select 1 from hotel_private.customer_date_requests v where v.reservation_id=b.id and v.status='pending') as pending_date_request
 from hotel_private.reservations b join hotel_private.room_allocations a on a.id=b.allocation_id
 join hotel_private.rooms r on r.id=b.room_id left join hotel_private.reservation_stays s on s.reservation_id=b.id
 where b.company_id=c and b.property_id=p and b.status='confirmed'
 and ((s.reservation_id is null and a.arrival<=today) or (s.reservation_id is not null and (s.checked_out_at is null or s.checked_out_at>=now()-interval '7 days')))
 order by priority,a.arrival,b.id limit 100) x;
 return jsonb_build_object('businessDate',today,'items',items);
end $$;
revoke all on function hotel_private.record_stay_action(uuid,uuid,uuid,uuid,uuid,text,boolean),hotel_private.front_office_worklist(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.record_stay_action(uuid,uuid,uuid,uuid,uuid,text,boolean),hotel_private.front_office_worklist(uuid,uuid) to authenticated;
create function public.hotel_record_stay_action(c uuid,p uuid,res uuid,alloc uuid,req uuid,op text,confirmed boolean) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.record_stay_action(c,p,res,alloc,req,op,confirmed) $$;
create function public.hotel_front_office_worklist(c uuid,p uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.front_office_worklist(c,p) $$;
revoke all on function public.hotel_record_stay_action(uuid,uuid,uuid,uuid,uuid,text,boolean),public.hotel_front_office_worklist(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_record_stay_action(uuid,uuid,uuid,uuid,uuid,text,boolean),public.hotel_front_office_worklist(uuid,uuid) to authenticated;
commit;

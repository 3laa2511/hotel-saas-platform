begin;
create table hotel_private.property_stay_policy(
 company_id uuid not null,property_id uuid not null,
 check_in time not null default '15:00',check_out time not null default '12:00',
 min_nights int not null default 1,max_nights int not null default 14,
 policy_text text not null default '' check(length(policy_text)<=1000),
 primary key(company_id,property_id),foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 check(min_nights between 1 and 14 and max_nights between min_nights and 14)
);
alter table hotel_private.property_stay_policy enable row level security;
revoke all on hotel_private.property_stay_policy from public,anon,authenticated;
-- Policy applies to newly requested bookings. Earlier confirmed stays keep their terms.
create function hotel_private.guard_new_stay_policy() returns trigger language plpgsql security definer set search_path='' as $$
declare c uuid; p uuid; a date; b date;
begin
 c:=new.company_id;p:=new.property_id;
 if tg_table_name='web_requests' then a:=new.arrival;b:=new.departure;
 else select n.arrival,n.departure into strict a,b from hotel_private.room_allocations n where n.company_id=c and n.property_id=p and n.id=new.allocation_id;
 end if;
 if exists(select from hotel_private.property_stay_policy q where q.company_id=c and q.property_id=p and b-a not between q.min_nights and q.max_nights)
 then raise exception 'stay_policy_length' using errcode='22023';end if;
 return new;
end $$;
revoke all on function hotel_private.guard_new_stay_policy() from public,anon,authenticated;
create trigger guard_web_stay_policy before insert on hotel_private.web_requests for each row execute function hotel_private.guard_new_stay_policy();
create trigger guard_reservation_stay_policy before insert on hotel_private.reservations for each row execute function hotel_private.guard_new_stay_policy();
-- A new wrapper preserves all previously approved operations and their guards.
alter function hotel_private.room_desk(uuid,uuid,jsonb) rename to room_desk_v100;
revoke all on function hotel_private.room_desk_v100(uuid,uuid,jsonb) from public,anon,authenticated;
create function hotel_private.room_desk(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare op text:=d->>'op';cat jsonb; pol hotel_private.property_stay_policy; mgr boolean;
 b hotel_private.reservations; a hotel_private.room_allocations; r hotel_private.rooms; q jsonb;
 day date; ref uuid; new_a date:=(d->>'arrival')::date;new_b date:=(d->>'departure')::date;plan uuid:=(d->>'planId')::uuid;
begin
 if not hotel_private.branch_session(c,p,null) or not hotel_private.can_allocate_room(auth.uid(),c,p) then raise insufficient_privilege;end if;
 select (now() at time zone time_zone)::date into strict day from public.hotel_properties where id=p and company_id=c and active;
 mgr:=exists(select from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=auth.uid() and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()));
 select * into pol from hotel_private.property_stay_policy where company_id=c and property_id=p;
 if op='catalog' then
  cat:=hotel_private.room_desk_v100(c,p,d);
  return cat||jsonb_build_object('policy',jsonb_build_object('checkIn',left(coalesce(pol.check_in,'15:00'::time)::text,5),'checkOut',left(coalesce(pol.check_out,'12:00'::time)::text,5),'min',coalesce(pol.min_nights,1),'max',coalesce(pol.max_nights,14),'text',coalesce(pol.policy_text,'')),
   'rooms',coalesce((select jsonb_agg(j||jsonb_build_object('typeId',x.room_type_id,'buildingId',l.building_id,'nights',coalesce((select jsonb_agg(n.night order by n.night) from hotel_private.room_nights n where n.room_id=x.id and n.company_id=c and n.property_id=p and n.night>=day and n.night<day+14),'[]'::jsonb))) from jsonb_array_elements(cat->'rooms') j join hotel_private.rooms x on x.id=(j->>'id')::uuid left join hotel_private.unit_locations l on l.room_id=x.id),'[]'::jsonb),
   'plans',coalesce((select jsonb_agg(jsonb_build_object('id',v.id,'name',v.name,'typeId',v.room_type_id,'start',v.valid_from,'end',v.valid_to)) from hotel_private.rate_plans v where v.company_id=c and v.property_id=p and v.active),'[]'::jsonb),
   'reservations',coalesce((select jsonb_agg(j||jsonb_build_object('roomId',v.room_id,'typeId',x.room_type_id,'adults',n.adults,'children',n.children,'planId',z.rate_plan_id)) from jsonb_array_elements(cat->'reservations') j join hotel_private.reservations v on v.id=(j->>'id')::uuid join hotel_private.rooms x on x.id=v.room_id join hotel_private.room_allocations n on n.id=v.allocation_id left join hotel_private.reservation_prices z on z.reservation_id=v.id),'[]'::jsonb));
 elsif op='policy' and mgr then
  insert into hotel_private.property_stay_policy(company_id,property_id,check_in,check_out,min_nights,max_nights,policy_text)
  values(c,p,(d->>'checkIn')::time,(d->>'checkOut')::time,(d->>'min')::int,(d->>'max')::int,coalesce(btrim(d->>'text'),''))
  on conflict(company_id,property_id) do update set check_in=excluded.check_in,check_out=excluded.check_out,min_nights=excluded.min_nights,max_nights=excluded.max_nights,policy_text=excluded.policy_text;
  insert into hotel_private.room_setup_log(company_id,property_id,actor,operation,object_id,details) values(c,p,auth.uid(),op,p,d);
  return jsonb_build_object('id',p);
 elsif op='editLocation' and mgr then
  select * into strict r from hotel_private.rooms where id=(d->>'id')::uuid and company_id=c and property_id=p and desk_revision=(d->>'revision')::int and inventory_status='active' and not desk_paused for update;
  if exists(select from hotel_private.room_nights n where n.room_id=r.id and n.night>=day) or exists(select from hotel_private.reservation_stays s where s.room_id=r.id and s.checked_out_at is null) or exists(select from hotel_private.maintenance_tickets m where m.room_id=r.id and m.status<>'closed') then raise invalid_parameter_value;end if;
  if not exists(select from hotel_private.room_types t where t.id=(d->>'typeId')::uuid and t.company_id=c and t.property_id=p and t.active and t.max_occupancy>=r.capacity) or not exists(select from hotel_private.property_buildings h where h.id=(d->>'buildingId')::uuid and h.company_id=c and h.property_id=p and d->>'floor'=any(h.floors)) then raise invalid_parameter_value;end if;
  update hotel_private.rooms set room_type_id=(d->>'typeId')::uuid,desk_revision=desk_revision+1 where id=r.id;
  insert into hotel_private.unit_locations(company_id,property_id,room_id,building_id,floor_label) values(c,p,r.id,(d->>'buildingId')::uuid,d->>'floor')
  on conflict(room_id) do update set building_id=excluded.building_id,floor_label=excluded.floor_label;
  insert into hotel_private.room_setup_log(company_id,property_id,actor,operation,object_id,details) values(c,p,auth.uid(),op,r.id,jsonb_build_object('priorType',r.room_type_id,'new',d));
  return jsonb_build_object('id',r.id);
 elsif op in ('changeRoom','quoteDates','changeDates') then
  if not hotel_private.can_manage_stays(c,p) then raise insufficient_privilege;end if;
  select * into strict b from hotel_private.reservations where id=(d->>'id')::uuid and company_id=c and property_id=p and allocation_id=(d->>'allocation')::uuid and status in ('confirmed','hold') for update;
  if exists(select from hotel_private.reservation_stays s where s.reservation_id=b.id) or exists(select from hotel_private.reservation_group_members g where g.reservation_id=b.id) or exists(select from hotel_private.customer_date_requests x where x.reservation_id=b.id and x.status='pending') then raise invalid_parameter_value;end if;
  select * into strict a from hotel_private.room_allocations where id=b.allocation_id and company_id=c and property_id=p;
  if op='changeRoom' then
   ref:=hotel_private.change_reservation_room(c,p,b.id,b.room_id,(d->>'roomId')::uuid,(d->>'requestId')::uuid,d->>'reason');
  else
   if new_b-new_a not between coalesce(pol.min_nights,1) and coalesce(pol.max_nights,14) or not coalesce(hotel_private.valid_stay(c,p,new_a,new_b,a.adults,a.children),false) then raise invalid_parameter_value;end if;
   if op='quoteDates' then
    if exists(select from hotel_private.room_nights n where n.room_id=b.room_id and n.night>=new_a and n.night<new_b and n.allocation_id<>b.allocation_id) then raise invalid_parameter_value;end if;
    q:=hotel_private.calculate_price(c,p,b.room_id,new_a,new_b,a.adults,a.children,plan,null);
    return jsonb_build_object('quote',q);
   end if;
   ref:=hotel_private.change_reservation_dates(c,p,b.id,b.allocation_id,new_a,new_b,plan,null,(d->>'total')::bigint,(d->>'requestId')::uuid,d->>'reason');
  end if;
  return jsonb_build_object('id',ref);
 elsif op in ('book','search') and (new_b-new_a not between coalesce(pol.min_nights,1) and coalesce(pol.max_nights,14)) then raise invalid_parameter_value;
 else return hotel_private.room_desk_v100(c,p,d);
 end if;
 raise insufficient_privilege;
end $$;
create or replace function public.hotel_room_desk(c uuid,p uuid,d jsonb) returns jsonb language sql security invoker set search_path='' as $$select hotel_private.room_desk(c,p,d)$$;
revoke all on function hotel_private.room_desk(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function hotel_private.room_desk(uuid,uuid,jsonb) to authenticated;
create or replace function hotel_invite_private.portal_info(c uuid,p uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('name',coalesce(e.brand_name,h.name),'accent',coalesce(e.accent,'#2563eb'),'onlineBooking',coalesce(e.online_booking,true),'guestOrders',coalesce(e.guest_orders,true),
 'policy',jsonb_build_object('checkIn',left(coalesce(q.check_in,'15:00'::time)::text,5),'checkOut',left(coalesce(q.check_out,'12:00'::time)::text,5),'min',coalesce(q.min_nights,1),'max',coalesce(q.max_nights,14),'text',coalesce(q.policy_text,'')))
 from public.hotel_properties h join public.hotel_companies co on co.id=h.company_id and co.active
 left join hotel_private.property_experience e on e.company_id=h.company_id and e.property_id=h.id
 left join hotel_private.property_stay_policy q on q.company_id=h.company_id and q.property_id=h.id
 where h.id=p and h.company_id=c and h.active
$$;
alter function hotel_private.web_booking(uuid,uuid,jsonb) rename to web_booking_v100;
revoke all on function hotel_private.web_booking_v100(uuid,uuid,jsonb) from public,anon,authenticated;
create function hotel_private.web_booking(c uuid,p uuid,d jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if d->>'action' in ('webSearch','webSubmit') and (exists(select from hotel_private.property_experience e where e.company_id=c and e.property_id=p and not e.online_booking)
 or exists(select from hotel_private.property_stay_policy q where q.company_id=c and q.property_id=p and ((d->>'departure')::date-(d->>'arrival')::date) not between q.min_nights and q.max_nights)) then raise invalid_parameter_value;end if;
 return hotel_private.web_booking_v100(c,p,d);
end $$;
create or replace function public.hotel_web_booking(c uuid,p uuid,d jsonb) returns jsonb language sql security invoker set search_path='' as $$select hotel_private.web_booking(c,p,d)$$;
revoke all on function hotel_private.web_booking(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function hotel_private.web_booking(uuid,uuid,jsonb) to authenticated;
commit;

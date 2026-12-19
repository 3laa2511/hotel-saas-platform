begin;
create table hotel_private.property_buildings(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,
 name text not null check(length(btrim(name)) between 1 and 100),
 floors text[] not null check(cardinality(floors) between 1 and 150),
 unique(company_id,property_id,id),unique(company_id,property_id,name),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
create table hotel_private.unit_locations(
 company_id uuid not null,property_id uuid not null,room_id uuid primary key,building_id uuid not null,
 floor_label text not null check(length(floor_label) between 1 and 32),
 foreign key(company_id,property_id,room_id) references hotel_private.rooms(company_id,property_id,id),
 foreign key(company_id,property_id,building_id) references hotel_private.property_buildings(company_id,property_id,id)
);
create table hotel_private.rate_submissions(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,
 room_type_id uuid not null, name text not null check(length(btrim(name)) between 1 and 160),
 nightly_minor bigint not null check(nightly_minor between 1 and 1000000000),
 currency text not null, tax_bps int not null check(tax_bps between 0 and 10000),
 starts date not null,ends date not null, check(isfinite(starts) and isfinite(ends) and ends>=starts),
 author uuid not null,plan_id uuid unique,
 foreign key(company_id,property_id,room_type_id) references hotel_private.room_types(company_id,property_id,id),
 foreign key(company_id,property_id,plan_id) references hotel_private.rate_plans(company_id,property_id,id),
 unique(company_id,property_id,room_type_id,name,starts,ends,nightly_minor,tax_bps)
);
create table hotel_private.room_setup_log(
 id bigint generated always as identity primary key,company_id uuid not null,property_id uuid not null,
 actor uuid not null,operation text not null,object_id uuid not null,logged_at timestamptz default now()
);
alter table hotel_private.property_buildings enable row level security;
alter table hotel_private.unit_locations enable row level security;
alter table hotel_private.rate_submissions enable row level security;
alter table hotel_private.room_setup_log enable row level security;
revoke all on hotel_private.property_buildings,hotel_private.unit_locations,hotel_private.rate_submissions,hotel_private.room_setup_log from public,anon,authenticated;

create function hotel_private.room_desk(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); op text:=d->>'op'; ref uuid; mgr boolean; pricing boolean;
 cur text; today date; label text:=btrim(d->>'name'); code_in text:=upper(btrim(d->>'code'));
 typ uuid:=(d->>'typeId')::uuid; a date:=(d->>'arrival')::date; b date:=(d->>'departure')::date;
 ad int:=(d->>'adults')::int; ch int:=(d->>'children')::int;
 draft hotel_private.rate_submissions; result jsonb; action_status text;
begin
 if not hotel_private.branch_session(c,p,null) or not hotel_private.can_allocate_room(u,c,p) then raise insufficient_privilege; end if;
 select currency,(now() at time zone time_zone)::date into strict cur,today from public.hotel_properties where id=p and company_id=c and active;
 mgr:=exists(select from public.hotel_property_grants g where g.user_id=u and g.company_id=c and g.property_id=p and g.role='propertyManager'
 and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) and g.revoked_at is null);
 pricing:=hotel_private.can_publish_offer(c,p);
 if op='catalog' then
  return jsonb_build_object('currency',cur,'today',today,'manage',mgr,'pricing',pricing,
   'buildings',coalesce((select jsonb_agg(jsonb_build_object('id',x.id,'name',x.name,'floors',x.floors) order by x.name)
    from hotel_private.property_buildings x where x.company_id=c and x.property_id=p),'[]'::jsonb),
   'types',coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'name',t.name,'capacity',t.max_occupancy,'code',t.code) order by t.code)
    from hotel_private.room_types t where t.company_id=c and t.property_id=p and t.active),'[]'::jsonb),
   'rooms',coalesce((select jsonb_agg(jsonb_build_object('code',r.code,'type',t.name,'building',h.name,'floor',l.floor_label,'capacity',r.capacity,
    'state',case when r.inventory_status<>'active' then r.inventory_status when exists(select from hotel_private.reservation_stays s where s.room_id=r.id and s.checked_out_at is null) then 'occupied' else coalesce(rr.state,'unknown') end) order by r.code)
    from hotel_private.rooms r join hotel_private.room_types t on t.id=r.room_type_id left join hotel_private.unit_locations l on l.room_id=r.id
    left join hotel_private.property_buildings h on h.id=l.building_id left join hotel_private.room_readiness rr on rr.room_id=r.id
    where r.company_id=c and r.property_id=p),'[]'::jsonb),
   'rates',coalesce((select jsonb_agg(jsonb_build_object('id',v.id,'name',v.name,'typeId',v.room_type_id,'amount',v.nightly_minor,'tax',v.tax_bps,
    'start',v.starts,'end',v.ends,'approved',v.plan_id is not null,'canApprove',v.author<>u and v.plan_id is null) order by v.starts desc)
    from hotel_private.rate_submissions v where pricing and v.company_id=c and v.property_id=p),'[]'::jsonb),
   'reservations',coalesce((select jsonb_agg(to_jsonb(x) order by x.arrival) from (
    select v.id,v.guest_name as guest,v.status,r.code,n.arrival,n.departure,v.allocation_id as allocation
    from hotel_private.reservations v join hotel_private.room_allocations n on n.id=v.allocation_id join hotel_private.rooms r on r.id=v.room_id
    where v.company_id=c and v.property_id=p and v.status in ('hold','confirmed') and n.departure>today
    and not exists(select from hotel_private.reservation_stays s where s.reservation_id=v.id)
    and not exists(select from hotel_private.reservation_group_members g where g.reservation_id=v.id)
    order by n.arrival,v.id limit 100) x),'[]'::jsonb));
 elsif op='search' then
  perform hotel_private.expire_reservation_holds(c,p);
  if not coalesce(hotel_private.valid_stay(c,p,a,b,ad,ch),false) then raise invalid_parameter_value; end if;
  select coalesce(jsonb_agg(jsonb_build_object('roomId',x.room_id,'code',x.room_code,'planId',rp.id,'plan',rp.name,
   'quote',hotel_private.calculate_price(c,p,x.room_id,a,b,ad,ch,rp.id,null)) order by x.room_code,rp.name),'[]'::jsonb)
  into result from hotel_private.available_rooms(c,p,typ,a,b,ad,ch) x
  join hotel_private.rate_plans rp on rp.company_id=c and rp.property_id=p and rp.room_type_id=typ
  where rp.currency=cur and rp.active and rp.valid_from<=a and rp.valid_to>=b-1 and b-a between rp.min_nights and rp.max_nights;
  return jsonb_build_object('offers',result);
 elsif op='book' then
  if d->>'source' not in ('walkIn','direct','phone') or (d->>'source'='walkIn' and a<>today) then raise invalid_parameter_value;end if;
  ref:=hotel_private.create_priced_reservation(c,p,(d->>'roomId')::uuid,a,b,ad,ch,(d->>'requestId')::uuid,
   d->>'guest',null,d->>'phone',d->>'source',d->>'initial',(d->>'planId')::uuid,null,(d->>'total')::bigint);
  return jsonb_build_object('id',ref);
 elsif op in ('confirm','cancel') then
  select v.id into strict ref from hotel_private.reservations v where v.company_id=c and v.property_id=p and v.id=(d->>'id')::uuid
   and v.allocation_id=(d->>'allocation')::uuid for update;
  if exists(select from hotel_private.reservation_stays where reservation_id=ref)
    or exists(select from hotel_private.reservation_group_members where reservation_id=ref)
    or (op='cancel' and exists(select from hotel_private.reservation_settlement_entries where reservation_id=ref)) then raise invalid_parameter_value; end if;
  action_status:=hotel_private.transition_reservation(c,p,ref,op,d->>'reason');
  return jsonb_build_object('id',ref,'status',action_status);
 end if;
 if op in ('building','type','room') and mgr then
  if op='building' then
   insert into hotel_private.property_buildings(company_id,property_id,name,floors)
    values(c,p,label,array(select distinct btrim(f) from jsonb_array_elements_text(d->'floors') f where length(btrim(f)) between 1 and 32)) returning id into ref;
  elsif op='type' then
   insert into hotel_private.room_types(company_id,property_id,code,name,max_occupancy) values(c,p,code_in,label,(d->>'capacity')::int) returning id into ref;
  else
   if not exists(select from hotel_private.property_buildings x where x.company_id=c and x.property_id=p and x.id=(d->>'buildingId')::uuid and d->>'floor'=any(x.floors)) then raise invalid_parameter_value;end if;
   insert into hotel_private.rooms(company_id,property_id,code,room_type_id,capacity)
    select c,p,code_in,t.id,(d->>'capacity')::int from hotel_private.room_types t where t.id=typ and t.active and t.property_id=p and t.company_id=c and t.max_occupancy>=(d->>'capacity')::int returning id into strict ref;
   insert into hotel_private.unit_locations values(c,p,ref,(d->>'buildingId')::uuid,d->>'floor');
  end if;
 elsif op='rate' and pricing then
  insert into hotel_private.rate_submissions(company_id,property_id,room_type_id,name,nightly_minor,currency,tax_bps,starts,ends,author)
   values(c,p,typ,label,(d->>'amount')::bigint,cur,(d->>'tax')::int,(d->>'start')::date,(d->>'end')::date,u) returning id into ref;
 elsif op='approve' and pricing then
  select * into strict draft from hotel_private.rate_submissions v where v.id=(d->>'id')::uuid and v.company_id=c and v.property_id=p
   and v.author<>u and v.plan_id is null and v.currency=cur for update;
  insert into hotel_private.rate_plans(company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by)
   values(c,p,draft.room_type_id,draft.name,cur,draft.nightly_minor,draft.tax_bps,draft.starts,draft.ends,1,14,draft.author,u) returning id into ref;
  update hotel_private.rate_submissions set plan_id=ref where id=draft.id;
 else raise insufficient_privilege;end if;
 insert into hotel_private.room_setup_log(company_id,property_id,actor,operation,object_id) values(c,p,u,op,ref);
 return jsonb_build_object('id',ref);
end $$;
create function public.hotel_room_desk(c uuid,p uuid,d jsonb) returns jsonb language sql security invoker set search_path='' as $$select hotel_private.room_desk(c,p,d)$$;
revoke all on function hotel_private.room_desk(uuid,uuid,jsonb),public.hotel_room_desk(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function hotel_private.room_desk(uuid,uuid,jsonb),public.hotel_room_desk(uuid,uuid,jsonb) to authenticated;
commit;

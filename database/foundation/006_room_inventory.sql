-- B1.3a: physical room allocation foundation, not a commercial booking confirmation.
begin;
create table hotel_private.room_types (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null,
 property_id uuid not null,
 code text not null check(length(btrim(code)) between 1 and 32),
 name text not null check(length(btrim(name)) between 1 and 200),
 max_occupancy integer not null check(max_occupancy between 1 and 30),
 active boolean not null default true,
 unique(company_id,property_id,id),
 unique(company_id,property_id,code),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
create table hotel_private.rooms (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null,
 property_id uuid not null,
 room_type_id uuid not null,
 code text not null check(length(btrim(code)) between 1 and 32),
 capacity integer not null check(capacity between 1 and 30),
 inventory_status text not null default 'active' check(inventory_status in ('active','outOfService','outOfOrder')),
 unique(company_id,property_id,id),
 unique(company_id,property_id,code),
 foreign key(company_id,property_id,room_type_id) references hotel_private.room_types(company_id,property_id,id)
);
create table hotel_private.room_allocations (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null,
 property_id uuid not null,
 room_id uuid not null,
 arrival date not null,
 departure date not null,
 adults integer not null check(adults between 1 and 30),
 children integer not null check(children between 0 and 30),
 request_id uuid not null,
 created_by uuid not null,
 created_at timestamptz not null default now(),
 unique(company_id,property_id,id,room_id),
 unique(company_id,property_id,created_by,request_id),
 foreign key(company_id,property_id,room_id) references hotel_private.rooms(company_id,property_id,id),
 check(isfinite(arrival) and isfinite(departure) and departure-arrival between 1 and 14)
);
create table hotel_private.room_nights (
 company_id uuid not null,
 property_id uuid not null,
 room_id uuid not null,
 night date not null check(isfinite(night)),
 allocation_id uuid not null,
 -- Physical capacity invariant: at most one allocation per room per night, including concurrent transactions.
 primary key(company_id,property_id,room_id,night),
 foreign key(company_id,property_id,allocation_id,room_id) references hotel_private.room_allocations(company_id,property_id,id,room_id)
);
create index hotel_rooms_type_idx on hotel_private.rooms(company_id,property_id,room_type_id);
create index hotel_room_nights_allocation_idx on hotel_private.room_nights(company_id,property_id,allocation_id,room_id);
alter table hotel_private.room_types enable row level security;
alter table hotel_private.rooms enable row level security;
alter table hotel_private.room_allocations enable row level security;
alter table hotel_private.room_nights enable row level security;
revoke all on hotel_private.room_types,hotel_private.rooms,hotel_private.room_allocations,hotel_private.room_nights from public,anon,authenticated;

-- Deliberate initial delegation: property manager, revenue manager, or active front-office staff.
-- Called only inside narrowly scoped private definer RPCs; not exposed to clients.
create function hotel_private.can_allocate_room(actor uuid,c uuid,p uuid)
returns boolean language sql stable security invoker set search_path='' as $$
 select actor is not null
 and exists(select 1 from public.hotel_companies co join public.hotel_properties pr on pr.company_id=co.id where co.id=c and pr.id=p and co.active and pr.active)
 and exists(select 1 from public.hotel_memberships m where m.company_id=c and m.user_id=actor and m.active)
 and (
 exists(select 1 from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=actor and g.role in ('propertyManager','revenueManager') and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) and g.revoked_at is null)
 or exists(select 1 from public.hotel_department_grants g join public.hotel_departments d on d.company_id=g.company_id and d.property_id=g.property_id and d.id=g.department_id where g.company_id=c and g.property_id=p and g.user_id=actor and g.role in ('frontDeskManager','frontDesk') and d.code='frontOffice' and d.active and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) and g.revoked_at is null)
 )
$$;
revoke all on function hotel_private.can_allocate_room(uuid,uuid,uuid) from public,anon,authenticated;

create function hotel_private.valid_stay(c uuid,p uuid,a date,b date,ad integer,ch integer)
returns boolean language sql stable security invoker set search_path='' as $$
 select coalesce(isfinite(a) and isfinite(b) and b-a between 1 and 14 and ad between 1 and 30 and ch between 0 and 29 and ad::bigint+ch::bigint<=30 and a >= (now() at time zone pr.time_zone)::date,false)
 from public.hotel_properties pr where pr.company_id=c and pr.id=p and pr.active
$$;
revoke all on function hotel_private.valid_stay(uuid,uuid,date,date,integer,integer) from public,anon,authenticated;

create function hotel_private.available_rooms(c uuid,p uuid,t uuid,a date,b date,ad integer,ch integer)
returns table(room_id uuid,room_code text,capacity integer)
language plpgsql stable security definer set search_path='' as $$
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(auth.uid(),c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if not coalesce(hotel_private.valid_stay(c,p,a,b,ad,ch),false) then raise exception 'invalid_stay' using errcode='22023'; end if;
 return query select r.id,r.code,least(r.capacity,rt.max_occupancy)
 from hotel_private.rooms r join hotel_private.room_types rt on rt.company_id=r.company_id and rt.property_id=r.property_id and rt.id=r.room_type_id
 where r.company_id=c and r.property_id=p and r.room_type_id=t and r.inventory_status='active' and rt.active
 and ad+ch<=least(r.capacity,rt.max_occupancy)
 and not exists(select 1 from hotel_private.room_nights n where n.company_id=c and n.property_id=p and n.room_id=r.id and n.night>=a and n.night<b)
 order by r.code,r.id;
end $$;

create function hotel_private.allocate_room(c uuid,p uuid,r uuid,a date,b date,ad integer,ch integer,req uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); existing hotel_private.room_allocations%rowtype; room_row hotel_private.rooms%rowtype; room_type hotel_private.room_types%rowtype; allocation uuid;
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(actor,c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if req is null then raise exception 'request_id_required' using errcode='22023'; end if;
 -- Serialize the same request key across all rooms, including simultaneous retries.
 perform pg_advisory_xact_lock(hashtextextended(c::text||':'||p::text||':'||actor::text||':'||req::text,0));
 select * into existing from hotel_private.room_allocations x where x.company_id=c and x.property_id=p and x.created_by=actor and x.request_id=req;
 if found then
  if existing.room_id is distinct from r or existing.arrival is distinct from a or existing.departure is distinct from b or existing.adults is distinct from ad or existing.children is distinct from ch then raise exception 'idempotency_conflict' using errcode='22023'; end if;
  return existing.id;
 end if;
 if not coalesce(hotel_private.valid_stay(c,p,a,b,ad,ch),false) then raise exception 'invalid_stay' using errcode='22023'; end if;
 select * into room_row from hotel_private.rooms x where x.company_id=c and x.property_id=p and x.id=r for update;
 if not found or room_row.inventory_status<>'active' then raise exception 'room_unavailable' using errcode='22023'; end if;
 select * into room_type from hotel_private.room_types x where x.company_id=c and x.property_id=p and x.id=room_row.room_type_id for share;
 if not found or not room_type.active or ad+ch>least(room_row.capacity,room_type.max_occupancy) then raise exception 'room_unavailable' using errcode='22023'; end if;
 if exists(select 1 from hotel_private.room_nights n where n.company_id=c and n.property_id=p and n.room_id=r and n.night>=a and n.night<b) then raise exception 'room_already_allocated' using errcode='23505'; end if;
 insert into hotel_private.room_allocations(company_id,property_id,room_id,arrival,departure,adults,children,request_id,created_by)
 values(c,p,r,a,b,ad,ch,req,actor) returning id into allocation;
 insert into hotel_private.room_nights(company_id,property_id,room_id,night,allocation_id)
 select c,p,r,a+offset_day,allocation from generate_series(0,b-a-1) as days(offset_day);
 return allocation;
end $$;
revoke all on function hotel_private.available_rooms(uuid,uuid,uuid,date,date,integer,integer),hotel_private.allocate_room(uuid,uuid,uuid,date,date,integer,integer,uuid) from public,anon,authenticated;
grant execute on function hotel_private.available_rooms(uuid,uuid,uuid,date,date,integer,integer),hotel_private.allocate_room(uuid,uuid,uuid,date,date,integer,integer,uuid) to authenticated;
create function public.hotel_available_rooms(company_id uuid,property_id uuid,room_type_id uuid,arrival date,departure date,adults integer,children integer)
returns table(room_id uuid,room_code text,capacity integer)
language sql stable security invoker set search_path='' as $$ select * from hotel_private.available_rooms(company_id,property_id,room_type_id,arrival,departure,adults,children) $$;
create function public.hotel_allocate_room(company_id uuid,property_id uuid,room_id uuid,arrival date,departure date,adults integer,children integer,request_id uuid)
returns uuid language sql security invoker set search_path='' as $$ select hotel_private.allocate_room(company_id,property_id,room_id,arrival,departure,adults,children,request_id) $$;
revoke all on function public.hotel_available_rooms(uuid,uuid,uuid,date,date,integer,integer),public.hotel_allocate_room(uuid,uuid,uuid,date,date,integer,integer,uuid) from public,anon,authenticated;
grant execute on function public.hotel_available_rooms(uuid,uuid,uuid,date,date,integer,integer),public.hotel_allocate_room(uuid,uuid,uuid,date,date,integer,integer,uuid) to authenticated;
commit;

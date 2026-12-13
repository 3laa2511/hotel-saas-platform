-- B1.3b: single-room operational reservations. No quote, payment or check-in yet.
begin;
create table hotel_private.reservations (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null,
 property_id uuid not null,
 allocation_id uuid not null unique,
 room_id uuid not null,
 guest_name text not null check(length(btrim(guest_name)) between 1 and 160),
 guest_email text check(length(guest_email)<=254),
 guest_phone text check(length(guest_phone)<=64),
 source text not null check(source in ('website','direct','phone','walkIn','corporate','travelAgent')),
 initial_status text not null check(initial_status in ('hold','confirmed')),
 status text not null check(status in ('hold','confirmed','cancelled','expired')),
 hold_expires_at timestamptz,
 cancellation_reason text,
 created_by uuid not null,
 created_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,id),
 foreign key(company_id,property_id,allocation_id,room_id) references hotel_private.room_allocations(company_id,property_id,id,room_id),
 check((initial_status='hold')=(hold_expires_at is not null)),
 check(status<>'hold' or initial_status='hold'),
 check(status<>'expired' or initial_status='hold'),
 check((status='cancelled')=(cancellation_reason is not null)),
 check(cancellation_reason is null or length(btrim(cancellation_reason)) between 1 and 500),
 check(guest_email is not null or guest_phone is not null)
);
create table hotel_private.reservation_events (
 id bigint generated always as identity primary key,
 company_id uuid not null,
 property_id uuid not null,
 reservation_id uuid not null,
 actor_id uuid not null,
 event_type text not null check(event_type in ('created','confirmed','cancelled','expired')),
 occurred_at timestamptz not null default clock_timestamp(),
 foreign key(company_id,property_id,reservation_id) references hotel_private.reservations(company_id,property_id,id),
 unique(reservation_id,event_type)
);
create index hotel_reservation_holds_idx on hotel_private.reservations(company_id,property_id,hold_expires_at) where status='hold';
alter table hotel_private.reservations enable row level security;
alter table hotel_private.reservation_events enable row level security;
revoke all on hotel_private.reservations,hotel_private.reservation_events from public,anon,authenticated;
-- Prevent bypassing the lifecycle with a raw allocation. Existing foundation tests run before 007.
revoke execute on function public.hotel_allocate_room(uuid,uuid,uuid,date,date,integer,integer,uuid),hotel_private.allocate_room(uuid,uuid,uuid,date,date,integer,integer,uuid) from public,anon,authenticated;

create function hotel_private.create_reservation(c uuid,p uuid,r uuid,a date,b date,ad integer,ch integer,req uuid,guest text,email text,phone text,channel text,initial text)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); guest_clean text:=btrim(guest); email_clean text:=nullif(lower(btrim(email)),''); phone_clean text:=nullif(btrim(phone),''); existing hotel_private.reservations%rowtype; alloc uuid; result_id uuid; prior_alloc uuid;
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(actor,c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if req is null or guest_clean is null or length(guest_clean) not between 1 and 160 or (email_clean is null and phone_clean is null)
 or (email_clean is not null and (length(email_clean)>254 or email_clean !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'))
 or (phone_clean is not null and length(phone_clean)>64)
 or channel is null or channel not in ('website','direct','phone','walkIn','corporate','travelAgent')
 or initial is null or initial not in ('hold','confirmed') then raise exception 'invalid_reservation' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended(c::text||':'||p::text||':'||actor::text||':'||req::text,0));
 select x.id into prior_alloc from hotel_private.room_allocations x where x.company_id=c and x.property_id=p and x.created_by=actor and x.request_id=req;
 if found then
  select * into existing from hotel_private.reservations x where x.company_id=c and x.property_id=p and x.allocation_id=prior_alloc;
  if not found then raise exception 'legacy_allocation_requires_review' using errcode='22023'; end if;
  if existing.guest_name is distinct from guest_clean or existing.guest_email is distinct from email_clean or existing.guest_phone is distinct from phone_clean or existing.source is distinct from channel or existing.initial_status is distinct from initial then raise exception 'idempotency_conflict' using errcode='22023'; end if;
  -- The allocation helper validates all original room/date/occupancy inputs on retries.
  perform hotel_private.allocate_room(c,p,r,a,b,ad,ch,req);
  return existing.id;
 end if;
 alloc:=hotel_private.allocate_room(c,p,r,a,b,ad,ch,req);
 insert into hotel_private.reservations(company_id,property_id,allocation_id,room_id,guest_name,guest_email,guest_phone,source,initial_status,status,hold_expires_at,created_by)
 values(c,p,alloc,r,guest_clean,email_clean,phone_clean,channel,initial,initial,case when initial='hold' then clock_timestamp()+interval '30 minutes' end,actor) returning id into result_id;
 insert into hotel_private.reservation_events(company_id,property_id,reservation_id,actor_id,event_type) values(c,p,result_id,actor,'created');
 return result_id;
end $$;

create function hotel_private.read_reservation(c uuid,p uuid,res uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(auth.uid(),c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 select jsonb_build_object('id',x.id,'status',x.status,'roomId',x.room_id,'guestName',x.guest_name,'guestEmail',x.guest_email,'guestPhone',x.guest_phone,'source',x.source,'arrival',a.arrival,'departure',a.departure,'adults',a.adults,'children',a.children,'holdExpiresAt',x.hold_expires_at,'cancellationReason',x.cancellation_reason)
 into result from hotel_private.reservations x join hotel_private.room_allocations a on a.id=x.allocation_id and a.company_id=x.company_id and a.property_id=x.property_id and a.room_id=x.room_id
 where x.company_id=c and x.property_id=p and x.id=res;
 return result;
end $$;

-- Internal helper: release all nights or roll back on corrupted allocation data.
create function hotel_private.release_reservation_nights(c uuid,p uuid,alloc uuid)
returns void language plpgsql security invoker set search_path='' as $$
declare expected integer; removed integer;
begin
 select departure-arrival into expected from hotel_private.room_allocations a where a.company_id=c and a.property_id=p and a.id=alloc;
 if not found then raise exception 'allocation_missing'; end if;
 delete from hotel_private.room_nights n where n.company_id=c and n.property_id=p and n.allocation_id=alloc;
 get diagnostics removed=row_count;
 if removed<>expected then raise exception 'allocation_nights_inconsistent'; end if;
end $$;
revoke all on function hotel_private.release_reservation_nights(uuid,uuid,uuid) from public,anon,authenticated;

create function hotel_private.transition_reservation(c uuid,p uuid,res uuid,action text,reason text)
returns text language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); x hotel_private.reservations%rowtype; a hotel_private.room_allocations%rowtype; cleaned text:=nullif(btrim(reason),''); next_status text;
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(actor,c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if action is null or action not in ('confirm','cancel') or (action='cancel' and (cleaned is null or length(cleaned)>500)) or (action='confirm' and cleaned is not null) then raise exception 'invalid_transition' using errcode='22023'; end if;
 select * into x from hotel_private.reservations v where v.company_id=c and v.property_id=p and v.id=res for update;
 if not found then raise exception 'reservation_not_found' using errcode='22023'; end if;
 if action='confirm' and x.status='confirmed' then return x.status; end if;
 if action='cancel' and x.status='cancelled' and x.cancellation_reason=cleaned then return x.status; end if;
 if x.status not in ('hold','confirmed') then raise exception 'invalid_transition' using errcode='22023'; end if;
 select * into a from hotel_private.room_allocations v where v.company_id=c and v.property_id=p and v.id=x.allocation_id;
 if not found or not coalesce(hotel_private.valid_stay(c,p,a.arrival,a.departure,a.adults,a.children),false) then raise exception 'invalid_stay' using errcode='22023'; end if;
 if x.status='hold' and x.hold_expires_at<=clock_timestamp() then raise exception 'hold_expired' using errcode='22023'; end if;
 if action='confirm' then
  -- Recheck current inventory; a hold does not authorize confirming a blocked room.
  perform 1 from hotel_private.rooms r join hotel_private.room_types t on t.company_id=r.company_id and t.property_id=r.property_id and t.id=r.room_type_id
  where r.company_id=c and r.property_id=p and r.id=x.room_id and r.inventory_status='active' and t.active and a.adults+a.children<=least(r.capacity,t.max_occupancy) for share of r,t;
  if not found or (select count(*) from hotel_private.room_nights n where n.company_id=c and n.property_id=p and n.allocation_id=x.allocation_id and n.night>=a.arrival and n.night<a.departure)<>a.departure-a.arrival then raise exception 'room_unavailable' using errcode='22023'; end if;
  next_status:='confirmed';
 else
  perform hotel_private.release_reservation_nights(c,p,x.allocation_id);
  next_status:='cancelled';
 end if;
 update hotel_private.reservations v set status=next_status,cancellation_reason=case when action='cancel' then cleaned end where v.id=x.id;
 insert into hotel_private.reservation_events(company_id,property_id,reservation_id,actor_id,event_type) values(c,p,x.id,actor,next_status);
 return next_status;
end $$;

-- Explicit bounded expiry sweep. Scheduler wiring is a separate deployment gate.
create function hotel_private.expire_reservation_holds(c uuid,p uuid)
returns integer language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); x hotel_private.reservations%rowtype; total integer:=0;
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(actor,c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 for x in select * from hotel_private.reservations v where v.company_id=c and v.property_id=p and v.status='hold' and v.hold_expires_at<=clock_timestamp() order by v.hold_expires_at,v.id limit 100 for update skip locked loop
  perform hotel_private.release_reservation_nights(c,p,x.allocation_id);
  update hotel_private.reservations v set status='expired' where v.id=x.id;
  insert into hotel_private.reservation_events(company_id,property_id,reservation_id,actor_id,event_type) values(c,p,x.id,actor,'expired');
  total:=total+1;
 end loop;
 return total;
end $$;

revoke all on function hotel_private.create_reservation(uuid,uuid,uuid,date,date,integer,integer,uuid,text,text,text,text,text),hotel_private.read_reservation(uuid,uuid,uuid),hotel_private.transition_reservation(uuid,uuid,uuid,text,text),hotel_private.expire_reservation_holds(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.create_reservation(uuid,uuid,uuid,date,date,integer,integer,uuid,text,text,text,text,text),hotel_private.read_reservation(uuid,uuid,uuid),hotel_private.transition_reservation(uuid,uuid,uuid,text,text),hotel_private.expire_reservation_holds(uuid,uuid) to authenticated;
create function public.hotel_create_reservation(company_id uuid,property_id uuid,room_id uuid,arrival date,departure date,adults integer,children integer,request_id uuid,guest_name text,guest_email text,guest_phone text,source text,initial_status text)
returns uuid language sql security invoker set search_path='' as $$ select hotel_private.create_reservation(company_id,property_id,room_id,arrival,departure,adults,children,request_id,guest_name,guest_email,guest_phone,source,initial_status) $$;
create function public.hotel_read_reservation(company_id uuid,property_id uuid,reservation_id uuid)
returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.read_reservation(company_id,property_id,reservation_id) $$;
create function public.hotel_transition_reservation(company_id uuid,property_id uuid,reservation_id uuid,action text,reason text)
returns text language sql security invoker set search_path='' as $$ select hotel_private.transition_reservation(company_id,property_id,reservation_id,action,reason) $$;
create function public.hotel_expire_reservation_holds(company_id uuid,property_id uuid)
returns integer language sql security invoker set search_path='' as $$ select hotel_private.expire_reservation_holds(company_id,property_id) $$;
revoke all on function public.hotel_create_reservation(uuid,uuid,uuid,date,date,integer,integer,uuid,text,text,text,text,text),public.hotel_read_reservation(uuid,uuid,uuid),public.hotel_transition_reservation(uuid,uuid,uuid,text,text),public.hotel_expire_reservation_holds(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_create_reservation(uuid,uuid,uuid,date,date,integer,integer,uuid,text,text,text,text,text),public.hotel_read_reservation(uuid,uuid,uuid),public.hotel_transition_reservation(uuid,uuid,uuid,text,text),public.hotel_expire_reservation_holds(uuid,uuid) to authenticated;
commit;

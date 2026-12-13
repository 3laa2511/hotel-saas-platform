-- B1.3d: pre-arrival same-category room changes, keeping the agreed price and original request intact.
begin;
alter table hotel_private.room_allocations add constraint room_allocations_scope_id_unique unique(company_id,property_id,id);
alter table hotel_private.reservations add column original_allocation_id uuid;
update hotel_private.reservations set original_allocation_id=allocation_id;
alter table hotel_private.reservations alter column original_allocation_id set not null;
alter table hotel_private.reservations add constraint reservations_original_allocation_unique unique(original_allocation_id);
alter table hotel_private.reservations add constraint reservations_original_allocation_fk foreign key(company_id,property_id,original_allocation_id) references hotel_private.room_allocations(company_id,property_id,id);
create table hotel_private.reservation_room_changes (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null, property_id uuid not null, reservation_id uuid not null,
 previous_allocation_id uuid not null, next_allocation_id uuid not null,
 previous_room_id uuid not null, next_room_id uuid not null,
 request_id uuid not null, actor_id uuid not null,
 reason text not null check(length(btrim(reason)) between 1 and 500),
 changed_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,actor_id,request_id),
 foreign key(company_id,property_id,reservation_id) references hotel_private.reservations(company_id,property_id,id),
 foreign key(company_id,property_id,previous_allocation_id,previous_room_id) references hotel_private.room_allocations(company_id,property_id,id,room_id),
 foreign key(company_id,property_id,next_allocation_id,next_room_id) references hotel_private.room_allocations(company_id,property_id,id,room_id),
 check(previous_room_id<>next_room_id and previous_allocation_id<>next_allocation_id)
);
alter table hotel_private.reservation_room_changes enable row level security;
revoke all on hotel_private.reservation_room_changes from public,anon,authenticated;
create or replace function hotel_private.create_reservation(c uuid,p uuid,r uuid,a date,b date,ad integer,ch integer,req uuid,guest text,email text,phone text,channel text,initial text)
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
  select * into existing from hotel_private.reservations x where x.company_id=c and x.property_id=p and x.original_allocation_id=prior_alloc;
  if not found then raise exception 'legacy_allocation_requires_review' using errcode='22023'; end if;
  if existing.guest_name is distinct from guest_clean or existing.guest_email is distinct from email_clean or existing.guest_phone is distinct from phone_clean or existing.source is distinct from channel or existing.initial_status is distinct from initial then raise exception 'idempotency_conflict' using errcode='22023'; end if;
  -- The allocation helper validates all original room/date/occupancy inputs on retries.
  perform hotel_private.allocate_room(c,p,r,a,b,ad,ch,req);
  return existing.id;
 end if;
 alloc:=hotel_private.allocate_room(c,p,r,a,b,ad,ch,req);
 insert into hotel_private.reservations(company_id,property_id,allocation_id,original_allocation_id,room_id,guest_name,guest_email,guest_phone,source,initial_status,status,hold_expires_at,created_by)
 values(c,p,alloc,alloc,r,guest_clean,email_clean,phone_clean,channel,initial,initial,case when initial='hold' then clock_timestamp()+interval '30 minutes' end,actor) returning id into result_id;
 insert into hotel_private.reservation_events(company_id,property_id,reservation_id,actor_id,event_type) values(c,p,result_id,actor,'created');
 return result_id;
end $$;


create function hotel_private.change_reservation_room(c uuid,p uuid,res uuid,expected_room uuid,target_room uuid,req uuid,why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); booking hotel_private.reservations%rowtype; alloc hotel_private.room_allocations%rowtype; previous_type uuid; target_type uuid; change_row hotel_private.reservation_room_changes%rowtype; next_alloc uuid; changed uuid; cleaned text:=nullif(btrim(why),'');
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(actor,c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if req is null or expected_room is null or target_room is null or expected_room=target_room or cleaned is null or length(cleaned)>500 then raise exception 'invalid_room_change' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('room-change:'||c::text||':'||p::text||':'||actor::text||':'||req::text,0));
 select * into change_row from hotel_private.reservation_room_changes x where x.company_id=c and x.property_id=p and x.actor_id=actor and x.request_id=req;
 if found then
  if change_row.reservation_id is distinct from res or change_row.previous_room_id<>expected_room or change_row.next_room_id<>target_room or change_row.reason<>cleaned then raise exception 'idempotency_conflict' using errcode='22023'; end if;
  return change_row.id;
 end if;
 select * into booking from hotel_private.reservations x where x.company_id=c and x.property_id=p and x.id=res for update;
 if not found or booking.room_id<>expected_room or booking.status not in ('hold','confirmed') or (booking.status='hold' and booking.hold_expires_at<=clock_timestamp()) then raise exception 'invalid_room_change' using errcode='22023'; end if;
 if not exists(select 1 from hotel_private.reservation_prices x where x.company_id=c and x.property_id=p and x.reservation_id=res) then raise exception 'unpriced_reservation_requires_review' using errcode='22023'; end if;
 select * into alloc from hotel_private.room_allocations x where x.company_id=c and x.property_id=p and x.id=booking.allocation_id;
 if not found or not coalesce(hotel_private.valid_stay(c,p,alloc.arrival,alloc.departure,alloc.adults,alloc.children),false) then raise exception 'invalid_stay' using errcode='22023'; end if;
 -- Lock both rooms in canonical order, avoiding opposing room-change lock order.
 perform 1 from hotel_private.rooms x where x.company_id=c and x.property_id=p and x.id in (expected_room,target_room) order by x.id for update;
 select room_type_id into previous_type from hotel_private.rooms x where x.company_id=c and x.property_id=p and x.id=expected_room;
 select room_type_id into target_type from hotel_private.rooms x where x.company_id=c and x.property_id=p and x.id=target_room;
 if previous_type is null or target_type is distinct from previous_type then raise exception 'room_category_change_requires_requote' using errcode='22023'; end if;
 -- Acquire the new capacity before releasing the old capacity. All steps are one transaction.
 next_alloc:=hotel_private.allocate_room(c,p,target_room,alloc.arrival,alloc.departure,alloc.adults,alloc.children,gen_random_uuid());
 perform hotel_private.release_reservation_nights(c,p,booking.allocation_id);
 update hotel_private.reservations x set allocation_id=next_alloc,room_id=target_room where x.id=res;
 insert into hotel_private.reservation_room_changes(company_id,property_id,reservation_id,previous_allocation_id,next_allocation_id,previous_room_id,next_room_id,request_id,actor_id,reason)
 values(c,p,res,booking.allocation_id,next_alloc,expected_room,target_room,req,actor,cleaned) returning id into changed;
 return changed;
end $$;
revoke all on function hotel_private.change_reservation_room(uuid,uuid,uuid,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function hotel_private.change_reservation_room(uuid,uuid,uuid,uuid,uuid,uuid,text) to authenticated;
create function public.hotel_change_reservation_room(c uuid,p uuid,res uuid,expected_room uuid,target_room uuid,req uuid,why text)
returns uuid language sql security invoker set search_path='' as $$ select hotel_private.change_reservation_room(c,p,res,expected_room,target_room,req,why) $$;
revoke all on function public.hotel_change_reservation_room(uuid,uuid,uuid,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.hotel_change_reservation_room(uuid,uuid,uuid,uuid,uuid,uuid,text) to authenticated;
commit;

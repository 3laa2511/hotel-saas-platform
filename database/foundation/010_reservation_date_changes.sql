-- B1.3e: pre-arrival date changes, explicit requote, immutable original request.
begin;
alter table hotel_private.reservation_prices add column initial_rate_plan_id uuid, add column initial_offer_id uuid, add column initial_total_minor bigint;
update hotel_private.reservation_prices set initial_rate_plan_id=rate_plan_id,initial_offer_id=offer_id,initial_total_minor=total_minor;
alter table hotel_private.reservation_prices alter column initial_rate_plan_id set not null,alter column initial_total_minor set not null;
alter table hotel_private.reservation_prices add constraint initial_total_nonnegative check(initial_total_minor>=0),
 add foreign key(company_id,property_id,initial_rate_plan_id) references hotel_private.rate_plans(company_id,property_id,id),
 add foreign key(company_id,property_id,initial_offer_id) references hotel_private.special_offers(company_id,property_id,id);
create table hotel_private.reservation_date_changes (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null, property_id uuid not null, reservation_id uuid not null,
 previous_allocation_id uuid not null, next_allocation_id uuid not null,
 request_id uuid not null, actor_id uuid not null, reason text not null check(length(btrim(reason)) between 1 and 500),
 previous_price jsonb not null, next_price jsonb not null,
 changed_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,actor_id,request_id),
 foreign key(company_id,property_id,reservation_id) references hotel_private.reservations(company_id,property_id,id),
 foreign key(company_id,property_id,previous_allocation_id) references hotel_private.room_allocations(company_id,property_id,id),
 foreign key(company_id,property_id,next_allocation_id) references hotel_private.room_allocations(company_id,property_id,id),
 check(previous_allocation_id<>next_allocation_id)
);
alter table hotel_private.reservation_date_changes enable row level security;
revoke all on hotel_private.reservation_date_changes from public,anon,authenticated;
create or replace function hotel_private.create_priced_reservation(c uuid,p uuid,r uuid,a date,b date,ad integer,ch integer,req uuid,guest text,email text,phone text,channel text,initial text,plan uuid,offer uuid,expected_total bigint)
returns uuid language plpgsql security definer set search_path='' as $$
declare res uuid; existing hotel_private.reservation_prices%rowtype; q jsonb; prior boolean;
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(auth.uid(),c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if req is null or plan is null or expected_total is null or expected_total<0 then raise exception 'invalid_quote' using errcode='22023'; end if;
 -- Preserve original price for an idempotent retry even after an offer ends.
 perform pg_advisory_xact_lock(hashtextextended(c::text||':'||p::text||':'||auth.uid()::text||':'||req::text,0));
 select exists(select 1 from hotel_private.room_allocations x where x.company_id=c and x.property_id=p and x.created_by=auth.uid() and x.request_id=req) into prior;
 res:=hotel_private.create_reservation(c,p,r,a,b,ad,ch,req,guest,email,phone,channel,initial);
 select * into existing from hotel_private.reservation_prices x where x.reservation_id=res;
 if found then
  if existing.initial_rate_plan_id is distinct from plan or existing.initial_offer_id is distinct from offer or existing.initial_total_minor<>expected_total then raise exception 'idempotency_conflict' using errcode='22023'; end if;
  return res;
 end if;
 if prior then raise exception 'legacy_unpriced_reservation_requires_review' using errcode='22023'; end if;
 q:=hotel_private.calculate_price(c,p,r,a,b,ad,ch,plan,offer);
 if (q->>'totalMinor')::bigint<>expected_total then raise exception 'quote_changed' using errcode='22023'; end if;
 insert into hotel_private.reservation_prices(reservation_id,company_id,property_id,rate_plan_id,offer_id,currency,nights,nightly_minor,subtotal_minor,discount_minor,tax_minor,total_minor,initial_rate_plan_id,initial_offer_id,initial_total_minor)
 values(res,c,p,plan,offer,q->>'currency',(q->>'nights')::integer,(q->>'nightlyMinor')::bigint,(q->>'subtotalMinor')::bigint,(q->>'discountMinor')::bigint,(q->>'taxMinor')::bigint,(q->>'totalMinor')::bigint,plan,offer,expected_total);
 return res;
end $$;
create or replace function hotel_private.read_priced_reservation(c uuid,p uuid,res uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare booking jsonb; price jsonb; alloc uuid;
begin
 booking:=hotel_private.read_reservation(c,p,res);
 if booking is null then return null; end if;
 select jsonb_build_object('ratePlanId',x.rate_plan_id,'offerId',x.offer_id,'currency',x.currency,'nights',x.nights,'nightlyMinor',x.nightly_minor,'subtotalMinor',x.subtotal_minor,'discountMinor',x.discount_minor,'taxMinor',x.tax_minor,'totalMinor',x.total_minor,'capturedAt',x.captured_at)
 into price from hotel_private.reservation_prices x where x.company_id=c and x.property_id=p and x.reservation_id=res;
 select x.allocation_id into alloc from hotel_private.reservations x where x.company_id=c and x.property_id=p and x.id=res;
 return booking||jsonb_build_object('price',price,'allocationId',alloc);
end $$;
create function hotel_private.change_reservation_dates(c uuid,p uuid,res uuid,expected_allocation uuid,a date,b date,plan uuid,offer uuid,expected_total bigint,req uuid,why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); booking hotel_private.reservations%rowtype; alloc hotel_private.room_allocations%rowtype; old_price hotel_private.reservation_prices%rowtype; replay hotel_private.reservation_date_changes%rowtype; q jsonb; new_alloc uuid; result_id uuid; cleaned text:=nullif(btrim(why),'');
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(actor,c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if req is null or expected_allocation is null or plan is null or expected_total is null or expected_total<0 or a is null or b is null or cleaned is null or length(cleaned)>500 then raise exception 'invalid_date_change' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('date-change:'||c::text||':'||p::text||':'||actor::text||':'||req::text,0));
 select * into replay from hotel_private.reservation_date_changes x where x.company_id=c and x.property_id=p and x.actor_id=actor and x.request_id=req;
 if found then
  select * into alloc from hotel_private.room_allocations x where x.company_id=c and x.property_id=p and x.id=replay.next_allocation_id;
  if not found or replay.reservation_id is distinct from res or replay.previous_allocation_id<>expected_allocation or alloc.arrival is distinct from a or alloc.departure is distinct from b or replay.reason<>cleaned or (replay.next_price->>'rate_plan_id')::uuid is distinct from plan or (replay.next_price->>'offer_id')::uuid is distinct from offer or (replay.next_price->>'total_minor')::bigint is distinct from expected_total then raise exception 'idempotency_conflict' using errcode='22023'; end if;
  return replay.id;
 end if;
 select * into booking from hotel_private.reservations x where x.company_id=c and x.property_id=p and x.id=res for update;
 if not found or booking.allocation_id<>expected_allocation or booking.status not in ('hold','confirmed') or (booking.status='hold' and booking.hold_expires_at<=clock_timestamp()) then raise exception 'invalid_date_change' using errcode='22023'; end if;
 select * into alloc from hotel_private.room_allocations x where x.company_id=c and x.property_id=p and x.id=booking.allocation_id;
 if not found or (alloc.arrival=a and alloc.departure=b) or not coalesce(hotel_private.valid_stay(c,p,alloc.arrival,alloc.departure,alloc.adults,alloc.children),false) or not coalesce(hotel_private.valid_stay(c,p,a,b,alloc.adults,alloc.children),false) then raise exception 'invalid_stay' using errcode='22023'; end if;
 select * into old_price from hotel_private.reservation_prices x where x.company_id=c and x.property_id=p and x.reservation_id=res for update;
 if not found then raise exception 'unpriced_reservation_requires_review' using errcode='22023'; end if;
 -- Serialize against concurrent allocations in the same room, including overlapping old/new dates.
 perform 1 from hotel_private.rooms x where x.company_id=c and x.property_id=p and x.id=booking.room_id for update;
 q:=hotel_private.calculate_price(c,p,booking.room_id,a,b,alloc.adults,alloc.children,plan,offer);
 if q->>'currency' is distinct from old_price.currency or (q->>'totalMinor')::bigint<>expected_total then raise exception 'quote_changed' using errcode='22023'; end if;
 -- Both release and reacquisition occur under the room lock in a single transaction.
 -- Any conflict raises and restores every original night, price and reservation reference.
 perform hotel_private.release_reservation_nights(c,p,booking.allocation_id);
 new_alloc:=hotel_private.allocate_room(c,p,booking.room_id,a,b,alloc.adults,alloc.children,gen_random_uuid());
 if booking.status='hold' and booking.hold_expires_at<=clock_timestamp() then raise exception 'hold_expired' using errcode='22023'; end if;
 update hotel_private.reservations x set allocation_id=new_alloc where x.id=res;
 update hotel_private.reservation_prices x set rate_plan_id=plan,offer_id=offer,currency=q->>'currency',nights=(q->>'nights')::integer,nightly_minor=(q->>'nightlyMinor')::bigint,subtotal_minor=(q->>'subtotalMinor')::bigint,discount_minor=(q->>'discountMinor')::bigint,tax_minor=(q->>'taxMinor')::bigint,total_minor=(q->>'totalMinor')::bigint,captured_at=clock_timestamp() where x.reservation_id=res;
 insert into hotel_private.reservation_date_changes(company_id,property_id,reservation_id,previous_allocation_id,next_allocation_id,request_id,actor_id,reason,previous_price,next_price)
 select c,p,res,booking.allocation_id,new_alloc,req,actor,cleaned,to_jsonb(old_price),to_jsonb(x) from hotel_private.reservation_prices x where x.reservation_id=res returning id into result_id;
 return result_id;
end $$;
revoke all on function hotel_private.change_reservation_dates(uuid,uuid,uuid,uuid,date,date,uuid,uuid,bigint,uuid,text) from public,anon,authenticated;
grant execute on function hotel_private.change_reservation_dates(uuid,uuid,uuid,uuid,date,date,uuid,uuid,bigint,uuid,text) to authenticated;
create function public.hotel_change_reservation_dates(c uuid,p uuid,res uuid,expected_allocation uuid,a date,b date,plan uuid,offer uuid,expected_total bigint,req uuid,why text)
returns uuid language sql security invoker set search_path='' as $$ select hotel_private.change_reservation_dates(c,p,res,expected_allocation,a,b,plan,offer,expected_total,req,why) $$;
revoke all on function public.hotel_change_reservation_dates(uuid,uuid,uuid,uuid,date,date,uuid,uuid,bigint,uuid,text) from public,anon,authenticated;
grant execute on function public.hotel_change_reservation_dates(uuid,uuid,uuid,uuid,date,date,uuid,uuid,bigint,uuid,text) to authenticated;
commit;

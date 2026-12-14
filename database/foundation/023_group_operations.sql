-- B1.3r: all-or-nothing pre-arrival group amendments and cancellations.
begin;
create table hotel_private.reservation_group_operations(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,group_id uuid not null,
 request_id uuid not null,actor_id uuid not null,action text not null check(action in ('amend','cancel')),
 reason text not null check(length(btrim(reason)) between 1 and 500),
 accepted_quote jsonb not null,created_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,actor_id,request_id),
 foreign key(company_id,property_id,group_id) references hotel_private.reservation_groups(company_id,property_id,id)
);
alter table hotel_private.reservation_group_operations enable row level security;
revoke all on hotel_private.reservation_group_operations from public,anon,authenticated;
create function hotel_private.quote_group_operation(c uuid,p uuid,g uuid,op text,a date,b date,drop_offer boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare group_row hotel_private.reservation_groups%rowtype; x record; q jsonb; items jsonb:='[]'::jsonb; old_total bigint:=0; new_total bigint:=0; proposed_offer uuid; next_total bigint;
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(auth.uid(),c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if op is null or op not in ('amend','cancel') or drop_offer is null or (op='amend' and (a is null or b is null)) or (op='cancel' and (a is not null or b is not null or drop_offer)) then raise exception 'invalid_group_operation' using errcode='22023'; end if;
 select * into group_row from hotel_private.reservation_groups v where v.company_id=c and v.property_id=p and v.id=g;
 if not found then raise exception 'group_unavailable' using errcode='22023'; end if;
 if op='amend' and (select count(distinct r.room_id) from hotel_private.reservation_group_members m join hotel_private.reservations r on r.id=m.reservation_id where m.group_id=g)<>(select count(*) from hotel_private.reservation_group_members m where m.group_id=g) then raise exception 'group_rooms_require_review' using errcode='22023'; end if;
 for x in
 select r.id,r.room_id,r.allocation_id,r.status,alloc.arrival,alloc.departure,alloc.adults,alloc.children,pr.rate_plan_id,pr.offer_id,pr.currency,pr.total_minor
 from hotel_private.reservation_group_members m join hotel_private.reservations r on r.id=m.reservation_id
 join hotel_private.room_allocations alloc on alloc.id=r.allocation_id join hotel_private.reservation_prices pr on pr.reservation_id=r.id
 where m.company_id=c and m.property_id=p and m.group_id=g order by r.id
 loop
  if x.status<>'confirmed' or x.currency<>group_row.currency or not coalesce(hotel_private.valid_stay(c,p,x.arrival,x.departure,x.adults,x.children),false) then raise exception 'group_members_require_review' using errcode='22023'; end if;
  old_total:=old_total+x.total_minor;
  proposed_offer:=case when drop_offer then null else x.offer_id end;
  next_total:=0;
  if op='amend' then
   if x.arrival=a and x.departure=b then raise exception 'unchanged_member_dates' using errcode='22023'; end if;
   if exists(select 1 from hotel_private.room_nights n where n.company_id=c and n.property_id=p and n.room_id=x.room_id and n.night>=a and n.night<b and n.allocation_id<>x.allocation_id) then raise exception 'group_room_unavailable' using errcode='22023'; end if;
   q:=hotel_private.calculate_price_internal(c,p,x.room_id,a,b,x.adults,x.children,x.rate_plan_id,proposed_offer);
   if q->>'currency' is distinct from group_row.currency then raise exception 'currency_mismatch' using errcode='22023'; end if;
   next_total:=(q->>'totalMinor')::bigint;
  end if;
  new_total:=new_total+next_total;
  items:=items||jsonb_build_array(jsonb_build_object('reservationId',x.id,'roomId',x.room_id,'allocationId',x.allocation_id,'arrival',x.arrival,'departure',x.departure,'planId',x.rate_plan_id,'previousOfferId',x.offer_id,'offerId',proposed_offer,'previousTotalMinor',x.total_minor,'totalMinor',next_total));
 end loop;
 if jsonb_array_length(items) not between 2 and 20 then raise exception 'invalid_group_size' using errcode='22023'; end if;
 return jsonb_build_object('groupId',g,'action',op,'arrival',a,'departure',b,'dropOffer',drop_offer,'currency',group_row.currency,'previousTotalMinor',old_total,'activeTotalMinor',new_total,'members',items);
end $$;
create function hotel_private.apply_group_operation(c uuid,p uuid,g uuid,req uuid,op text,a date,b date,drop_offer boolean,accepted jsonb,why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); prior hotel_private.reservation_group_operations%rowtype; current_quote jsonb; item jsonb; result uuid; cleaned text:=nullif(btrim(why),'');
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(actor,c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if req is null or g is null or cleaned is null or length(cleaned)>500 or op is null or op not in ('amend','cancel') or drop_offer is null or jsonb_typeof(accepted) is distinct from 'object' or accepted->>'groupId' is distinct from g::text or accepted->>'action' is distinct from op or (accepted->>'arrival')::date is distinct from a or (accepted->>'departure')::date is distinct from b or (accepted->>'dropOffer')::boolean is distinct from drop_offer then raise exception 'invalid_group_operation' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('group-operation:'||c::text||':'||p::text||':'||actor::text||':'||req::text,0));
 select * into prior from hotel_private.reservation_group_operations v where v.company_id=c and v.property_id=p and v.actor_id=actor and v.request_id=req;
 if found then
  if prior.group_id<>g or prior.action<>op or prior.accepted_quote<>accepted or prior.reason<>cleaned then raise exception 'idempotency_conflict' using errcode='22023'; end if;
  return prior.id;
 end if;
 perform 1 from hotel_private.reservation_groups v where v.company_id=c and v.property_id=p and v.id=g for update;
 if not found then raise exception 'group_unavailable' using errcode='22023'; end if;
 -- Reservation locks precede room locks, as in individual amendments.
 perform 1 from hotel_private.reservations r join hotel_private.reservation_group_members m on m.reservation_id=r.id
 where m.company_id=c and m.property_id=p and m.group_id=g order by r.id for update of r;
 if op='amend' then
  perform 1 from hotel_private.rooms r where r.company_id=c and r.property_id=p and r.id in
  (select b.room_id from hotel_private.reservations b join hotel_private.reservation_group_members m on m.reservation_id=b.id where m.group_id=g)
  order by r.id for update;
 end if;
 current_quote:=hotel_private.quote_group_operation(c,p,g,op,a,b,drop_offer);
 if current_quote is distinct from accepted then raise exception 'group_quote_changed' using errcode='22023'; end if;
 for item in select value from jsonb_array_elements(current_quote->'members') loop
  if op='amend' then
   perform hotel_private.change_reservation_dates(c,p,(item->>'reservationId')::uuid,(item->>'allocationId')::uuid,a,b,(item->>'planId')::uuid,(item->>'offerId')::uuid,(item->>'totalMinor')::bigint,gen_random_uuid(),cleaned);
  else
   perform hotel_private.transition_reservation(c,p,(item->>'reservationId')::uuid,'cancel',cleaned);
  end if;
 end loop;
 insert into hotel_private.reservation_group_operations(company_id,property_id,group_id,request_id,actor_id,action,reason,accepted_quote)
 values(c,p,g,req,actor,op,cleaned,accepted) returning id into result;
 return result;
end $$;
revoke all on function hotel_private.quote_group_operation(uuid,uuid,uuid,text,date,date,boolean),hotel_private.apply_group_operation(uuid,uuid,uuid,uuid,text,date,date,boolean,jsonb,text) from public,anon,authenticated;
grant execute on function hotel_private.quote_group_operation(uuid,uuid,uuid,text,date,date,boolean),hotel_private.apply_group_operation(uuid,uuid,uuid,uuid,text,date,date,boolean,jsonb,text) to authenticated;
create function public.hotel_quote_group_operation(c uuid,p uuid,g uuid,op text,a date,b date,drop_offer boolean) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.quote_group_operation(c,p,g,op,a,b,drop_offer) $$;
create function public.hotel_apply_group_operation(c uuid,p uuid,g uuid,req uuid,op text,a date,b date,drop_offer boolean,accepted jsonb,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.apply_group_operation(c,p,g,req,op,a,b,drop_offer,accepted,why) $$;
revoke all on function public.hotel_quote_group_operation(uuid,uuid,uuid,text,date,date,boolean),public.hotel_apply_group_operation(uuid,uuid,uuid,uuid,text,date,date,boolean,jsonb,text) from public,anon,authenticated;
grant execute on function public.hotel_quote_group_operation(uuid,uuid,uuid,text,date,date,boolean),public.hotel_apply_group_operation(uuid,uuid,uuid,uuid,text,date,date,boolean,jsonb,text) to authenticated;
commit;

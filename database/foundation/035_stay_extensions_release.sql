-- B1.4f: explicit in-house extension at unchanged base rate; departure/no-show inventory release.
begin;
alter table hotel_private.reservation_date_changes add column in_house_extension boolean not null default false;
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
  if new.status=old.status and new.room_id=old.room_id and exists(
   select 1 from hotel_private.reservation_date_changes m join hotel_private.reservation_stays s on s.reservation_id=m.reservation_id
   where m.company_id=old.company_id and m.property_id=old.property_id and m.reservation_id=old.id and m.in_house_extension
   and m.previous_allocation_id=old.allocation_id and m.next_allocation_id=new.allocation_id and m.actor_id=auth.uid()
   and s.checked_out_at is null and s.allocation_id=old.allocation_id
  ) then return new;end if;
  raise exception 'stay_already_started' using errcode='22023';
 end if;
 return new;
end $$;

create table hotel_private.stay_release_decisions(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,reservation_id uuid not null,
 allocation_id uuid not null,request_id uuid not null,actor_id uuid not null,kind text not null check(kind in ('earlyRelease','noShow')),
 effective_date date not null,reason text not null check(length(btrim(reason)) between 1 and 500),released_nights integer not null check(released_nights>=0),
 created_at timestamptz not null default clock_timestamp(),unique(company_id,property_id,request_id),unique(reservation_id),
 foreign key(company_id,property_id,reservation_id) references hotel_private.reservations(company_id,property_id,id),
 foreign key(company_id,property_id,allocation_id) references hotel_private.room_allocations(company_id,property_id,id)
);
alter table hotel_private.stay_release_decisions enable row level security;
revoke all on hotel_private.stay_release_decisions from public,anon,authenticated;
create function hotel_private.quote_stay_extension(c uuid,p uuid,res uuid,alloc uuid,new_departure date)
returns jsonb language plpgsql security definer set search_path='' as $$
declare b hotel_private.reservations%rowtype;a hotel_private.room_allocations%rowtype;v hotel_private.reservation_prices%rowtype;rp hotel_private.rate_plans%rowtype;today date;n integer;sub bigint;tax bigint;
begin
 if not hotel_private.can_manage_stays(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select * into b from hotel_private.reservations x where x.company_id=c and x.property_id=p and x.id=res and x.allocation_id=alloc and x.status='confirmed';
 if not found or not exists(select 1 from hotel_private.reservation_stays s where s.reservation_id=res and s.allocation_id=alloc and s.checked_out_at is null) then raise exception 'active_stay_required' using errcode='22023';end if;
 select * into a from hotel_private.room_allocations x where x.id=alloc;
 select (clock_timestamp() at time zone pr.time_zone)::date into today from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 if new_departure is null or not isfinite(new_departure) or new_departure<=a.departure or today>a.departure or new_departure-a.arrival>14 then raise exception 'extension_requires_review' using errcode='22023';end if;
 select * into v from hotel_private.reservation_prices x where x.reservation_id=res;
 if not found or v.offer_id is not null or v.discount_minor<>0 or v.nights<>a.departure-a.arrival then raise exception 'extension_price_requires_review' using errcode='22023';end if;
 select * into rp from hotel_private.rate_plans x where x.company_id=c and x.property_id=p and x.id=v.rate_plan_id for share;
 n:=new_departure-a.arrival;
 if not found or not rp.active or rp.currency<>v.currency or rp.nightly_minor<>v.nightly_minor or round(v.subtotal_minor::numeric*rp.tax_bps/10000)::bigint<>v.tax_minor
 or new_departure-1>rp.valid_to or n not between rp.min_nights and rp.max_nights
 or not exists(select 1 from hotel_private.rooms r join hotel_private.room_types t on t.id=r.room_type_id where r.company_id=c and r.property_id=p and r.id=b.room_id and r.room_type_id=rp.room_type_id and r.inventory_status='active' and t.active and a.adults+a.children<=least(r.capacity,t.max_occupancy))
 or exists(select 1 from hotel_private.maintenance_tickets m where m.company_id=c and m.property_id=p and m.room_id=b.room_id and m.severity='urgent' and m.status<>'closed') then raise exception 'extension_price_or_room_requires_review' using errcode='22023';end if;
 if exists(select 1 from hotel_private.room_nights x where x.company_id=c and x.property_id=p and x.room_id=b.room_id and x.night>=a.departure and x.night<new_departure) then raise exception 'room_already_allocated' using errcode='23505';end if;
 sub:=v.nightly_minor*n;tax:=round(sub::numeric*rp.tax_bps/10000)::bigint;
 return jsonb_build_object('reservationId',res,'allocationId',alloc,'departure',new_departure,'previousDeparture',a.departure,'effectiveDate',today,'currency',v.currency,'previousTotalMinor',v.total_minor,'totalMinor',sub+tax,'nights',n,'subtotalMinor',sub,'taxMinor',tax);
end $$;
create function hotel_private.apply_stay_extension(c uuid,p uuid,res uuid,alloc uuid,req uuid,accepted jsonb,why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare b hotel_private.reservations%rowtype;a hotel_private.room_allocations%rowtype;old_price hotel_private.reservation_prices%rowtype;prior hotel_private.reservation_date_changes%rowtype;q jsonb;na uuid;result uuid;clean text:=nullif(btrim(why),'');actor uuid:=auth.uid();
begin
 if not hotel_private.can_manage_stays(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if req is null or alloc is null or clean is null or length(clean)>500 or jsonb_typeof(accepted) is distinct from 'object' or accepted->>'reservationId' is distinct from res::text or accepted->>'allocationId' is distinct from alloc::text then raise exception 'invalid_extension' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('stay-extension:'||c::text||':'||p::text||':'||actor::text||':'||req::text,0));
 select * into prior from hotel_private.reservation_date_changes x where x.company_id=c and x.property_id=p and x.actor_id=actor and x.request_id=req;
 if found then
  if not prior.in_house_extension or prior.reservation_id<>res or prior.previous_allocation_id<>alloc or prior.reason<>clean or prior.next_price->'extension_quote' is distinct from accepted then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return prior.id;
 end if;
 select * into b from hotel_private.reservations x where x.company_id=c and x.property_id=p and x.id=res and x.allocation_id=alloc for update;
 if not found then raise exception 'stay_changed' using errcode='22023';end if;
 perform 1 from hotel_private.reservation_stays s where s.reservation_id=res and s.allocation_id=alloc and s.checked_out_at is null for update;
 if not found then raise exception 'active_stay_required' using errcode='22023';end if;
 perform 1 from hotel_private.rooms r where r.id=b.room_id for update;
 q:=hotel_private.quote_stay_extension(c,p,res,alloc,(accepted->>'departure')::date);
 if q is distinct from accepted then raise exception 'extension_quote_changed' using errcode='22023';end if;
 select * into a from hotel_private.room_allocations x where x.id=alloc;
 select * into old_price from hotel_private.reservation_prices x where x.reservation_id=res for update;
 if (select count(*) from hotel_private.room_nights x where x.allocation_id=alloc and x.night>= (q->>'effectiveDate')::date and x.night<a.departure)<>greatest(a.departure-(q->>'effectiveDate')::date,0) then raise exception 'allocation_incomplete' using errcode='22023';end if;
 insert into hotel_private.room_allocations(company_id,property_id,room_id,arrival,departure,adults,children,request_id,created_by)
 values(c,p,b.room_id,a.arrival,(q->>'departure')::date,a.adults,a.children,gen_random_uuid(),actor) returning id into na;
 update hotel_private.room_nights x set allocation_id=na where x.allocation_id=alloc;
 insert into hotel_private.room_nights(company_id,property_id,room_id,night,allocation_id)
 select c,p,b.room_id,a.departure+n,na from generate_series(0,(q->>'departure')::date-a.departure-1) days(n);
 update hotel_private.reservation_prices x set nights=(q->>'nights')::integer,subtotal_minor=(q->>'subtotalMinor')::bigint,tax_minor=(q->>'taxMinor')::bigint,total_minor=(q->>'totalMinor')::bigint,captured_at=clock_timestamp() where x.reservation_id=res;
 insert into hotel_private.reservation_date_changes(company_id,property_id,reservation_id,previous_allocation_id,next_allocation_id,request_id,actor_id,reason,previous_price,next_price,in_house_extension)
 select c,p,res,alloc,na,req,actor,clean,to_jsonb(old_price),to_jsonb(x)||jsonb_build_object('extension_quote',q),true from hotel_private.reservation_prices x where x.reservation_id=res returning id into result;
 update hotel_private.reservations x set allocation_id=na where x.id=res;
 update hotel_private.reservation_stays x set allocation_id=na where x.reservation_id=res;
 return result;
end $$;
create function hotel_private.release_stay_inventory(c uuid,p uuid,res uuid,alloc uuid,req uuid,op text,expected_date date,why text,confirmed boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare b hotel_private.reservations%rowtype;a hotel_private.room_allocations%rowtype;s hotel_private.reservation_stays%rowtype;prior hotel_private.stay_release_decisions%rowtype;today date;cnt integer;result uuid;clean text:=nullif(btrim(why),'');actor uuid:=auth.uid();
begin
 if not hotel_private.can_manage_stays(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if req is null or alloc is null or expected_date is null or not isfinite(expected_date) or op is null or op not in ('earlyRelease','noShow') or clean is null or length(clean)>500 or confirmed is distinct from true then raise exception 'invalid_release' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('stay-release:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.stay_release_decisions x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if prior.reservation_id<>res or prior.allocation_id<>alloc or prior.kind<>op or prior.effective_date<>expected_date or prior.reason<>clean or prior.actor_id<>actor then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return prior.id;
 end if;
 select * into b from hotel_private.reservations x where x.company_id=c and x.property_id=p and x.id=res and x.allocation_id=alloc and x.status='confirmed' for update;
 if not found then raise exception 'stay_changed' using errcode='22023';end if;
 select * into a from hotel_private.room_allocations x where x.id=alloc;
 select * into s from hotel_private.reservation_stays x where x.reservation_id=res;
 select (clock_timestamp() at time zone pr.time_zone)::date into today from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 if today<>expected_date then raise exception 'business_date_changed' using errcode='22023';end if;
 if op='earlyRelease' then
  if s.checked_out_at is null or today>=a.departure or s.allocation_id<>alloc then raise exception 'early_checkout_required' using errcode='22023';end if;
 else
  if s.reservation_id is not null or today<=a.arrival or exists(select 1 from hotel_private.reservation_group_members m where m.reservation_id=res) or exists(select 1 from hotel_private.customer_date_requests x where x.reservation_id=res and x.status='pending') then raise exception 'no_show_requires_review' using errcode='22023';end if;
 end if;
 perform 1 from hotel_private.rooms r where r.id=b.room_id for update;
 delete from hotel_private.room_nights x where x.company_id=c and x.property_id=p and x.allocation_id=alloc and x.night>=today;
 get diagnostics cnt=row_count;
 if op='noShow' then
  update hotel_private.reservations x set status='cancelled',cancellation_reason='No-show: '||left(clean,491) where x.id=res;
  insert into hotel_private.reservation_events(company_id,property_id,reservation_id,actor_id,event_type) values(c,p,res,actor,'cancelled');
 end if;
 insert into hotel_private.stay_release_decisions(company_id,property_id,reservation_id,allocation_id,request_id,actor_id,kind,effective_date,reason,released_nights)
 values(c,p,res,alloc,req,actor,op,today,clean,cnt) returning id into result;
 return result;
end $$;
revoke all on function hotel_private.quote_stay_extension(uuid,uuid,uuid,uuid,date),hotel_private.apply_stay_extension(uuid,uuid,uuid,uuid,uuid,jsonb,text),hotel_private.release_stay_inventory(uuid,uuid,uuid,uuid,uuid,text,date,text,boolean) from public,anon,authenticated;
grant execute on function hotel_private.quote_stay_extension(uuid,uuid,uuid,uuid,date),hotel_private.apply_stay_extension(uuid,uuid,uuid,uuid,uuid,jsonb,text),hotel_private.release_stay_inventory(uuid,uuid,uuid,uuid,uuid,text,date,text,boolean) to authenticated;
create function public.hotel_quote_stay_extension(c uuid,p uuid,res uuid,alloc uuid,new_departure date) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.quote_stay_extension(c,p,res,alloc,new_departure) $$;
create function public.hotel_apply_stay_extension(c uuid,p uuid,res uuid,alloc uuid,req uuid,accepted jsonb,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.apply_stay_extension(c,p,res,alloc,req,accepted,why) $$;
create function public.hotel_release_stay_inventory(c uuid,p uuid,res uuid,alloc uuid,req uuid,op text,expected_date date,why text,confirmed boolean) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.release_stay_inventory(c,p,res,alloc,req,op,expected_date,why,confirmed) $$;
revoke all on function public.hotel_quote_stay_extension(uuid,uuid,uuid,uuid,date),public.hotel_apply_stay_extension(uuid,uuid,uuid,uuid,uuid,jsonb,text),public.hotel_release_stay_inventory(uuid,uuid,uuid,uuid,uuid,text,date,text,boolean) from public,anon,authenticated;
grant execute on function public.hotel_quote_stay_extension(uuid,uuid,uuid,uuid,date),public.hotel_apply_stay_extension(uuid,uuid,uuid,uuid,uuid,jsonb,text),public.hotel_release_stay_inventory(uuid,uuid,uuid,uuid,uuid,text,date,text,boolean) to authenticated;
create or replace function hotel_private.front_office_worklist(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare today date; items jsonb;
begin
 if not hotel_private.can_manage_stays(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 select (now() at time zone pr.time_zone)::date into today from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.priority,x.arrival,x.reservation_id),'[]'::jsonb) into items from (
 select b.id as reservation_id,b.allocation_id,b.room_id,r.code as room_code,b.guest_name,a.arrival,a.departure,
 case when s.checked_out_at is not null then 'checkedOut' when s.reservation_id is not null then 'inHouse' when a.departure<=today then 'noShowReview' else 'arrivalDue' end as status,
 s.checked_in_at,s.checked_out_at,(select d.kind from hotel_private.stay_release_decisions d where d.reservation_id=b.id) as release_kind,
 case when s.reservation_id is not null and s.checked_out_at is null and a.departure<=today then 0 when s.reservation_id is not null and s.checked_out_at is null then 1 when s.reservation_id is null and a.departure<=today then 2 when s.reservation_id is null then 3 else 4 end as priority,
 exists(select 1 from hotel_private.customer_date_requests v where v.reservation_id=b.id and v.status='pending') as pending_date_request
 from hotel_private.reservations b join hotel_private.room_allocations a on a.id=b.allocation_id
 join hotel_private.rooms r on r.id=b.room_id left join hotel_private.reservation_stays s on s.reservation_id=b.id
 where b.company_id=c and b.property_id=p and b.status='confirmed'
 and ((s.reservation_id is null and a.arrival<=today) or (s.reservation_id is not null and (s.checked_out_at is null or s.checked_out_at>=now()-interval '7 days')))
 order by priority,a.arrival,b.id limit 100) x;
 return jsonb_build_object('businessDate',today,'items',items);
end $$;

commit;

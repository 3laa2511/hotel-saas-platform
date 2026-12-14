-- B1.4g: all-or-nothing group arrival/departure recording.
begin;
create table hotel_private.group_stay_actions(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,group_id uuid not null,
 request_id uuid not null,actor_id uuid not null,operation text not null check(operation in ('checkIn','checkOut')),
 accepted_quote jsonb not null,reason text not null check(length(btrim(reason)) between 1 and 500),
 created_at timestamptz not null default clock_timestamp(),unique(company_id,property_id,request_id),unique(group_id,operation),
 foreign key(company_id,property_id,group_id) references hotel_private.reservation_groups(company_id,property_id,id)
);
alter table hotel_private.group_stay_actions enable row level security;
revoke all on hotel_private.group_stay_actions from public,anon,authenticated;
create function hotel_private.quote_group_stay_action(c uuid,p uuid,g uuid,op text)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare today date;items jsonb;blocked boolean;cnt bigint;
begin
 if not hotel_private.can_manage_stays(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if g is null or op is null or op not in ('checkIn','checkOut') then raise exception 'invalid_group_stay_action' using errcode='22023';end if;
 if not exists(select 1 from hotel_private.reservation_groups x where x.company_id=c and x.property_id=p and x.id=g) then raise exception 'group_unavailable' using errcode='22023';end if;
 select (now() at time zone pr.time_zone)::date into today from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 with rows as (
 select b.id as reservation_id,b.allocation_id,b.room_id,r.code as room_code,b.guest_name,a.arrival,a.departure,
 case when s.checked_out_at is not null then 'checkedOut' when s.reservation_id is not null then 'inHouse' else 'notArrived' end as state,
 case when b.status<>'confirmed' then 'reservationNotConfirmed'
 when op='checkOut' then case when s.reservation_id is null or s.checked_out_at is not null or s.allocation_id<>b.allocation_id then 'notInHouse' end
 when s.reservation_id is not null then 'alreadyArrived'
 when today<a.arrival or today>=a.departure then 'outsideStayDates'
 when exists(select 1 from hotel_private.customer_date_requests v where v.reservation_id=b.id and v.status='pending') then 'pendingDateRequest'
 when not exists(select 1 from hotel_private.reservation_prices v where v.reservation_id=b.id) then 'unpriced'
 when r.inventory_status<>'active' or not t.active or a.adults+a.children>least(r.capacity,t.max_occupancy) then 'roomUnavailable'
 when not exists(select 1 from hotel_private.room_readiness v where v.company_id=c and v.property_id=p and v.room_id=r.id and v.state='ready') then 'notReady'
 when exists(select 1 from hotel_private.reservation_stays x where x.company_id=c and x.property_id=p and x.room_id=r.id and x.checked_out_at is null) then 'occupied'
 when exists(select 1 from hotel_private.maintenance_tickets x where x.company_id=c and x.property_id=p and x.room_id=r.id and x.severity='urgent' and x.status<>'closed') then 'urgentMaintenance'
 when (select count(*) from hotel_private.room_nights n where n.company_id=c and n.property_id=p and n.room_id=r.id and n.allocation_id=b.allocation_id and n.night>=a.arrival and n.night<a.departure)<>a.departure-a.arrival then 'allocationIncomplete'
 end as blocker
 from hotel_private.reservation_group_members m join hotel_private.reservations b on b.id=m.reservation_id
 join hotel_private.room_allocations a on a.id=b.allocation_id join hotel_private.rooms r on r.id=b.room_id
 join hotel_private.room_types t on t.id=r.room_type_id left join hotel_private.reservation_stays s on s.reservation_id=b.id
 where m.company_id=c and m.property_id=p and m.group_id=g
 )
 select coalesce(jsonb_agg(to_jsonb(x) order by x.reservation_id),'[]'::jsonb),coalesce(bool_or(x.blocker is not null),true),count(*) into items,blocked,cnt from rows x;
 if cnt not between 2 and 20 then raise exception 'invalid_group_size' using errcode='22023';end if;
 return jsonb_build_object('groupId',g,'operation',op,'businessDate',today,'ready',not blocked,'members',items);
end $$;
create function hotel_private.apply_group_stay_action(c uuid,p uuid,g uuid,req uuid,op text,accepted jsonb,why text,confirmed boolean)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();clean text:=nullif(btrim(why),'');prior hotel_private.group_stay_actions%rowtype;q jsonb;member jsonb;result uuid;
begin
 if not hotel_private.can_manage_stays(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if req is null or g is null or op is null or op not in ('checkIn','checkOut') or confirmed is distinct from true or clean is null or length(clean)>500 or jsonb_typeof(accepted) is distinct from 'object' or accepted->>'groupId' is distinct from g::text or accepted->>'operation' is distinct from op then raise exception 'invalid_group_stay_action' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('group-stay:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.group_stay_actions x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if prior.group_id<>g or prior.operation<>op or prior.actor_id<>actor or prior.reason<>clean or prior.accepted_quote<>accepted then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return prior.id;
 end if;
 perform 1 from hotel_private.reservation_groups x where x.company_id=c and x.property_id=p and x.id=g for update;
 if not found then raise exception 'group_unavailable' using errcode='22023';end if;
 perform 1 from hotel_private.reservations b join hotel_private.reservation_group_members m on m.reservation_id=b.id where m.company_id=c and m.property_id=p and m.group_id=g order by b.id for update of b;
 perform 1 from hotel_private.rooms r where r.company_id=c and r.property_id=p and r.id in(select b.room_id from hotel_private.reservations b join hotel_private.reservation_group_members m on m.reservation_id=b.id where m.company_id=c and m.property_id=p and m.group_id=g) order by r.id for update;
 q:=hotel_private.quote_group_stay_action(c,p,g,op);
 if q is distinct from accepted or (q->>'ready')::boolean is distinct from true then raise exception 'group_stay_quote_changed_or_blocked' using errcode='22023';end if;
 insert into hotel_private.group_stay_actions(company_id,property_id,group_id,request_id,actor_id,operation,accepted_quote,reason)
 values(c,p,g,req,actor,op,q,clean) returning id into result;
 for member in select value from jsonb_array_elements(q->'members') loop
  perform hotel_private.record_stay_action(c,p,(member->>'reservation_id')::uuid,(member->>'allocation_id')::uuid,gen_random_uuid(),op,true);
 end loop;
 return result;
end $$;
revoke all on function hotel_private.quote_group_stay_action(uuid,uuid,uuid,text),hotel_private.apply_group_stay_action(uuid,uuid,uuid,uuid,text,jsonb,text,boolean) from public,anon,authenticated;
grant execute on function hotel_private.quote_group_stay_action(uuid,uuid,uuid,text),hotel_private.apply_group_stay_action(uuid,uuid,uuid,uuid,text,jsonb,text,boolean) to authenticated;
create function public.hotel_quote_group_stay_action(c uuid,p uuid,g uuid,op text) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.quote_group_stay_action(c,p,g,op) $$;
create function public.hotel_apply_group_stay_action(c uuid,p uuid,g uuid,req uuid,op text,accepted jsonb,why text,confirmed boolean) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.apply_group_stay_action(c,p,g,req,op,accepted,why,confirmed) $$;
revoke all on function public.hotel_quote_group_stay_action(uuid,uuid,uuid,text),public.hotel_apply_group_stay_action(uuid,uuid,uuid,uuid,text,jsonb,text,boolean) from public,anon,authenticated;
grant execute on function public.hotel_quote_group_stay_action(uuid,uuid,uuid,text),public.hotel_apply_group_stay_action(uuid,uuid,uuid,uuid,text,jsonb,text,boolean) to authenticated;
commit;

-- B1.3p: atomic confirmed multi-room groups. No corporate credit or group-wide settlement yet.
begin;
create table hotel_private.reservation_groups(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,
 name text not null check(length(btrim(name)) between 1 and 160),
 channel text not null check(channel in ('direct','corporate','travelAgent')),
 request_id uuid not null,created_by uuid not null,created_at timestamptz not null default clock_timestamp(),
 initial_arrival date not null,initial_departure date not null,
 currency text not null,initial_total_minor bigint not null check(initial_total_minor>=0),
 initial_lines jsonb not null check(jsonb_typeof(initial_lines)='array'),
 unique(company_id,property_id,id),unique(company_id,property_id,created_by,request_id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
create table hotel_private.reservation_group_members(
 company_id uuid not null,property_id uuid not null,group_id uuid not null,reservation_id uuid not null unique,
 primary key(group_id,reservation_id),
 foreign key(company_id,property_id,group_id) references hotel_private.reservation_groups(company_id,property_id,id),
 foreign key(company_id,property_id,reservation_id) references hotel_private.reservations(company_id,property_id,id)
);
alter table hotel_private.reservation_groups enable row level security;
alter table hotel_private.reservation_group_members enable row level security;
revoke all on hotel_private.reservation_groups,hotel_private.reservation_group_members from public,anon,authenticated;
create function hotel_private.create_reservation_group(c uuid,p uuid,req uuid,label text,channel text,a date,b date,lines jsonb,expected_total bigint)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); prior hotel_private.reservation_groups%rowtype; g uuid; member uuid; item jsonb; room uuid; normalized jsonb; actual bigint; curr text; clean text:=btrim(label);
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(actor,c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if req is null or clean is null or length(clean) not between 1 and 160 or channel is null or channel not in ('direct','corporate','travelAgent') or a is null or b is null or expected_total is null or expected_total not between 0 and 560000000000 or jsonb_typeof(lines) is distinct from 'array' then raise exception 'invalid_group' using errcode='22023'; end if;
 if jsonb_array_length(lines) not between 2 and 20 then raise exception 'invalid_group_size' using errcode='22023'; end if;
 for item in select value from jsonb_array_elements(lines) loop
  if jsonb_typeof(item)<>'object' then raise exception 'invalid_group_line' using errcode='22023'; end if;
  if (item - array['roomId','planId','offerId','adults','children','guestName','email','phone','expectedTotal'])<>'{}'::jsonb
   or not (item ?& array['roomId','planId','adults','children','guestName','expectedTotal'])
   or jsonb_typeof(item->'roomId') is distinct from 'string' or jsonb_typeof(item->'planId') is distinct from 'string'
   or jsonb_typeof(item->'guestName') is distinct from 'string'
   or jsonb_typeof(item->'adults') is distinct from 'number' or jsonb_typeof(item->'children') is distinct from 'number'
   or jsonb_typeof(item->'expectedTotal') is distinct from 'number'
   or (item->>'adults') !~ '^[0-9]{1,2}$' or (item->>'children') !~ '^[0-9]{1,2}$'
   or (item->>'expectedTotal') !~ '^[0-9]{1,11}$'
   or (item->>'expectedTotal')::bigint>28000000000
   or length(item->>'guestName') not between 1 and 160
   or coalesce(jsonb_typeof(item->'email'),'null') not in ('null','string')
   or coalesce(jsonb_typeof(item->'phone'),'null') not in ('null','string')
   or coalesce(jsonb_typeof(item->'offerId'),'null') not in ('null','string')
   then raise exception 'invalid_group_line' using errcode='22023'; end if;
  perform (item->>'roomId')::uuid,(item->>'planId')::uuid,(item->>'offerId')::uuid;
 end loop;
 select jsonb_agg(x.value order by (x.value->>'roomId')::uuid),sum((x.value->>'expectedTotal')::bigint) into normalized,actual from jsonb_array_elements(lines) x;
 if actual<>expected_total or (select count(distinct (x.value->>'roomId')::uuid) from jsonb_array_elements(lines) x)<>jsonb_array_length(lines) then raise exception 'invalid_group_quote_or_duplicate_room' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('reservation-group:'||c::text||':'||p::text||':'||actor::text||':'||req::text,0));
 select * into prior from hotel_private.reservation_groups v where v.company_id=c and v.property_id=p and v.created_by=actor and v.request_id=req;
 if found then
  if prior.name<>clean or prior.channel<>channel or prior.initial_arrival<>a or prior.initial_departure<>b or prior.initial_total_minor<>expected_total or prior.initial_lines<>normalized then raise exception 'idempotency_conflict' using errcode='22023'; end if;
  return prior.id;
 end if;
 select pr.currency into curr from public.hotel_properties pr where pr.company_id=c and pr.id=p and pr.active;
 if not found then raise exception 'scope_forbidden' using errcode='42501'; end if;
 insert into hotel_private.reservation_groups(company_id,property_id,name,channel,request_id,created_by,initial_arrival,initial_departure,currency,initial_total_minor,initial_lines)
 values(c,p,clean,channel,req,actor,a,b,curr,expected_total,normalized) returning id into g;
 -- Canonical room order reduces group-vs-group lock inversions; database uniqueness still guards overlaps.
 for item in select value from jsonb_array_elements(normalized) loop
  room:=(item->>'roomId')::uuid;
  member:=hotel_private.create_priced_reservation(c,p,room,a,b,(item->>'adults')::int,(item->>'children')::int,gen_random_uuid(),item->>'guestName',item->>'email',item->>'phone',channel,'confirmed',(item->>'planId')::uuid,(item->>'offerId')::uuid,(item->>'expectedTotal')::bigint);
  insert into hotel_private.reservation_group_members(company_id,property_id,group_id,reservation_id) values(c,p,g,member);
 end loop;
 return g;
end $$;
create function hotel_private.read_reservation_group(c uuid,p uuid,g uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(auth.uid(),c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 select jsonb_build_object('id',x.id,'name',x.name,'channel',x.channel,'currency',x.currency,'initialTotalMinor',x.initial_total_minor,
 'activeTotalMinor',coalesce((select sum(q.total_minor) from hotel_private.reservation_group_members m join hotel_private.reservations r on r.id=m.reservation_id join hotel_private.reservation_prices q on q.reservation_id=r.id where m.group_id=x.id and r.status in ('hold','confirmed')),0),
 'members',coalesce((select jsonb_agg(jsonb_build_object('reservationId',r.id,'roomId',r.room_id,'status',r.status,'arrival',a.arrival,'departure',a.departure,'totalMinor',q.total_minor) order by r.id)
 from hotel_private.reservation_group_members m join hotel_private.reservations r on r.id=m.reservation_id join hotel_private.room_allocations a on a.id=r.allocation_id join hotel_private.reservation_prices q on q.reservation_id=r.id where m.group_id=x.id),'[]'::jsonb))
 into result from hotel_private.reservation_groups x where x.company_id=c and x.property_id=p and x.id=g;
 return result;
end $$;
revoke all on function hotel_private.create_reservation_group(uuid,uuid,uuid,text,text,date,date,jsonb,bigint),hotel_private.read_reservation_group(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.create_reservation_group(uuid,uuid,uuid,text,text,date,date,jsonb,bigint),hotel_private.read_reservation_group(uuid,uuid,uuid) to authenticated;
create function public.hotel_create_reservation_group(c uuid,p uuid,req uuid,label text,channel text,a date,b date,lines jsonb,expected_total bigint) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.create_reservation_group(c,p,req,label,channel,a,b,lines,expected_total) $$;
create function public.hotel_read_reservation_group(c uuid,p uuid,g uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.read_reservation_group(c,p,g) $$;
revoke all on function public.hotel_create_reservation_group(uuid,uuid,uuid,text,text,date,date,jsonb,bigint),public.hotel_read_reservation_group(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_create_reservation_group(uuid,uuid,uuid,text,text,date,date,jsonb,bigint),public.hotel_read_reservation_group(uuid,uuid,uuid) to authenticated;
commit;

begin;
create table hotel_private.room_batch_requests(
 company_id uuid not null,property_id uuid not null,actor uuid not null,request_id uuid not null,
 command jsonb not null,created_at timestamptz not null default now(),
 primary key(company_id,property_id,actor,request_id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
create table hotel_private.unit_details(
 company_id uuid not null,property_id uuid not null,room_id uuid primary key,
 kind text not null check(kind in ('room','suite','apartment','chalet')),
 beds integer not null check(beds between 1 and 30), wing text not null check(length(wing)<=64),
 amenities text not null check(length(amenities)<=500),
 foreign key(company_id,property_id,room_id) references hotel_private.rooms(company_id,property_id,id)
);
alter table hotel_private.room_batch_requests enable row level security;
alter table hotel_private.unit_details enable row level security;
revoke all on hotel_private.room_batch_requests,hotel_private.unit_details from public,anon,authenticated,service_role;
-- Retain every existing desk check, including active membership, pricing separation and branch binding.
alter function hotel_private.room_desk(uuid,uuid,jsonb) rename to room_desk_v108;
revoke all on function hotel_private.room_desk_v108(uuid,uuid,jsonb) from public,anon,authenticated;
create function hotel_private.room_desk(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare cat jsonb; req uuid; prior jsonb; code_in text; rid uuid; actor_id uuid:=auth.uid();
begin
 if d->>'op'='catalog' then
  cat:=hotel_private.room_desk_v108(c,p,d);
  return cat||jsonb_build_object('rooms',coalesce((
    select jsonb_agg(j||case when u.room_id is null then '{}'::jsonb else jsonb_build_object(
      'beds',u.beds,'kind',u.kind,'wing',u.wing,'amenities',u.amenities) end order by j->>'code')
    from jsonb_array_elements(cat->'rooms') j left join hotel_private.unit_details u
    on u.company_id=c and u.property_id=p and u.room_id=(j->>'id')::uuid),'[]'::jsonb));
 end if;
 if d->>'op' is distinct from 'roomsBatch' then return hotel_private.room_desk_v108(c,p,d);end if;
 if not hotel_private.branch_session(c,p,null) or not hotel_private.can_allocate_room(actor_id,c,p) or not exists(
  select from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=actor_id
  and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) for share
 ) then raise insufficient_privilege;end if;
 req:=(d->>'requestId')::uuid;
 if req is null or jsonb_typeof(d->'codes') is distinct from 'array' or jsonb_array_length(d->'codes') not between 1 and 100
  or exists(select from jsonb_array_elements(d->'codes') x where jsonb_typeof(x)<>'string' or length(btrim(x#>>'{}')) not between 1 and 32)
  or (select count(distinct upper(btrim(x))) from jsonb_array_elements_text(d->'codes') x)<>jsonb_array_length(d->'codes')
 then raise invalid_parameter_value;end if;
 insert into hotel_private.room_batch_requests(company_id,property_id,actor,request_id,command)
 values(c,p,actor_id,req,d) on conflict do nothing;
 if not found then
  select command into strict prior from hotel_private.room_batch_requests where company_id=c and property_id=p and actor=actor_id and request_id=req;
  if prior<>d then raise unique_violation;end if;
 else
  for code_in in select upper(btrim(x)) from jsonb_array_elements_text(d->'codes') x order by 1 loop
   rid:=(hotel_private.room_desk_v108(c,p,jsonb_build_object('op','room','typeId',d->'typeId',
    'buildingId',d->'buildingId','floor',d->'floor','code',code_in,'capacity',d->'capacity'))->>'id')::uuid;
   insert into hotel_private.unit_details values(c,p,rid,d->>'kind',(d->>'beds')::int,coalesce(d->>'wing',''),coalesce(d->>'amenities',''));
  end loop;
 end if;
 return jsonb_build_object('id',req,'created',jsonb_array_length(d->'codes'));
end $$;
create or replace function public.hotel_room_desk(c uuid,p uuid,d jsonb) returns jsonb language sql security invoker set search_path='' as $$select hotel_private.room_desk(c,p,d)$$;
revoke all on function hotel_private.room_desk(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function hotel_private.room_desk(uuid,uuid,jsonb) to authenticated;
commit;

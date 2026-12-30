begin;
-- Additive wrapper. Keep the existing authenticated branch, allocation, manager,
-- inventory and pricing guards. One call creates all groups or none.
alter function hotel_private.room_desk(uuid,uuid,jsonb) rename to room_desk_v153;
revoke all on function hotel_private.room_desk_v153(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
create function hotel_private.room_desk(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor_id uuid:=auth.uid(); req uuid; prior jsonb; item record; total int;
begin
 if d->>'op'='catalog' then
  return hotel_private.room_desk_v153(c,p,d)||jsonb_build_object('smartDistribution',true);
 end if;
 if d->>'op' is distinct from 'distributeRooms' then
  return hotel_private.room_desk_v153(c,p,d);
 end if;
 if actor_id is null or not hotel_private.branch_session(c,p,null)
 or not hotel_private.can_allocate_room(actor_id,c,p) or not exists (
  select from public.hotel_property_grants g where g.company_id=c and g.property_id=p
    and g.user_id=actor_id and g.role='propertyManager' and g.revoked_at is null
    and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) for share
 ) then raise insufficient_privilege; end if;
 req:=(d->>'requestId')::uuid;
 if req is null or jsonb_typeof(d->'groups') is distinct from 'array' then raise invalid_parameter_value; end if;
 if jsonb_array_length(d->'groups') not between 1 and 100 then raise invalid_parameter_value; end if;
 if exists(select from jsonb_array_elements(d->'groups') g
  where jsonb_typeof(g) is distinct from 'object' or jsonb_typeof(g->'codes') is distinct from 'array')
 then raise invalid_parameter_value; end if;
 if exists(select from jsonb_array_elements(d->'groups') g where jsonb_array_length(g->'codes') not between 1 and 100)
 then raise invalid_parameter_value; end if;
 select count(*) into total from jsonb_array_elements(d->'groups') g cross join lateral jsonb_array_elements(g->'codes') x;
 if total not between 1 and 100 or exists(select from jsonb_array_elements(d->'groups') g
 cross join lateral jsonb_array_elements(g->'codes') x where jsonb_typeof(x)<>'string' or length(btrim(x#>>'{}')) not between 1 and 32)
 or (select count(distinct upper(btrim(x))) from jsonb_array_elements(d->'groups') g
 cross join lateral jsonb_array_elements_text(g->'codes') x)<>total then raise invalid_parameter_value; end if;
 insert into hotel_private.room_batch_requests(company_id,property_id,actor,request_id,command)
 values(c,p,actor_id,req,d) on conflict do nothing;
 if not found then
  select command into strict prior from hotel_private.room_batch_requests where company_id=c and property_id=p and actor=actor_id and request_id=req;
  if prior<>d then raise unique_violation; end if;
 else
  -- Canonical code order avoids opposite-order room inserts in concurrent distributions.
  for item in select g as group_data,upper(btrim(x)) as code from jsonb_array_elements(d->'groups') g
    cross join lateral jsonb_array_elements_text(g->'codes') x order by 2 loop
   perform hotel_private.room_desk_v153(c,p,jsonb_build_object(
    'op','roomsBatch','requestId',gen_random_uuid(),'buildingId',d->'buildingId','floor',d->'floor',
    'typeId',item.group_data->'typeId','capacity',item.group_data->'capacity',
    'beds',item.group_data->'beds','kind',item.group_data->'kind',
    'wing',item.group_data->'wing','amenities',item.group_data->'amenities','codes',jsonb_build_array(item.code)));
  end loop;
 end if;
 return jsonb_build_object('id',req,'created',total);
end $$;
create or replace function public.hotel_room_desk(c uuid,p uuid,d jsonb) returns jsonb
language sql security invoker set search_path='' as $$select hotel_private.room_desk(c,p,d)$$;
revoke all on function hotel_private.room_desk(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function hotel_private.room_desk(uuid,uuid,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;

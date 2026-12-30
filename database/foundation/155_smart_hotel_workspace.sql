begin;
-- Atomic multi-floor setup and safe bulk edits. Reuse original operational guards.
alter function hotel_private.room_desk(uuid,uuid,jsonb) rename to room_desk_v154;
revoke all on function hotel_private.room_desk_v154(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
create function hotel_private.room_desk(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor_id uuid:=auth.uid(); op text:=d->>'op'; req uuid; prior jsonb; item jsonb; n int; b hotel_private.property_buildings; floors_new text[];
begin
 if op='catalog' then return hotel_private.room_desk_v154(c,p,d)||jsonb_build_object('smartWorkspace',true); end if;
 if op not in ('distributeHotel','bulkRooms','editBuilding') then return hotel_private.room_desk_v154(c,p,d); end if;
 if actor_id is null or not hotel_private.branch_session(c,p,null) or not hotel_private.can_allocate_room(actor_id,c,p)
 or not exists(select from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=actor_id
 and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) for share)
 then raise insufficient_privilege; end if;
 req:=(d->>'requestId')::uuid;
 if req is null then raise invalid_parameter_value; end if;
 if op='editBuilding' then
  if jsonb_typeof(d->'floors') is distinct from 'array' then raise invalid_parameter_value; end if;
  if exists(select from jsonb_array_elements(d->'floors') f where jsonb_typeof(f)<>'string' or length(btrim(f#>>'{}')) not between 1 and 32) then raise invalid_parameter_value;end if;
  floors_new:=array(select btrim(f) from jsonb_array_elements_text(d->'floors') with ordinality a(f,i) order by i);
  if cardinality(floors_new) not between 1 and 150 or cardinality(floors_new)<>(select count(distinct f) from unnest(floors_new) f)
   or length(btrim(coalesce(d->>'name',''))) not between 1 and 100 then raise invalid_parameter_value;end if;
  n:=1;
 else
  if jsonb_typeof(d->'items') is distinct from 'array' then raise invalid_parameter_value; end if;
  n:=jsonb_array_length(d->'items');
  if n not between 1 and 100 or exists(select from jsonb_array_elements(d->'items') j where jsonb_typeof(j) is distinct from 'object') then raise invalid_parameter_value;end if;
  if op='distributeHotel' then
   if exists(select from jsonb_array_elements(d->'items') j where j->>'code' is null or length(btrim(j->>'code')) not between 1 and 32)
    or (select count(distinct upper(btrim(j->>'code'))) from jsonb_array_elements(d->'items') j)<>n then raise invalid_parameter_value;end if;
  else
   if exists(select from jsonb_array_elements(d->'items') j where j->>'id' is null or j->>'op' is null or j->>'op' not in ('editRoom','editLocation','pauseRoom','resumeRoom'))
    or (select count(distinct (j->>'id')::uuid) from jsonb_array_elements(d->'items') j)<>n then raise invalid_parameter_value;end if;
  end if;
 end if;
 insert into hotel_private.room_batch_requests(company_id,property_id,actor,request_id,command) values(c,p,actor_id,req,d) on conflict do nothing;
 if not found then
  select command into strict prior from hotel_private.room_batch_requests where company_id=c and property_id=p and room_batch_requests.actor=actor_id and request_id=req;
  if prior<>d then raise unique_violation;end if;
 elsif op='editBuilding' then
  select * into strict b from hotel_private.property_buildings where id=(d->>'buildingId')::uuid and company_id=c and property_id=p for update;
  -- Existing floor labels cannot disappear. This avoids races with legacy room creation.
  if b.name is distinct from d->>'beforeName' or to_jsonb(b.floors) is distinct from d->'beforeFloors' or not b.floors <@ floors_new then raise invalid_parameter_value;end if;
  update hotel_private.property_buildings set name=btrim(d->>'name'),floors=floors_new where id=b.id;
  insert into hotel_private.room_setup_log(company_id,property_id,actor,operation,object_id,details) values(c,p,actor_id,op,b.id,jsonb_build_object('before',to_jsonb(b),'after',d));
 else
  for item in select j from jsonb_array_elements(d->'items') j order by case when op='distributeHotel' then upper(btrim(j->>'code')) else j->>'id' end loop
   if op='distributeHotel' then
    perform hotel_private.room_desk_v154(c,p,(item-'code')||jsonb_build_object('op','roomsBatch','codes',jsonb_build_array(item->>'code'),'requestId',gen_random_uuid()));
   else
    perform hotel_private.room_desk_v154(c,p,item);
   end if;
  end loop;
 end if;
 return jsonb_build_object('id',req,'created',n);
end $$;
create or replace function public.hotel_room_desk(c uuid,p uuid,d jsonb) returns jsonb language sql security invoker set search_path='' as $$select hotel_private.room_desk(c,p,d)$$;
revoke all on function hotel_private.room_desk(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function hotel_private.room_desk(uuid,uuid,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;

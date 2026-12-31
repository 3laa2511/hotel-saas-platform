begin;
-- Floor labels remain catalog metadata; room and reservation identities never change.
create table hotel_private.builder_floor_drafts(
 company_id uuid not null,property_id uuid not null,building_id uuid not null,
 floor_label text not null check(length(floor_label) between 1 and 32),
 actor uuid not null, revision integer not null default 1 check(revision>0),
 payload jsonb not null check(jsonb_typeof(payload)='object' and octet_length(payload::text)<=14000),
 updated_at timestamptz not null default now(),
 primary key(company_id,property_id,building_id,floor_label,actor),
 foreign key(company_id,property_id,building_id) references hotel_private.property_buildings(company_id,property_id,id)
);
alter table hotel_private.builder_floor_drafts enable row level security;
revoke all on hotel_private.builder_floor_drafts from public,anon,authenticated,service_role;

-- Serialized against a rename even when a legacy room creation or move is in flight.
create function hotel_private.check_builder_floor_location() returns trigger
language plpgsql security definer set search_path='' as $$
declare labels text[];
begin
 select floors into strict labels from hotel_private.property_buildings
 where company_id=new.company_id and property_id=new.property_id and id=new.building_id for share;
 if not new.floor_label=any(labels) then raise invalid_parameter_value;end if;
 return new;
end $$;
revoke all on function hotel_private.check_builder_floor_location() from public,anon,authenticated,service_role;
create trigger check_builder_floor_location before insert or update of building_id,floor_label,company_id,property_id
 on hotel_private.unit_locations for each row execute function hotel_private.check_builder_floor_location();

alter function hotel_private.room_desk(uuid,uuid,jsonb) rename to room_desk_v156;
revoke all on function hotel_private.room_desk_v156(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
create function hotel_private.room_desk(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); op text:=d->>'op'; b hotel_private.property_buildings; bid uuid; f text; new_floor text;
 req uuid; prior jsonb; x record; current_draft hotel_private.builder_floor_drafts; payload_in jsonb:=d->'draft';
 expected int; result jsonb; already boolean; affected int;
begin
 if op='catalog' then return hotel_private.room_desk_v156(c,p,d)||jsonb_build_object('floorDraftSync',true);end if;
 if op is distinct from 'renameFloor' and op is distinct from 'loadFloorDraft' and op is distinct from 'saveFloorDraft'
  and not (op='distributeRooms' and d ? 'draftRevision') then return hotel_private.room_desk_v156(c,p,d);end if;
 if u is null or not hotel_private.branch_session(c,p,null) or not hotel_private.can_allocate_room(u,c,p)
  or not exists(select from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=u
  and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) for share) then raise insufficient_privilege;end if;
 bid:=(d->>'buildingId')::uuid;f:=d->>'floor';
 if bid is null or f is null or length(f) not between 1 and 32 then raise invalid_parameter_value;end if;
 if op='renameFloor' then
  req:=(d->>'requestId')::uuid;new_floor:=btrim(d->>'newFloor');
  if req is null or new_floor is null or length(new_floor) not between 1 and 32 or new_floor=f then raise invalid_parameter_value;end if;
  insert into hotel_private.room_batch_requests(company_id,property_id,actor,request_id,command) values(c,p,u,req,d) on conflict do nothing;
  if not found then
   select command into strict prior from hotel_private.room_batch_requests where company_id=c and property_id=p and actor=u and request_id=req;
   if prior<>d then raise unique_violation;end if;
   return jsonb_build_object('id',req,'created',1);
  end if;
  select * into strict b from hotel_private.property_buildings where company_id=c and property_id=p and id=bid for update;
  if to_jsonb(b.floors) is distinct from d->'beforeFloors' or not f=any(b.floors) or new_floor=any(b.floors) then raise invalid_parameter_value;end if;
  update hotel_private.property_buildings set floors=array_replace(floors,f,new_floor) where id=bid;
  update hotel_private.unit_locations set floor_label=new_floor where company_id=c and property_id=p and building_id=bid and floor_label=f;
  get diagnostics affected=row_count;
  update hotel_private.builder_floor_drafts set floor_label=new_floor,revision=revision+1,updated_at=now()
   where company_id=c and property_id=p and building_id=bid and floor_label=f;
  insert into hotel_private.room_setup_log(company_id,property_id,actor,operation,object_id,details) values(c,p,u,op,bid,jsonb_build_object('before',f,'after',new_floor,'rooms',affected));
  return jsonb_build_object('id',req,'created',1);
 end if;
 if op='distributeRooms' then
  expected:=(d->>'draftRevision')::int;
  if expected is null or expected<0 then raise invalid_parameter_value;end if;
  -- Existing idempotent request may be replayed even after the floor has been renamed.
  select exists(select from hotel_private.room_batch_requests where company_id=c and property_id=p and actor=u and request_id=(d->>'requestId')::uuid) into already;
  if already then return hotel_private.room_desk_v156(c,p,d);end if;
 end if;
 select * into strict b from hotel_private.property_buildings where company_id=c and property_id=p and id=bid for share;
 if not f=any(b.floors) then raise invalid_parameter_value;end if;
 -- Serialize draft save/distribution including the initially absent row.
 perform pg_advisory_xact_lock(hashtextextended(c::text||':'||p::text||':'||bid::text||':'||f||':'||u::text,157));
 select * into current_draft from hotel_private.builder_floor_drafts where company_id=c and property_id=p and building_id=bid and floor_label=f and actor=u for update;
 if op='loadFloorDraft' then return jsonb_build_object('revision',coalesce(current_draft.revision,0),'draft',coalesce(current_draft.payload,'{}'::jsonb));end if;
 if op='distributeRooms' then
  if exists(select from hotel_private.room_batch_requests where company_id=c and property_id=p and actor=u and request_id=(d->>'requestId')::uuid) then return hotel_private.room_desk_v156(c,p,d);end if;
  result:=hotel_private.room_desk_v156(c,p,d);
  -- Clear only the exact acknowledged version; never overwrite another device's newer draft.
  if expected>0 and current_draft.revision=expected then
   update hotel_private.builder_floor_drafts set payload='{}'::jsonb,revision=revision+1,updated_at=now()
    where company_id=c and property_id=p and building_id=bid and floor_label=f and actor=u;
  end if;
  return result;
 end if;
 expected:=(d->>'revision')::int;
 if expected is null or expected<0 or jsonb_typeof(payload_in) is distinct from 'object' or octet_length(payload_in::text)>14000 then raise invalid_parameter_value;end if;
 if (select count(*) from jsonb_object_keys(payload_in))>100 then raise invalid_parameter_value;end if;
 for x in select key,value from jsonb_each(payload_in) loop
  if jsonb_typeof(x.value) is distinct from 'object' or x.value-array['typeId','raw','capacity','beds','kind','wing','amenities']<>'{}'::jsonb
   or x.key is distinct from x.value->>'typeId'
   or not exists(select from hotel_private.room_types t where t.company_id=c and t.property_id=p and t.id=x.key::uuid and t.active)
   or jsonb_typeof(x.value->'raw') is distinct from 'string' or length(x.value->>'raw')>12000
   or jsonb_typeof(x.value->'wing') is distinct from 'string' or length(x.value->>'wing')>64
   or jsonb_typeof(x.value->'amenities') is distinct from 'string' or length(x.value->>'amenities')>500
   or coalesce(x.value->>'kind','') not in ('room','suite','apartment','chalet')
   or jsonb_typeof(x.value->'capacity') is distinct from 'number' or coalesce(x.value->>'capacity','')!~'^[0-9]{1,4}$'
   or jsonb_typeof(x.value->'beds') is distinct from 'number' or coalesce(x.value->>'beds','')!~'^[0-9]{1,4}$'
   or (x.value->>'capacity')::int>1000 or (x.value->>'beds')::int>1000 then raise invalid_parameter_value;end if;
 end loop;
 if expected<>coalesce(current_draft.revision,0) then
  -- A lost response may be retried without generating another revision.
  if expected+1=current_draft.revision and payload_in=current_draft.payload then
   return jsonb_build_object('revision',current_draft.revision,'draft',current_draft.payload);
  end if;
  return jsonb_build_object('revision',coalesce(current_draft.revision,0),'draft',coalesce(current_draft.payload,'{}'::jsonb),'conflict',true);
 end if;
 insert into hotel_private.builder_floor_drafts(company_id,property_id,building_id,floor_label,actor,payload)
  values(c,p,bid,f,u,payload_in) on conflict(company_id,property_id,building_id,floor_label,actor)
  do update set payload=excluded.payload,revision=builder_floor_drafts.revision+1,updated_at=now()
  returning * into current_draft;
 return jsonb_build_object('revision',current_draft.revision,'draft',current_draft.payload);
end $$;
create or replace function public.hotel_room_desk(c uuid,p uuid,d jsonb) returns jsonb language sql security invoker set search_path='' as $$select hotel_private.room_desk(c,p,d)$$;
revoke all on function hotel_private.room_desk(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function hotel_private.room_desk(uuid,uuid,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;

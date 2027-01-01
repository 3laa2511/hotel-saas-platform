-- Public marketing areas only. No guest positions, arrival events or device identifiers.
create table hotel_private.offer_zones(
 property_id uuid primary key references public.hotel_properties(id),
 revision int not null check(revision>0),
 zones jsonb not null check(jsonb_typeof(zones)='array' and jsonb_array_length(zones)<=3),
 changed_by uuid not null, changed_at timestamptz not null default now()
);
alter table hotel_private.offer_zones enable row level security;
revoke all on hotel_private.offer_zones from public,anon,authenticated,service_role;

alter function public.hotel_market_manage(uuid,uuid,jsonb) rename to hotel_market_manage_149;
revoke all on function public.hotel_market_manage_149(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
create function public.hotel_market_manage(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb; current_rev int; zone jsonb;
begin
 -- The original authenticated manager check and per-property lock run for every operation.
 result:=public.hotel_market_manage_149(c,p,case when d->>'op'='zones' then '{"op":"read"}'::jsonb else d end);
 select coalesce((select revision from hotel_private.offer_zones where property_id=p),0) into current_rev;
 if d->>'op'='zones' then
  if (d->>'revision')::int is distinct from current_rev or jsonb_typeof(d->'zones') is distinct from 'array' or jsonb_array_length(d->'zones')>3 then raise invalid_parameter_value;end if;
  for zone in select value from jsonb_array_elements(d->'zones') loop
   if jsonb_typeof(zone) is distinct from 'object' or zone-array['name','lat','lng','km']<>'{}'::jsonb
    or jsonb_typeof(zone->'name') is distinct from 'string' or length(btrim(zone->>'name')) not between 1 and 60 or zone->>'name' ~ '[[:cntrl:]]'
    or jsonb_typeof(zone->'lat') is distinct from 'number' or (zone->>'lat')::numeric not between -90 and 90
    or jsonb_typeof(zone->'lng') is distinct from 'number' or (zone->>'lng')::numeric not between -180 and 180
    or jsonb_typeof(zone->'km') is distinct from 'number' or (zone->>'km')::numeric not between 1 and 150
    then raise invalid_parameter_value;end if;
  end loop;
  insert into hotel_private.offer_zones(property_id,revision,zones,changed_by) values(p,current_rev+1,d->'zones',auth.uid())
  on conflict(property_id) do update set revision=excluded.revision,zones=excluded.zones,changed_by=excluded.changed_by,changed_at=now();
  current_rev:=current_rev+1;
 end if;
 return result||jsonb_build_object('zoneRevision',current_rev,'zones',coalesce((select zones from hotel_private.offer_zones where property_id=p),'[]'::jsonb));
end $$;
revoke all on function public.hotel_market_manage(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.hotel_market_manage(uuid,uuid,jsonb) to authenticated;
create or replace function public.hotel_market() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(h||jsonb_build_object('zones',coalesce((select z.zones from hotel_private.offer_zones z where z.property_id=(h->>'propertyId')::uuid),'[]'::jsonb),'description',s.description,'facilities',s.facilities,'images',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'caption',i.caption) order by i.created_at,i.id) from hotel_private.hotel_images i where i.property_id=(h->>'propertyId')::uuid),'[]')) order by ord),'[]')
 from jsonb_array_elements(public.hotel_market_148()) with ordinality a(h,ord) left join hotel_private.hotel_showcase s on s.property_id=(h->>'propertyId')::uuid
$$;

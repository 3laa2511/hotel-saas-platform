begin;
-- Preserve all existing keys. Only classify explicit standalone creations with a single property.
create table hotel_private.independent_hotels(
 company_id uuid primary key,property_id uuid not null unique,
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
alter table hotel_private.independent_hotels enable row level security;
revoke all on hotel_private.independent_hotels from public,anon,authenticated,service_role;
insert into hotel_private.independent_hotels
 select distinct h.company_id,h.id from public.hotel_properties h
 join hotel_private.platform_events e on e.company_id=h.company_id and e.property_id=h.id and e.command='setupStandalone'
 where not exists(select from public.hotel_properties b where b.company_id=h.company_id and b.id<>h.id);

create function hotel_private.prevent_extra_branch() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.hotel_companies where id=new.company_id for update;
 if exists(select from hotel_private.independent_hotels where company_id=new.company_id and property_id<>new.id)
 then raise exception 'independent_hotel' using errcode='23514';end if;
 return new;
end $$;
revoke all on function hotel_private.prevent_extra_branch() from public,anon,authenticated,service_role;
create trigger independent_boundary before insert or update of company_id,id on public.hotel_properties
 for each row execute function hotel_private.prevent_extra_branch();

alter function hotel_private.platform_setup(jsonb) rename to platform_setup_v125;
alter function hotel_private.platform_directory(jsonb) rename to platform_directory_v104;
revoke all on function hotel_private.platform_setup_v125(jsonb),hotel_private.platform_directory_v104(jsonb) from public,anon,authenticated,service_role;
create function hotel_private.platform_setup(payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb:=hotel_private.platform_setup_v125(payload);
begin
 if payload->>'action'='setupStandalone' then
  insert into hotel_private.independent_hotels values((result->>'companyId')::uuid,(result->>'propertyId')::uuid);
 elsif payload->>'action'='setupOptions' then
  return jsonb_build_object('companies',coalesce((select jsonb_agg(c.item order by c.ord)
   from jsonb_array_elements(result->'companies') with ordinality c(item,ord)
   where not exists(select from hotel_private.independent_hotels i where i.company_id=(c.item->>'id')::uuid)),'[]'::jsonb));
 end if;
 return result;
end $$;
create function hotel_private.platform_directory(payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb:=hotel_private.platform_directory_v104(payload);
begin
 if payload->>'action'='platformList' then
  return jsonb_build_object('companies',coalesce((select jsonb_agg(c.item||jsonb_build_object('independent',i.company_id is not null) order by c.ord)
   from jsonb_array_elements(result->'companies') with ordinality c(item,ord)
   left join hotel_private.independent_hotels i on i.company_id=(c.item->>'id')::uuid),'[]'::jsonb));
 end if;
 return result;
end $$;
revoke all on function hotel_private.platform_setup(jsonb),hotel_private.platform_directory(jsonb) from public,anon,service_role;
grant execute on function hotel_private.platform_setup(jsonb),hotel_private.platform_directory(jsonb) to authenticated;
commit;

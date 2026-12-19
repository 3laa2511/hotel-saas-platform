-- Provision platform operators out of band only, after verifying their Auth UUID.
begin;
create table hotel_private.platform_events(
 id bigint generated always as identity primary key,
 actor uuid not null, occurred_at timestamptz not null default clock_timestamp(),
 command text not null, company_id uuid not null, property_id uuid,
 assigned_to uuid, prior_active boolean, new_active boolean not null, reason text not null
);
revoke all on hotel_private.platform_events from public,anon,authenticated;
alter table hotel_private.platform_events enable row level security;

create function hotel_private.platform_directory(payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 actor_id uuid:=auth.uid(); op text:=payload->>'action';
 c uuid; p uuid; target_id uuid; previous boolean; enabled boolean:=true;
 label text:=btrim(payload->>'name'); ref text:=lower(btrim(payload->>'code'));
 why text:=btrim(payload->>'reason');
begin
 if not hotel_private.current_session_exists() or not exists(
  select 1 from public.hotel_platform_grants where user_id=actor_id and role='platformSuperAdmin' and revoked_at is null and starts_at<=now() and (ends_at is null or ends_at>now()) for share
 ) then raise insufficient_privilege; end if;
 if op='platformList' then
  return jsonb_build_object('companies',coalesce((select jsonb_agg(jsonb_build_object(
   'id',co.id,'name',co.name,'code',co.slug,'active',co.active,
   'hotels',coalesce((select jsonb_agg(jsonb_build_object('id',h.id,'name',h.name,'code',h.code,'active',h.active)
    order by h.code) from public.hotel_properties h where h.company_id=co.id),'[]'::jsonb))
   order by co.slug) from public.hotel_companies co),'[]'::jsonb));
 end if;
 if coalesce(length(why),0) not between 3 and 500 then raise invalid_parameter_value; end if;
 if op in ('platformCompany','platformHotel') then
  if coalesce(length(label),0) not between 1 and 200 or coalesce(ref,'') !~ '^[a-z0-9][a-z0-9-]{1,31}$'
   then raise invalid_parameter_value; end if;
  select id into strict target_id from auth.users where lower(email)=lower(btrim(payload->>'email'))
   and email_confirmed_at is not null and deleted_at is null and not is_anonymous
   and (banned_until is null or banned_until<=now()) for share;
  if target_id=actor_id then raise insufficient_privilege; end if;
  if op='platformCompany' then
   insert into public.hotel_companies(slug,name) values(ref,label) returning id into c;
   insert into public.hotel_memberships(company_id,user_id) values(c,target_id);
   insert into public.hotel_company_grants(company_id,user_id,role) values(c,target_id,'companyOwner');
  else
   select id into strict c from public.hotel_companies where id=(payload->>'companyId')::uuid and active for update;
   if not exists(select from pg_catalog.pg_timezone_names where name=payload->>'zone')
    or exists(select from public.hotel_properties where company_id=c and lower(code)=ref)
    then raise invalid_parameter_value; end if;
   insert into public.hotel_properties(company_id,code,name,currency,time_zone)
    values(c,ref,label,payload->>'currency',payload->>'zone') returning id into p;
   insert into public.hotel_memberships(company_id,user_id) values(c,target_id) on conflict do nothing;
   if not exists(select from public.hotel_memberships where company_id=c and user_id=target_id and active for share)
    then raise insufficient_privilege; end if;
   insert into public.hotel_property_grants(company_id,property_id,user_id,role) values(c,p,target_id,'propertyManager');
   insert into public.hotel_departments(company_id,property_id,code,name)
    select c,p,k,v from (values ('frontOffice','Front office'),('housekeeping','Housekeeping'),
    ('maintenance','Maintenance'),('foodBeverage','Food & beverage'),('guestRelations','Guest relations')) d(k,v);
  end if;
 elsif op='platformStatus' and jsonb_typeof(payload->'active')='boolean' then
  enabled:=(payload->>'active')::boolean;
  c:=(payload->>'companyId')::uuid;
  if payload ? 'propertyId' then
   p:=(payload->>'propertyId')::uuid;
   perform 1 from public.hotel_companies where id=c and active for update;
   if not found then raise insufficient_privilege; end if;
   update public.hotel_properties set active=enabled where company_id=c and id=p and active<>enabled;
  else
   update public.hotel_companies set active=enabled where id=c and active<>enabled;
  end if;
  if not found then raise serialization_failure; end if;
  previous:=not enabled;
 else raise invalid_parameter_value; end if;
 insert into hotel_private.platform_events(actor,command,company_id,property_id,assigned_to,prior_active,new_active,reason)
 values(actor_id,op,c,p,target_id,previous,enabled,why);
 return jsonb_build_object('ok',true);
end $$;
create function public.hotel_platform_directory(payload jsonb) returns jsonb
language sql security invoker set search_path='' as $$select hotel_private.platform_directory(payload)$$;
revoke all on function hotel_private.platform_directory(jsonb),public.hotel_platform_directory(jsonb) from public,anon,authenticated;
grant execute on function hotel_private.platform_directory(jsonb),public.hotel_platform_directory(jsonb) to authenticated;
commit;

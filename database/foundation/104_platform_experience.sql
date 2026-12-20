begin;
create table hotel_private.property_experience(
 company_id uuid not null,property_id uuid not null,
 brand_name text not null check(length(btrim(brand_name)) between 1 and 100),
 accent text not null default '#2563eb' check(accent ~ '^#[0-9a-fA-F]{6}$'),
 online_booking boolean not null default true,guest_orders boolean not null default true,
 primary key(company_id,property_id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
alter table hotel_private.property_experience enable row level security;
revoke all on hotel_private.property_experience from public,anon,authenticated;

-- Public information for active properties only; no personal or operational data.
create function hotel_invite_private.portal_info(c uuid,p uuid) returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object('name',coalesce(e.brand_name,h.name),'accent',coalesce(e.accent,'#2563eb'),
 'onlineBooking',coalesce(e.online_booking,true),'guestOrders',coalesce(e.guest_orders,true))
 from public.hotel_properties h join public.hotel_companies co on co.id=h.company_id and co.active
 left join hotel_private.property_experience e on e.company_id=h.company_id and e.property_id=h.id
 where h.id=p and h.company_id=c and h.active
$$;
revoke all on function hotel_invite_private.portal_info(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_invite_private.portal_info(uuid,uuid) to anon;
create function public.hotel_portal_info(c uuid,p uuid) returns jsonb
language sql stable security invoker set search_path='' as $$ select hotel_invite_private.portal_info(c,p) $$;
revoke all on function public.hotel_portal_info(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_portal_info(uuid,uuid) to anon;

-- Enforcement at the database write boundary. Historical orders remain payable/readable.
create function hotel_private.guard_web_feature() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select from hotel_private.property_experience e where e.company_id=new.company_id and e.property_id=new.property_id and not e.online_booking)
 then raise exception 'online_booking_disabled' using errcode='22023'; end if;
 return new;
end $$;
create trigger guard_web_feature before insert on hotel_private.web_requests for each row execute function hotel_private.guard_web_feature();
create function hotel_private.guard_guest_feature() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.kind='cafe' and exists(select from hotel_private.reservation_stays s join hotel_private.property_experience e on e.company_id=s.company_id and e.property_id=s.property_id where s.reservation_id=new.res and not e.guest_orders)
 then raise exception 'cafe_orders_disabled' using errcode='22023'; end if;
 return new;
end $$;
create trigger guard_guest_feature before insert on hotel_private.guest_tickets for each row execute function hotel_private.guard_guest_feature();
revoke all on function hotel_private.guard_web_feature(),hotel_private.guard_guest_feature() from public,anon,authenticated;
create or replace function hotel_private.platform_directory(payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 actor_id uuid:=auth.uid(); op text:=payload->>'action';
 c uuid; p uuid; target_id uuid; previous boolean; enabled boolean:=true;
 label text:=btrim(payload->>'name'); ref text:=lower(btrim(payload->>'code'));
 why text:=btrim(payload->>'reason'); role_name text;
begin
 if not hotel_private.current_session_exists() or not exists(
  select 1 from public.hotel_platform_grants where user_id=actor_id and role='platformSuperAdmin' and revoked_at is null and starts_at<=now() and (ends_at is null or ends_at>now()) for share
 ) then raise insufficient_privilege; end if;
 if op='platformList' then
  return jsonb_build_object('companies',coalesce((select jsonb_agg(jsonb_build_object(
   'id',co.id,'name',co.name,'code',co.slug,'active',co.active,
   'managers',coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'email',a.email) order by a.email)
    from public.hotel_company_grants g join auth.users a on a.id=g.user_id join public.hotel_memberships m on m.company_id=g.company_id and m.user_id=g.user_id
    where g.company_id=co.id and g.role='companyOwner' and m.active and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())),'[]'::jsonb),
   'hotels',coalesce((select jsonb_agg(jsonb_build_object('id',h.id,'name',h.name,'code',h.code,'active',h.active,
    'brand',coalesce((select e.brand_name from hotel_private.property_experience e where e.company_id=co.id and e.property_id=h.id),h.name),
    'accent',coalesce((select e.accent from hotel_private.property_experience e where e.company_id=co.id and e.property_id=h.id),'#2563eb'),
    'onlineBooking',coalesce((select e.online_booking from hotel_private.property_experience e where e.company_id=co.id and e.property_id=h.id),true),
    'guestOrders',coalesce((select e.guest_orders from hotel_private.property_experience e where e.company_id=co.id and e.property_id=h.id),true),
    'rooms',(select count(*) from hotel_private.rooms r where r.company_id=co.id and r.property_id=h.id),
    'inHouse',(select count(*) from hotel_private.reservation_stays s where s.company_id=co.id and s.property_id=h.id and s.checked_out_at is null),
    'arrivals',(select count(*) from hotel_private.reservations r join hotel_private.room_allocations n on n.id=r.allocation_id where r.company_id=co.id and r.property_id=h.id and r.status='confirmed' and n.arrival=(now() at time zone h.time_zone)::date and not exists(select from hotel_private.reservation_stays s where s.reservation_id=r.id)),
    'pending',(select count(*) from hotel_private.web_requests w where w.company_id=co.id and w.property_id=h.id and w.decision='pending' and w.arrival>=(now() at time zone h.time_zone)::date),
    'managers',coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'email',a.email) order by a.email)
    from public.hotel_property_grants g join auth.users a on a.id=g.user_id join public.hotel_memberships m on m.company_id=g.company_id and m.user_id=g.user_id
    where g.company_id=co.id and g.property_id=h.id and g.role='propertyManager' and m.active and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())),'[]'::jsonb))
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
 elsif op='platformExperience' then
  c:=(payload->>'companyId')::uuid;p:=(payload->>'propertyId')::uuid;
  perform 1 from public.hotel_properties where company_id=c and id=p for update;
  if not found then raise invalid_parameter_value;end if;
  insert into hotel_private.property_experience(company_id,property_id,brand_name,accent,online_booking,guest_orders)
   values(c,p,btrim(payload->>'brand'),payload->>'accent',(payload->>'onlineBooking')::boolean,(payload->>'guestOrders')::boolean)
   on conflict(company_id,property_id) do update set brand_name=excluded.brand_name,accent=excluded.accent,online_booking=excluded.online_booking,guest_orders=excluded.guest_orders;
 elsif op in ('platformGrant','platformRevoke') then
  c:=(payload->>'companyId')::uuid;p:=(payload->>'propertyId')::uuid;
  perform 1 from public.hotel_companies where id=c for update;
  if not found then raise invalid_parameter_value;end if;
  if p is not null then
   perform 1 from public.hotel_properties where company_id=c and id=p for update;
   if not found then raise invalid_parameter_value;end if;
  end if;
  role_name:=case when p is null then 'companyOwner' else 'propertyManager' end;
  if op='platformGrant' then
   select id into strict target_id from auth.users where lower(email)=lower(btrim(payload->>'email')) and email_confirmed_at is not null and deleted_at is null and not is_anonymous and (banned_until is null or banned_until<=now());
   if target_id=actor_id then raise insufficient_privilege;end if;
   insert into public.hotel_memberships(company_id,user_id) values(c,target_id) on conflict do nothing;
   if not exists(select from public.hotel_memberships where company_id=c and user_id=target_id and active) then raise insufficient_privilege;end if;
   if p is null then
    insert into public.hotel_company_grants(company_id,user_id,role) values(c,target_id,role_name)
    on conflict(company_id,user_id,role) do update set starts_at=now(),ends_at=null,revoked_at=null;
   else
    insert into public.hotel_property_grants(company_id,property_id,user_id,role) values(c,p,target_id,role_name)
    on conflict(company_id,property_id,user_id,role) do update set starts_at=now(),ends_at=null,revoked_at=null;
   end if;
  else
   enabled:=false;
   target_id:=(payload->>'userId')::uuid;
   if p is null then
    if not exists(select from public.hotel_company_grants g join public.hotel_memberships m on m.company_id=g.company_id and m.user_id=g.user_id join auth.users a on a.id=g.user_id
     where g.company_id=c and g.role=role_name and g.user_id<>target_id and m.active and a.email_confirmed_at is not null and a.deleted_at is null and (a.banned_until is null or a.banned_until<=now()) and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())) then raise invalid_parameter_value;end if;
    update public.hotel_company_grants set revoked_at=now() where company_id=c and user_id=target_id and role=role_name and revoked_at is null;
   else
    if not exists(select from public.hotel_property_grants g join public.hotel_memberships m on m.company_id=g.company_id and m.user_id=g.user_id join auth.users a on a.id=g.user_id
     where g.company_id=c and g.property_id=p and g.role=role_name and g.user_id<>target_id and m.active and a.email_confirmed_at is not null and a.deleted_at is null and (a.banned_until is null or a.banned_until<=now()) and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())) then raise invalid_parameter_value;end if;
    update public.hotel_property_grants set revoked_at=now() where company_id=c and property_id=p and user_id=target_id and role=role_name and revoked_at is null;
   end if;
   if not found then raise invalid_parameter_value;end if;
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
commit;

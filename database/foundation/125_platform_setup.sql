begin;
-- Only a verified, centrally signed-in platform administrator can start a new portfolio.
-- Existing tenants and the separate delegated-admin grant workflow remain untouched.
create function hotel_private.platform_setup(payload jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 actor_id uuid:=auth.uid(); op text:=payload->>'action';
 label text:=btrim(payload->>'name'); ref text:=lower(btrim(payload->>'code'));
 c uuid; p uuid; eligible uuid[];
begin
 if not hotel_private.current_session_exists() or exists(
  select from hotel_private.login_branches b where b.sid=(auth.jwt()->>'session_id')::uuid
 ) or not exists(
  select from public.hotel_platform_grants g join auth.users u on u.id=g.user_id
  where g.user_id=actor_id and g.role='platformSuperAdmin' and g.revoked_at is null
  and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())
  and u.email_confirmed_at is not null and u.deleted_at is null and not u.is_anonymous
  and (u.banned_until is null or u.banned_until<=now()) for share of g
 ) then raise insufficient_privilege; end if;
 select coalesce(array_agg(g.company_id),'{}') into eligible
 from public.hotel_company_grants g join public.hotel_memberships m using(company_id,user_id)
 join public.hotel_companies co on co.id=g.company_id
 where m.active and co.active and g.user_id=actor_id and g.role='companyOwner'
 and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())
 and exists(select from hotel_private.platform_events e where e.company_id=g.company_id
  and e.command='setupCompany' and e.actor=actor_id and e.assigned_to=actor_id)
;
 if op='setupOptions' then
  return jsonb_build_object('companies',coalesce((select jsonb_agg(jsonb_build_object('id',id,'name',name,'code',slug) order by name,slug)
   from public.hotel_companies where id=any(eligible)),'[]'::jsonb));
 end if;
 if op is null or op not in ('setupCompany','setupHotel','setupStandalone')
 or coalesce(length(label),0) not between 1 and 200 or coalesce(ref,'') !~ '^[a-z0-9][a-z0-9-]{1,31}$'
 or (payload - array['action','name','code','currency','zone','companyId']) <> '{}'::jsonb
 or (op='setupHotel')<>(payload ? 'companyId') then raise invalid_parameter_value;end if;
 if op<>'setupCompany' and (coalesce(payload->>'currency','') !~ '^[A-Z]{3}$'
 or not exists(select from pg_catalog.pg_timezone_names where name=payload->>'zone')) then raise invalid_parameter_value;end if;
 if op='setupHotel' then
  c:=(payload->>'companyId')::uuid;
  if c is null or not(c=any(eligible)) then raise insufficient_privilege;end if;
  perform 1 from public.hotel_companies co join public.hotel_memberships m on m.company_id=co.id
   join public.hotel_company_grants g using(company_id,user_id)
   where co.id=c and co.active and m.active and g.user_id=actor_id and g.role='companyOwner'
   and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())
   for update of co for share of m,g;
  if not found then raise insufficient_privilege;end if;
 else
  insert into public.hotel_companies(slug,name) values(ref,label) returning id into c;
  insert into public.hotel_memberships(company_id,user_id) values(c,actor_id);
  insert into public.hotel_company_grants(company_id,user_id,role) values(c,actor_id,'companyOwner');
  insert into hotel_private.platform_events(actor,command,company_id,assigned_to,new_active,reason)
  values(actor_id,'setupCompany',c,actor_id,true,'Administrator created own company');
 end if;
 if op<>'setupCompany' then
  if exists(select from public.hotel_properties where company_id=c and lower(code)=ref) then raise unique_violation; end if;
  insert into public.hotel_properties(company_id,code,name,currency,time_zone)
  values(c,ref,label,payload->>'currency',payload->>'zone') returning id into p;
  insert into public.hotel_property_grants(company_id,property_id,user_id,role) values(c,p,actor_id,'propertyManager');
  insert into public.hotel_departments(company_id,property_id,code,name)
  select c,p,k,v from (values ('frontOffice','Front office'),('housekeeping','Housekeeping'),
    ('maintenance','Maintenance'),('foodBeverage','Food & beverage'),('guestRelations','Guest relations')) d(k,v);
  insert into hotel_private.platform_events(actor,command,company_id,property_id,assigned_to,new_active,reason)
  values(actor_id,op,c,p,actor_id,true,'Administrator created own property');
 end if;
 return jsonb_build_object('companyId',c,'propertyId',p);
end $$;
create function public.hotel_platform_setup(payload jsonb) returns jsonb
language sql security invoker set search_path='' as $$ select hotel_private.platform_setup(payload) $$;
revoke all on function hotel_private.platform_setup(jsonb),public.hotel_platform_setup(jsonb) from public,anon,authenticated,service_role;
grant execute on function hotel_private.platform_setup(jsonb),public.hotel_platform_setup(jsonb) to authenticated;
commit;

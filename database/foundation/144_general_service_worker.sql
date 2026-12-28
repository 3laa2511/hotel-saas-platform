begin;
-- A general hotel worker has self-service and room-delivery rights only.
create or replace function hotel_private.provision_staff_account(
 p_actor uuid,p_user uuid,p_username text,p_company uuid,p_property uuid,p_department_code text,p_role text,p_display_name text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare d uuid; user_email text;
begin
 if p_actor is null or p_user is null or p_actor=p_user or p_username !~ '^[a-zA-Z0-9][a-zA-Z0-9._-]{2,31}$' or length(btrim(p_display_name)) not between 1 and 120 or p_role not in ('frontDesk','housekeeping','foodBeverageStaff','guestRelations','maintenance','employee') or p_department_code not in ('frontOffice','housekeeping','foodBeverage','guestRelations','maintenance','general') then raise invalid_parameter_value; end if;
 if not exists(select 1 from public.hotel_memberships m join public.hotel_companies co on co.id=m.company_id and co.active join public.hotel_properties h on h.company_id=co.id and h.id=p_property and h.active where m.company_id=p_company and m.user_id=p_actor and m.active and (exists(select 1 from public.hotel_company_grants g where g.company_id=p_company and g.user_id=p_actor and g.role in ('companyOwner','headOfficeAdmin','hrManager') and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())) or exists(select 1 from public.hotel_property_grants g where g.company_id=p_company and g.property_id=p_property and g.user_id=p_actor and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())))) then raise insufficient_privilege; end if;
 select email into strict user_email from auth.users where id=p_user and email_confirmed_at is not null and deleted_at is null and not is_anonymous and lower(email)=lower(p_username||'@staff.hotel-saas.invalid');
 if p_role='employee' and p_department_code='general' then
  d:=null;
 elsif p_role='employee' or p_department_code='general' then raise invalid_parameter_value;
 else
 select id into strict d from public.hotel_departments where company_id=p_company and property_id=p_property and code=p_department_code and active and (public.hotel_department_role_matches(code,p_role) or (code='maintenance' and p_role='maintenance'));
 end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||p_user::text,0));
 insert into public.hotel_memberships(company_id,user_id) values(p_company,p_user) on conflict do nothing;
 if not exists(select 1 from public.hotel_memberships where company_id=p_company and user_id=p_user and active) then raise insufficient_privilege; end if;
 if p_role in ('maintenance','employee') then
  insert into public.hotel_limited_grants(company_id,property_id,user_id,role,subject_id) values(p_company,p_property,p_user,p_role,p_user);
 else
  insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values(p_company,p_property,d,p_user,p_role);
 end if;
 insert into hotel_private.operational_staff_labels(company_id,property_id,user_id,display_name,registered_by) values(p_company,p_property,p_user,btrim(p_display_name),p_actor);
 insert into hotel_private.identity_provision_events(actor_id,subject_id,action,company_id,property_id,username) values(p_actor,p_user,'staff_created',p_company,p_property,lower(p_username));
 return jsonb_build_object('userId',p_user,'username',lower(p_username),'propertyId',p_property,'departmentId',d,'role',p_role);
end $$;
create or replace function hotel_private.room_service_eligible(c uuid,p uuid,u uuid,k text)
returns boolean language sql stable security invoker set search_path='' as $$
 select hotel_private.workforce_grant_eligible(c,p,u) and case k
 when 'cleaning' then hotel_private.eligible_cleaner(c,p,u)
 when 'repair' then exists(select from public.hotel_limited_grants g
 where g.company_id=c and g.property_id=p and g.user_id=u and g.subject_id=u and g.role='maintenance'
 and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
 when 'delivery' then hotel_private.eligible_cleaner(c,p,u) or exists(
 select from public.hotel_limited_grants lg where lg.company_id=c and lg.property_id=p and lg.user_id=u and lg.subject_id=u and lg.role='employee'
 and lg.revoked_at is null and lg.starts_at<=now() and (lg.ends_at is null or lg.ends_at>now())) or exists(
 select from public.hotel_department_grants g join public.hotel_departments d on d.company_id=g.company_id and d.property_id=g.property_id and d.id=g.department_id
 where g.company_id=c and g.property_id=p and g.user_id=u and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) and d.active
 and d.code in ('frontOffice','guestRelations','foodBeverage') and public.hotel_department_role_matches(d.code,g.role))
 when 'other' then true else false end
$$;
notify pgrst,'reload schema';
commit;

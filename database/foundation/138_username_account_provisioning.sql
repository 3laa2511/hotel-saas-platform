begin;

create table if not exists hotel_private.identity_provision_events (
  id bigint generated always as identity primary key,
  actor_id uuid not null,
  subject_id uuid not null,
  action text not null check (action in ('owner_created','staff_created')),
  company_id uuid not null,
  property_id uuid not null,
  username text not null,
  occurred_at timestamptz not null default clock_timestamp()
);
alter table hotel_private.identity_provision_events enable row level security;
revoke all on hotel_private.identity_provision_events from public, anon, authenticated;

create or replace function hotel_private.provision_owner_account(
  p_actor uuid, p_user uuid, p_username text, p_company_slug text, p_company_name text,
  p_property_code text, p_property_name text, p_currency text, p_time_zone text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare c uuid; p uuid; user_email text;
begin
  if p_actor is null or p_user is null or not exists(
    select 1 from public.hotel_platform_grants g where g.user_id=p_actor
      and g.role='platformSuperAdmin' and g.revoked_at is null and g.starts_at<=now()
      and (g.ends_at is null or g.ends_at>now())
  ) then raise insufficient_privilege; end if;
  if p_username !~ '^[a-zA-Z0-9][a-zA-Z0-9._-]{2,31}$'
    or p_company_slug !~ '^[a-z0-9][a-z0-9-]{1,62}$'
    or p_property_code !~ '^[A-Za-z0-9][A-Za-z0-9_-]{1,31}$'
    or length(btrim(p_company_name)) not between 1 and 200
    or length(btrim(p_property_name)) not between 1 and 200
    or p_currency !~ '^[A-Z]{3}$'
    or not exists(select 1 from pg_catalog.pg_timezone_names where name=p_time_zone)
    then raise invalid_parameter_value; end if;
  select email into strict user_email from auth.users where id=p_user and email_confirmed_at is not null
    and deleted_at is null and not is_anonymous and lower(email)=lower(p_username||'@staff.hotel-saas.invalid');
  insert into public.hotel_companies(slug,name) values(lower(p_company_slug),btrim(p_company_name)) returning id into c;
  insert into public.hotel_properties(company_id,code,name,currency,time_zone)
    values(c,upper(p_property_code),btrim(p_property_name),p_currency,p_time_zone) returning id into p;
  insert into public.hotel_memberships(company_id,user_id) values(c,p_user);
  insert into public.hotel_company_grants(company_id,user_id,role) values(c,p_user,'companyOwner');
  insert into public.hotel_property_grants(company_id,property_id,user_id,role) values(c,p,p_user,'propertyManager');
  insert into public.hotel_departments(company_id,property_id,code,name)
    select c,p,k,v from (values ('frontOffice','Front office'),('housekeeping','Housekeeping'),
      ('maintenance','Maintenance'),('foodBeverage','Food & beverage'),('guestRelations','Guest relations')) d(k,v);
  insert into hotel_private.identity_provision_events(actor_id,subject_id,action,company_id,property_id,username)
    values(p_actor,p_user,'owner_created',c,p,lower(p_username));
  return jsonb_build_object('companyId',c,'propertyId',p,'username',lower(p_username));
end $$;

create or replace function hotel_private.provision_staff_account(
  p_actor uuid, p_user uuid, p_username text, p_company uuid, p_property uuid,
  p_department_code text, p_role text, p_display_name text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare d uuid; user_email text;
begin
  if p_actor is null or p_user is null or p_actor=p_user
    or p_username !~ '^[a-zA-Z0-9][a-zA-Z0-9._-]{2,31}$'
    or length(btrim(p_display_name)) not between 1 and 120
    or p_role not in ('frontDesk','housekeeping','foodBeverageStaff','guestRelations')
    or p_department_code not in ('frontOffice','housekeeping','foodBeverage','guestRelations')
    then raise invalid_parameter_value; end if;
  if not exists(
    select 1 from public.hotel_memberships m
    join public.hotel_companies co on co.id=m.company_id and co.active
    join public.hotel_properties h on h.company_id=co.id and h.id=p_property and h.active
    where m.company_id=p_company and m.user_id=p_actor and m.active
      and (exists(select 1 from public.hotel_company_grants g where g.company_id=p_company
          and g.user_id=p_actor and g.role in ('companyOwner','headOfficeAdmin','hrManager')
          and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
        or exists(select 1 from public.hotel_property_grants g where g.company_id=p_company
          and g.property_id=p_property and g.user_id=p_actor and g.role='propertyManager'
          and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())))
  ) then raise insufficient_privilege; end if;
  select email into strict user_email from auth.users where id=p_user and email_confirmed_at is not null
    and deleted_at is null and not is_anonymous and lower(email)=lower(p_username||'@staff.hotel-saas.invalid');
  select id into strict d from public.hotel_departments where company_id=p_company
    and property_id=p_property and code=p_department_code and active
    and public.hotel_department_role_matches(code,p_role);
  insert into public.hotel_memberships(company_id,user_id) values(p_company,p_user) on conflict do nothing;
  if not exists(select 1 from public.hotel_memberships where company_id=p_company and user_id=p_user and active)
    then raise insufficient_privilege; end if;
  insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role)
    values(p_company,p_property,d,p_user,p_role);
  insert into hotel_private.operational_staff_labels(company_id,property_id,user_id,display_name,registered_by)
    values(p_company,p_property,p_user,btrim(p_display_name),p_actor);
  insert into hotel_private.identity_provision_events(actor_id,subject_id,action,company_id,property_id,username)
    values(p_actor,p_user,'staff_created',p_company,p_property,lower(p_username));
  return jsonb_build_object('userId',p_user,'username',lower(p_username),'propertyId',p_property,'departmentId',d,'role',p_role);
end $$;

create or replace function public.hotel_provision_owner_account(
  p_actor uuid,p_user uuid,p_username text,p_company_slug text,p_company_name text,
  p_property_code text,p_property_name text,p_currency text,p_time_zone text
) returns jsonb language sql security invoker set search_path='' as $$
  select hotel_private.provision_owner_account(p_actor,p_user,p_username,p_company_slug,p_company_name,
    p_property_code,p_property_name,p_currency,p_time_zone)
$$;
create or replace function public.hotel_provision_staff_account(
  p_actor uuid,p_user uuid,p_username text,p_company uuid,p_property uuid,
  p_department_code text,p_role text,p_display_name text
) returns jsonb language sql security invoker set search_path='' as $$
  select hotel_private.provision_staff_account(p_actor,p_user,p_username,p_company,p_property,
    p_department_code,p_role,p_display_name)
$$;

grant usage on schema hotel_private to service_role;
revoke all on function hotel_private.provision_owner_account(uuid,uuid,text,text,text,text,text,text,text),
  hotel_private.provision_staff_account(uuid,uuid,text,uuid,uuid,text,text,text),
  public.hotel_provision_owner_account(uuid,uuid,text,text,text,text,text,text,text),
  public.hotel_provision_staff_account(uuid,uuid,text,uuid,uuid,text,text,text)
  from public,anon,authenticated;
grant execute on function hotel_private.provision_owner_account(uuid,uuid,text,text,text,text,text,text,text),
  hotel_private.provision_staff_account(uuid,uuid,text,uuid,uuid,text,text,text),
  public.hotel_provision_owner_account(uuid,uuid,text,text,text,text,text,text,text),
  public.hotel_provision_staff_account(uuid,uuid,text,uuid,uuid,text,text,text) to service_role;
commit;
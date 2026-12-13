-- B1.2a: group/department access and effective role resolution. No operational write grants.
begin;
create table public.hotel_groups (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null references public.hotel_companies(id),
 name text not null check(length(btrim(name)) between 1 and 200),
 active boolean not null default true,
 unique(company_id,id)
);
create table public.hotel_group_properties (
 company_id uuid not null,
 group_id uuid not null,
 property_id uuid not null,
 primary key(company_id,group_id,property_id),
 foreign key(company_id,group_id) references public.hotel_groups(company_id,id) on delete cascade,
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
create table public.hotel_departments (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null,
 property_id uuid not null,
 code text not null check(code in ('frontOffice','housekeeping','maintenance','foodBeverage','guestRelations')),
 name text not null check(length(btrim(name)) between 1 and 200),
 active boolean not null default true,
 unique(company_id,property_id,id),
 unique(company_id,property_id,code),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
create table public.hotel_group_grants (
 company_id uuid not null,
 group_id uuid not null,
 user_id uuid not null,
 role text not null check(role='operationsDirector'),
 starts_at timestamptz not null default now(),
 ends_at timestamptz,
 revoked_at timestamptz,
 primary key(company_id,group_id,user_id,role),
 foreign key(company_id,group_id) references public.hotel_groups(company_id,id),
 foreign key(company_id,user_id) references public.hotel_memberships(company_id,user_id) on delete cascade,
 check(ends_at is null or ends_at>starts_at)
);
create table public.hotel_department_grants (
 company_id uuid not null,
 property_id uuid not null,
 department_id uuid not null,
 user_id uuid not null,
 role text not null check(role in ('frontDeskManager','frontDesk','housekeepingManager','housekeeping','maintenanceManager','foodBeverageManager','foodBeverageStaff','guestRelations')),
 starts_at timestamptz not null default now(),
 ends_at timestamptz,
 revoked_at timestamptz,
 primary key(company_id,property_id,department_id,user_id,role),
 foreign key(company_id,property_id,department_id) references public.hotel_departments(company_id,property_id,id),
 foreign key(company_id,user_id) references public.hotel_memberships(company_id,user_id) on delete cascade,
 check(ends_at is null or ends_at>starts_at)
);
create index hotel_group_grants_user_idx on public.hotel_group_grants(user_id,company_id,group_id);
create index hotel_department_grants_user_idx on public.hotel_department_grants(user_id,company_id,property_id,department_id);
create index hotel_group_properties_property_idx on public.hotel_group_properties(company_id,property_id);
alter table public.hotel_groups enable row level security;
alter table public.hotel_group_properties enable row level security;
alter table public.hotel_departments enable row level security;
alter table public.hotel_group_grants enable row level security;
alter table public.hotel_department_grants enable row level security;
revoke all on public.hotel_groups,public.hotel_group_properties,public.hotel_departments,public.hotel_group_grants,public.hotel_department_grants from public,anon,authenticated;
grant select on public.hotel_groups,public.hotel_group_properties,public.hotel_departments,public.hotel_group_grants,public.hotel_department_grants to authenticated;
create policy hotel_group_grants_self on public.hotel_group_grants for select to authenticated using(user_id=(select auth.uid()));
create policy hotel_department_grants_self on public.hotel_department_grants for select to authenticated using(user_id=(select auth.uid()));
create policy hotel_groups_read on public.hotel_groups for select to authenticated using(
 active and exists(select 1 from public.hotel_companies c where c.id=hotel_groups.company_id)
 and exists(select 1 from public.hotel_group_grants g where g.company_id=hotel_groups.company_id and g.group_id=hotel_groups.id and g.user_id=(select auth.uid()) and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
);
create policy hotel_group_properties_read on public.hotel_group_properties for select to authenticated using(
 exists(select 1 from public.hotel_groups g where g.company_id=hotel_group_properties.company_id and g.id=hotel_group_properties.group_id)
);
-- Role/department compatibility is checked when reading effective assignments.
create function public.hotel_department_role_matches(department_code text, assigned_role text) returns boolean
language sql immutable security invoker set search_path='' as $$
 select case department_code
 when 'frontOffice' then assigned_role in ('frontDeskManager','frontDesk')
 when 'housekeeping' then assigned_role in ('housekeepingManager','housekeeping')
 when 'maintenance' then assigned_role='maintenanceManager'
 when 'foodBeverage' then assigned_role in ('foodBeverageManager','foodBeverageStaff')
 when 'guestRelations' then assigned_role='guestRelations'
 else false end
$$;
revoke all on function public.hotel_department_role_matches(text,text) from public,anon,authenticated;
grant execute on function public.hotel_department_role_matches(text,text) to authenticated;
create policy hotel_departments_read on public.hotel_departments for select to authenticated using(
 active and exists(select 1 from public.hotel_companies c where c.id=hotel_departments.company_id)
 and exists(select 1 from public.hotel_department_grants g where g.company_id=hotel_departments.company_id and g.property_id=hotel_departments.property_id and g.department_id=hotel_departments.id and g.user_id=(select auth.uid()) and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) and public.hotel_department_role_matches(hotel_departments.code,g.role))
);
-- These additional policies expose property metadata, not operational records.
create policy hotel_properties_group_read on public.hotel_properties for select to authenticated using(
 active and exists(select 1 from public.hotel_group_properties gp where gp.company_id=hotel_properties.company_id and gp.property_id=hotel_properties.id)
);
create policy hotel_properties_department_read on public.hotel_properties for select to authenticated using(
 active and exists(select 1 from public.hotel_departments d where d.company_id=hotel_properties.company_id and d.property_id=hotel_properties.id)
);
-- RLS remains in force. No arbitrary user parameter and no SECURITY DEFINER.
-- The resulting scope must be checked by every future operational policy, not flattened to a property role.
create function public.hotel_effective_property_roles(requested_company uuid, requested_property uuid)
returns table(role text, scope_kind text, scope_id uuid)
language sql stable security invoker set search_path='' as $$
 with allowed_property as (
   select p.id,p.company_id from public.hotel_properties p where p.company_id=requested_company and p.id=requested_property and p.active
 )
 select g.role,'company'::text,g.company_id from public.hotel_company_grants g join allowed_property p on p.company_id=g.company_id
 where g.user_id=(select auth.uid()) and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())
 union
 select g.role,'property'::text,g.property_id from public.hotel_property_grants g join allowed_property p on p.company_id=g.company_id and p.id=g.property_id
 where g.user_id=(select auth.uid()) and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())
 union
 select g.role,'group'::text,g.group_id from public.hotel_group_grants g
 join public.hotel_group_properties gp on gp.company_id=g.company_id and gp.group_id=g.group_id
 join allowed_property p on p.company_id=gp.company_id and p.id=gp.property_id
 where g.user_id=(select auth.uid()) and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())
 union
 select g.role,'department'::text,g.department_id from public.hotel_department_grants g
 join public.hotel_departments d on d.company_id=g.company_id and d.property_id=g.property_id and d.id=g.department_id
 join allowed_property p on p.company_id=g.company_id and p.id=g.property_id
 where g.user_id=(select auth.uid()) and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) and public.hotel_department_role_matches(d.code,g.role)
$$;
revoke all on function public.hotel_effective_property_roles(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_effective_property_roles(uuid,uuid) to authenticated;
commit;

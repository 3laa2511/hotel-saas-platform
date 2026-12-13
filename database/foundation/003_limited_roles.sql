-- B1.2b: limited subject-scoped roles and platform control-plane identity.
-- Does not grant access to stays, employee records, tasks or financial reports.
begin;
create table public.hotel_limited_grants (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null,
 property_id uuid not null,
 user_id uuid not null,
 role text not null check(role in ('maintenance','employee','guest','ownerInvestor')),
 subject_id uuid not null,
 starts_at timestamptz not null default now(),
 ends_at timestamptz,
 revoked_at timestamptz,
 foreign key(company_id,user_id) references public.hotel_memberships(company_id,user_id) on delete cascade,
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 unique(company_id,property_id,user_id,role,subject_id),
 check(ends_at is null or ends_at>starts_at),
 check(
  (role in ('maintenance','employee') and subject_id=user_id)
  or (role='ownerInvestor' and subject_id=property_id)
  or (role='guest' and ends_at is not null)
 )
);
-- Guest subject_id is a provisional stay-scope identifier, not proof of ownership.
-- No guest operational policy may use it before a real stay FK and verified
-- provisioning are implemented. Owner grants are property-specific reporting scopes.
create index hotel_limited_grants_user_idx on public.hotel_limited_grants(user_id,company_id,property_id);
create table public.hotel_platform_grants (
 user_id uuid primary key references auth.users(id) on delete cascade,
 role text not null default 'platformSuperAdmin' check(role='platformSuperAdmin'),
 starts_at timestamptz not null default now(),
 ends_at timestamptz,
 revoked_at timestamptz,
 check(ends_at is null or ends_at>starts_at)
);
alter table public.hotel_limited_grants enable row level security;
alter table public.hotel_platform_grants enable row level security;
revoke all on public.hotel_limited_grants,public.hotel_platform_grants from public,anon,authenticated;
grant select on public.hotel_limited_grants,public.hotel_platform_grants to authenticated;
create policy hotel_limited_grants_self on public.hotel_limited_grants for select to authenticated using(user_id=(select auth.uid()));
create policy hotel_platform_grants_self on public.hotel_platform_grants for select to authenticated using(user_id=(select auth.uid()));
-- Basic property metadata only, for an active membership and currently effective grant.
create policy hotel_properties_limited_read on public.hotel_properties for select to authenticated using(
 active and exists(select 1 from public.hotel_companies c where c.id=hotel_properties.company_id)
 and exists(select 1 from public.hotel_limited_grants g where g.company_id=hotel_properties.company_id and g.property_id=hotel_properties.id and g.user_id=(select auth.uid()) and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
);
-- Deliberately separate from the general property-role resolver.
create function public.hotel_effective_limited_roles(requested_company uuid,requested_property uuid)
returns table(role text,scope_kind text,scope_id uuid)
language sql stable security invoker set search_path='' as $$
 select g.role,
 case when g.role in ('maintenance','employee') then 'self' when g.role='guest' then 'guest' else 'owner' end,
 g.subject_id
 from public.hotel_limited_grants g
 join public.hotel_properties p on p.company_id=g.company_id and p.id=g.property_id
 join public.hotel_companies c on c.id=p.company_id
 where g.company_id=requested_company and g.property_id=requested_property
 and g.user_id=(select auth.uid()) and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())
 and c.active and p.active
$$;
create function public.hotel_has_platform_role()
returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from public.hotel_platform_grants g where g.user_id=(select auth.uid()) and g.role='platformSuperAdmin' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
$$;
revoke all on function public.hotel_effective_limited_roles(uuid,uuid),public.hotel_has_platform_role() from public,anon,authenticated;
grant execute on function public.hotel_effective_limited_roles(uuid,uuid),public.hotel_has_platform_role() to authenticated;
-- Platform role is not a tenant membership or implicit support impersonation.
commit;

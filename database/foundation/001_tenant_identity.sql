-- B1.1: tenant identity foundation; review in isolated PostgreSQL before applying.
-- Requires Supabase Auth (auth.users, auth.uid(), anon/authenticated roles).
begin;
create table public.hotel_companies (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,62}$'),
  name text not null check (length(btrim(name)) between 1 and 200),
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create table public.hotel_properties (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.hotel_companies(id),
  code text not null check (length(btrim(code)) between 1 and 32),
  name text not null check (length(btrim(name)) between 1 and 200),
  currency text not null check (currency ~ '^[A-Z]{3}$'),
  time_zone text not null check (length(btrim(time_zone)) between 1 and 100),
  active boolean not null default true,
  unique (company_id,id),
  unique (company_id,code)
);
create table public.hotel_memberships (
  company_id uuid not null references public.hotel_companies(id),
  user_id uuid not null references auth.users(id) on delete cascade,
  active boolean not null default true,
  primary key (company_id,user_id)
);
create table public.hotel_company_grants (
  company_id uuid not null,
  user_id uuid not null,
  role text not null check (role in ('companyOwner','headOfficeAdmin','financeDirector','hrManager','internalAuditor')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  revoked_at timestamptz,
  primary key(company_id,user_id,role),
  foreign key(company_id,user_id) references public.hotel_memberships(company_id,user_id) on delete cascade,
  check (ends_at is null or ends_at > starts_at)
);
create table public.hotel_property_grants (
  company_id uuid not null,
  property_id uuid not null,
  user_id uuid not null,
  role text not null check (role in ('propertyManager','revenueManager','inventoryManager')),
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  revoked_at timestamptz,
  primary key(company_id,property_id,user_id,role),
  foreign key(company_id,user_id) references public.hotel_memberships(company_id,user_id) on delete cascade,
  foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
  check (ends_at is null or ends_at > starts_at)
);
create index hotel_memberships_user_idx on public.hotel_memberships(user_id,company_id);
create index hotel_company_grants_user_idx on public.hotel_company_grants(user_id,company_id);
create index hotel_property_grants_user_idx on public.hotel_property_grants(user_id,company_id,property_id);
alter table public.hotel_companies enable row level security;
alter table public.hotel_properties enable row level security;
alter table public.hotel_memberships enable row level security;
alter table public.hotel_company_grants enable row level security;
alter table public.hotel_property_grants enable row level security;
-- Explicit grants; no browser-side writes, even by company owners.
revoke all on public.hotel_companies,public.hotel_properties,public.hotel_memberships,public.hotel_company_grants,public.hotel_property_grants from public,anon,authenticated;
grant select on public.hotel_companies,public.hotel_properties,public.hotel_memberships,public.hotel_company_grants,public.hotel_property_grants to authenticated;
create policy hotel_memberships_self on public.hotel_memberships for select to authenticated using (user_id=(select auth.uid()));
create policy hotel_company_grants_self on public.hotel_company_grants for select to authenticated using (user_id=(select auth.uid()));
create policy hotel_property_grants_self on public.hotel_property_grants for select to authenticated using (user_id=(select auth.uid()));
create policy hotel_companies_read on public.hotel_companies for select to authenticated using (
  active and exists(select 1 from public.hotel_memberships m where m.company_id=hotel_companies.id and m.user_id=(select auth.uid()) and m.active)
);
create policy hotel_properties_read on public.hotel_properties for select to authenticated using (
  active and exists(select 1 from public.hotel_companies c where c.id=hotel_properties.company_id and c.active)
  and (
    exists(select 1 from public.hotel_company_grants g where g.company_id=hotel_properties.company_id and g.user_id=(select auth.uid()) and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) and g.revoked_at is null)
    or exists(select 1 from public.hotel_property_grants g where g.company_id=hotel_properties.company_id and g.property_id=hotel_properties.id and g.user_id=(select auth.uid()) and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) and g.revoked_at is null)
  )
);
-- These policies authorize basic company/property metadata only, not operational records.
commit;

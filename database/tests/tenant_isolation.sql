-- Run as the disposable test database owner; all fixture changes roll back.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002'),('00000000-0000-0000-0000-000000000003');
insert into public.hotel_companies(id,slug,name) values
('10000000-0000-0000-0000-000000000001','alpha','Alpha'),('10000000-0000-0000-0000-000000000002','beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001','A1','Alpha 1','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000002','10000000-0000-0000-0000-000000000001','A2','Alpha 2','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000003','10000000-0000-0000-0000-000000000002','B1','Beta 1','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values
('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001'),
('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values
('10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values
('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','financeDirector');
do $$ begin
  begin
    insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000001','20000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000001','propertyManager');
    raise exception 'cross-company grant accepted';
  exception when foreign_key_violation then null; end;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
do $$ begin
  if (select count(*) from public.hotel_companies) <> 1 then raise exception 'company isolation'; end if;
  if (select count(*) from public.hotel_properties) <> 1 or not exists(select 1 from public.hotel_properties where code='A1') then raise exception 'property isolation'; end if;
  if (select count(*) from public.hotel_memberships) <> 1 or (select count(*) from public.hotel_company_grants) <> 0 then raise exception 'membership privacy'; end if;
  begin
    update public.hotel_memberships set active=false;
    raise exception 'direct membership update allowed';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001','companyOwner');
    raise exception 'self escalation allowed';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
do $$ begin
  if (select count(*) from public.hotel_properties) <> 2 then raise exception 'company scope'; end if;
  if exists(select 1 from public.hotel_properties where code='B1') then raise exception 'tenant leak'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000003',true);
do $$ begin
  if exists(select 1 from public.hotel_properties) or exists(select 1 from public.hotel_companies) then raise exception 'unassigned user'; end if;
end $$;
reset role;
update public.hotel_company_grants set revoked_at=now();
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',true);
do $$ begin
  if exists(select 1 from public.hotel_properties) then raise exception 'revoked grant visible'; end if;
end $$;
reset role;
update public.hotel_memberships set active=false where user_id='00000000-0000-0000-0000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
do $$ begin
  if exists(select 1 from public.hotel_properties) or exists(select 1 from public.hotel_companies) then raise exception 'inactive membership visible'; end if;
end $$;
reset role;
set local role anon;
do $$ begin
  begin
    perform count(*) from public.hotel_properties;
    raise exception 'anonymous select allowed';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;

-- Disposable database, run after 001 and 002. Every fixture rolls back.
begin;
insert into auth.users(id) values
('00000000-0000-0000-0000-000000000011'),('00000000-0000-0000-0000-000000000012'),('00000000-0000-0000-0000-000000000013');
insert into public.hotel_companies(id,slug,name) values
('10000000-0000-0000-0000-000000000011','alpha','Alpha'),('10000000-0000-0000-0000-000000000012','beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000011','10000000-0000-0000-0000-000000000011','A1','Alpha 1','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000012','10000000-0000-0000-0000-000000000011','A2','Alpha 2','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000013','10000000-0000-0000-0000-000000000012','B1','Beta 1','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values
('10000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000011'),
('10000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000012'),
('10000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000013');
insert into public.hotel_groups(id,company_id,name) values
('30000000-0000-0000-0000-000000000011','10000000-0000-0000-0000-000000000011','Regional'),
('30000000-0000-0000-0000-000000000012','10000000-0000-0000-0000-000000000012','Foreign');
insert into public.hotel_group_properties(company_id,group_id,property_id) values
('10000000-0000-0000-0000-000000000011','30000000-0000-0000-0000-000000000011','20000000-0000-0000-0000-000000000011');
insert into public.hotel_departments(id,company_id,property_id,code,name) values
('40000000-0000-0000-0000-000000000011','10000000-0000-0000-0000-000000000011','20000000-0000-0000-0000-000000000011','frontOffice','Front Office'),
('40000000-0000-0000-0000-000000000012','10000000-0000-0000-0000-000000000011','20000000-0000-0000-0000-000000000012','housekeeping','Housekeeping');
insert into public.hotel_group_grants(company_id,group_id,user_id,role) values
('10000000-0000-0000-0000-000000000011','30000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000011','operationsDirector');
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values
('10000000-0000-0000-0000-000000000011','20000000-0000-0000-0000-000000000011','40000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000012','frontDesk'),
('10000000-0000-0000-0000-000000000011','20000000-0000-0000-0000-000000000012','40000000-0000-0000-0000-000000000012','00000000-0000-0000-0000-000000000012','frontDesk');
insert into public.hotel_company_grants(company_id,user_id,role,starts_at) values
('10000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000013','financeDirector',now()+interval '1 day');
insert into public.hotel_company_grants(company_id,user_id,role,starts_at,ends_at) values
('10000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000013','internalAuditor',now()-interval '2 days',now()-interval '1 day');
do $$ begin
 begin
  insert into public.hotel_group_properties(company_id,group_id,property_id) values
  ('10000000-0000-0000-0000-000000000011','30000000-0000-0000-0000-000000000011','20000000-0000-0000-0000-000000000013');
  raise exception 'cross-tenant group link allowed';
 exception when foreign_key_violation then null; end;
 begin
  insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values
  ('10000000-0000-0000-0000-000000000011','20000000-0000-0000-0000-000000000012','40000000-0000-0000-0000-000000000011','00000000-0000-0000-0000-000000000012','frontDesk');
  raise exception 'cross-property department grant allowed';
 exception when foreign_key_violation then null; end;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000011',true);
do $$ begin
 if (select count(*) from public.hotel_properties)<>1 or (select count(*) from public.hotel_groups)<>1 then raise exception 'group visibility'; end if;
 if not exists(select 1 from public.hotel_effective_property_roles('10000000-0000-0000-0000-000000000011','20000000-0000-0000-0000-000000000011') r where r.role='operationsDirector' and r.scope_kind='group' and r.scope_id='30000000-0000-0000-0000-000000000011') then raise exception 'missing group role'; end if;
 if exists(select 1 from public.hotel_effective_property_roles('10000000-0000-0000-0000-000000000011','20000000-0000-0000-0000-000000000012')) then raise exception 'group outside scope'; end if;
 if exists(select 1 from public.hotel_effective_property_roles('10000000-0000-0000-0000-000000000012','20000000-0000-0000-0000-000000000013')) then raise exception 'cross-tenant resolver'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000012',true);
do $$ begin
 if (select count(*) from public.hotel_properties)<>1 or (select count(*) from public.hotel_departments)<>1 then raise exception 'department isolation or mismatched role accepted'; end if;
 if (select count(*) from public.hotel_effective_property_roles('10000000-0000-0000-0000-000000000011','20000000-0000-0000-0000-000000000011') r where r.role='frontDesk' and r.scope_kind='department')<>1 then raise exception 'department scope lost'; end if;
 if exists(select 1 from public.hotel_effective_property_roles('10000000-0000-0000-0000-000000000011','20000000-0000-0000-0000-000000000012')) then raise exception 'invalid department role effective'; end if;
 begin
  update public.hotel_department_grants set role='frontDeskManager';
  raise exception 'self escalation';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000013',true);
do $$ begin
 if exists(select 1 from public.hotel_properties) or exists(select 1 from public.hotel_effective_property_roles('10000000-0000-0000-0000-000000000011','20000000-0000-0000-0000-000000000011')) then raise exception 'future or expired role accepted'; end if;
end $$;
reset role;
update public.hotel_groups set active=false where id='30000000-0000-0000-0000-000000000011';
update public.hotel_department_grants set revoked_at=now() where user_id='00000000-0000-0000-0000-000000000012';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000011',true);
do $$ begin
 if exists(select 1 from public.hotel_properties) or exists(select 1 from public.hotel_effective_property_roles('10000000-0000-0000-0000-000000000011','20000000-0000-0000-0000-000000000011')) then raise exception 'inactive group still effective'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000012',true);
do $$ begin
 if exists(select 1 from public.hotel_properties) or exists(select 1 from public.hotel_effective_property_roles('10000000-0000-0000-0000-000000000011','20000000-0000-0000-0000-000000000011')) then raise exception 'revoked department grant still effective'; end if;
end $$;
reset role;
set local role anon;
do $$ begin
 begin
  perform * from public.hotel_effective_property_roles('10000000-0000-0000-0000-000000000011','20000000-0000-0000-0000-000000000011');
  raise exception 'anonymous resolver allowed';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;

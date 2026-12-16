-- Isolated PostgreSQL only. Tests roll back all fixtures.
begin;
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000041','manager@example.test',now()),
('00000000-0000-0000-0000-000000000042','staff@example.test',now()),
('00000000-0000-0000-0000-000000000043','other@example.test',now()),
('00000000-0000-0000-0000-000000000044','pending@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000041'),
('30000000-0000-0000-0000-000000000042','00000000-0000-0000-0000-000000000042'),
('30000000-0000-0000-0000-000000000043','00000000-0000-0000-0000-000000000043'),
('30000000-0000-0000-0000-000000000044','00000000-0000-0000-0000-000000000044');
insert into public.hotel_companies(id,slug,name) values
('10000000-0000-0000-0000-000000000041','alpha','Alpha'),('10000000-0000-0000-0000-000000000042','beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000041','10000000-0000-0000-0000-000000000041','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000042','10000000-0000-0000-0000-000000000042','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_departments(id,company_id,property_id,code,name) values
('40000000-0000-0000-0000-000000000041','10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','frontOffice','Front Office'),
('40000000-0000-0000-0000-000000000042','10000000-0000-0000-0000-000000000042','20000000-0000-0000-0000-000000000042','frontOffice','Front Office');
insert into public.hotel_memberships(company_id,user_id) values
('10000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000041');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values
('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000041','propertyManager');
insert into public.hotel_memberships(company_id,user_id) values('10000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000042');
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','40000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000042','frontDesk');
insert into public.hotel_memberships(company_id,user_id) values('10000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000043');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000043','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values('10000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000043','hrManager');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000041',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000041"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';d uuid:='40000000-0000-0000-0000-000000000041';w uuid:='00000000-0000-0000-0000-000000000042';k uuid:=gen_random_uuid();i uuid;begin
 if jsonb_array_length(public.hotel_workforce_supervisor_catalog(c,p)->'choices')<>1 then raise exception 'eligible worker missing';end if;
 begin perform public.hotel_submit_workforce_supervisor(c,p,w,d,'propertyManager','grant',now(),k,'Escalate');raise exception 'unrestricted role';exception when invalid_parameter_value then null;end;
 i:=public.hotel_submit_workforce_supervisor(c,p,w,d,'frontDesk','grant',now(),k,'Supervisor coverage');
 if public.hotel_submit_workforce_supervisor(c,p,w,d,'frontDesk','grant',now(),k,'Supervisor coverage')<>i then raise exception 'submit replay';end if;
 begin perform public.hotel_decide_workforce_supervisor(c,p,i,gen_random_uuid(),'approved','Self');raise exception 'non HR approval';exception when insufficient_privilege then null;end;
 perform set_config('hotel_test.supervisor_id',i::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000042"}',true);
do $$ begin
 if exists(select 1 from public.hotel_effective_property_roles('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041') where role='frontDeskManager') then raise exception 'pending request granted access';end if;
 begin perform public.hotel_workforce_supervisor_catalog('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041');raise exception 'employee catalog';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000043',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000043"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';i uuid:=current_setting('hotel_test.supervisor_id')::uuid;k uuid:=gen_random_uuid();begin
 begin perform public.hotel_decide_workforce_supervisor('10000000-0000-0000-0000-000000000042','20000000-0000-0000-0000-000000000042',i,k,'approved','Foreign');raise exception 'cross tenant review';exception when insufficient_privilege then null;end;
 if public.hotel_decide_workforce_supervisor(c,p,i,k,'approved','Independent HR')<>i or public.hotel_decide_workforce_supervisor(c,p,i,k,'approved','Independent HR')<>i then raise exception 'decision replay';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000042"}',true);
do $$ begin
 if not exists(select 1 from public.hotel_effective_property_roles('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041') where role='frontDeskManager') then raise exception 'approved access missing';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000041',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000041"}',true);
do $$ declare i uuid;begin
 i:=public.hotel_submit_workforce_supervisor('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000042','40000000-0000-0000-0000-000000000041','frontDesk','revoke',now(),gen_random_uuid(),'Remove supervisor coverage');
 perform set_config('hotel_test.supervisor_revoke',i::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000043',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000043"}',true);
select public.hotel_decide_workforce_supervisor('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041',current_setting('hotel_test.supervisor_revoke')::uuid,gen_random_uuid(),'approved','Independent HR revocation');
reset role;
do $$ begin
 if (select count(*) from hotel_private.workforce_supervisor_requests where status='approved')<>2 or (select count(*) from public.hotel_department_grants where user_id='00000000-0000-0000-0000-000000000042' and role='frontDeskManager' and revoked_at is not null)<>1 or (select count(*) from public.hotel_department_grants where user_id='00000000-0000-0000-0000-000000000042' and role='frontDesk' and revoked_at is null)<>1 then raise exception 'revocation or audit incorrect';end if;
end $$;
rollback;

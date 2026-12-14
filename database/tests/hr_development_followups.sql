-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000501'),('00000000-0000-0000-0000-000000000502');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000501'),('30000000-0000-0000-0000-000000000502','00000000-0000-0000-0000-000000000502');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000501','shift-change-alpha','Alpha'),('10000000-0000-0000-0000-000000000502','shift-change-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000501','10000000-0000-0000-0000-000000000501','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000502','10000000-0000-0000-0000-000000000502','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000501'),('10000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000502');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000501','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000502','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000501','10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','STD','Standard',2),
('40000000-0000-0000-0000-000000000502','10000000-0000-0000-0000-000000000502','20000000-0000-0000-0000-000000000502','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000501','10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','40000000-0000-0000-0000-000000000501','101',2,'active'),
('50000000-0000-0000-0000-000000000502','10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','40000000-0000-0000-0000-000000000501','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000503','10000000-0000-0000-0000-000000000502','20000000-0000-0000-0000-000000000502','40000000-0000-0000-0000-000000000502','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000503','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000504','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000505','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000503','00000000-0000-0000-0000-000000000503'),
('30000000-0000-0000-0000-000000000504','00000000-0000-0000-0000-000000000504'),
('30000000-0000-0000-0000-000000000505','00000000-0000-0000-0000-000000000505');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000501','10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','40000000-0000-0000-0000-000000000501','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000502'),
('60000000-0000-0000-0000-000000000502','10000000-0000-0000-0000-000000000502','20000000-0000-0000-0000-000000000502','40000000-0000-0000-0000-000000000502','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000502');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000504','10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','40000000-0000-0000-0000-000000000501','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000502','financeDirector');

insert into auth.users(id) values ('00000000-0000-0000-0000-000000000506'),('00000000-0000-0000-0000-000000000507');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000506','00000000-0000-0000-0000-000000000506'),('30000000-0000-0000-0000-000000000507','00000000-0000-0000-0000-000000000507');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000506'),('10000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000507');
insert into public.hotel_departments(id,company_id,property_id,code,name) values ('70000000-0000-0000-0000-000000000501','10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','housekeeping','Housekeeping');
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values
('10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','70000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000506','housekeeping'),
('10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','70000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000507','housekeepingManager');

insert into public.hotel_limited_grants(company_id,property_id,user_id,role,subject_id) values ('10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000506','maintenance','00000000-0000-0000-0000-000000000506');




insert into public.hotel_property_grants(company_id,property_id,user_id,role) values('10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000507','propertyManager') on conflict do nothing;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000508');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000508','00000000-0000-0000-0000-000000000508');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000508');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000508','propertyManager');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000501',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000501"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';w uuid:='00000000-0000-0000-0000-000000000506';i uuid;j uuid;k uuid:=gen_random_uuid();begin
 i:=public.hotel_hr_development_create(c,p,w,k,'performance','Review','Objectives',current_date-30,current_date);
 if public.hotel_hr_development_create(c,p,w,k,'performance','Review','Objectives',current_date-30,current_date)<>i then raise exception 'create replay';end if;
 j:=public.hotel_hr_development_create(c,p,w,gen_random_uuid(),'training','Safety','Completion evidence',current_date,current_date+7);
 perform set_config('hotel_test.review',i::text,true);perform set_config('hotel_test.training',j::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000506',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000506"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';i uuid:=current_setting('hotel_test.review')::uuid;j uuid:=current_setting('hotel_test.training')::uuid;begin
 perform public.hotel_hr_development_change(c,p,i,gen_random_uuid(),1,'submitted','Self review');
 perform public.hotel_hr_development_change(c,p,j,gen_random_uuid(),1,'submitted','Evidence');
 begin perform public.hotel_hr_development_change(c,p,j,gen_random_uuid(),2,'completed','Self certify');raise exception 'self certification';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000501',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000501"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';i uuid:=current_setting('hotel_test.review')::uuid;j uuid:=current_setting('hotel_test.training')::uuid;begin
 perform public.hotel_hr_development_change(c,p,i,gen_random_uuid(),2,'assessed','Manager assessment');
 begin perform public.hotel_hr_development_change(c,p,i,gen_random_uuid(),3,'published','Self approval');raise exception 'self publication';exception when insufficient_privilege then null;end;
 perform public.hotel_hr_development_change(c,p,j,gen_random_uuid(),2,'completed','Verified');
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000506',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000506"}',true);
do $$ declare q jsonb;begin
 q:=public.hotel_hr_development_register('10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501',true);
 if q::text like '%Manager assessment%' then raise exception 'draft assessment leaked';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000507',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000507"}',true);
do $$ begin
 perform public.hotel_hr_development_change('10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501',current_setting('hotel_test.review')::uuid,gen_random_uuid(),3,'published','Independent review');
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000506',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000506"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';q jsonb;begin
 perform public.hotel_hr_development_change(c,p,current_setting('hotel_test.review')::uuid,gen_random_uuid(),4,'acknowledged','Read');
 q:=public.hotel_hr_development_register(c,p,true);
 if q::text not like '%Manager assessment%' or q::text not like '%acknowledged%' or q::text not like '%completed%' then raise exception 'development history missing';end if;
end $$;
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';r uuid:=current_setting('hotel_test.review')::uuid;k uuid:=gen_random_uuid();i uuid;begin
 i:=public.hotel_hr_followup_create(c,p,r,k,'appeal','Please review');
 if public.hotel_hr_followup_create(c,p,r,k,'appeal','Please review')<>i then raise exception 'appeal replay';end if;
 perform set_config('hotel_test.appeal',i::text,true);
 begin perform public.hotel_hr_followup_create(c,p,current_setting('hotel_test.training')::uuid,gen_random_uuid(),'certificate','Self certificate');raise exception 'self certificate';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000501',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000501"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';i uuid;begin
 begin perform public.hotel_hr_followup_decide(c,p,current_setting('hotel_test.appeal')::uuid,gen_random_uuid(),'upheld','Self review');raise exception 'assessor decided appeal';exception when insufficient_privilege then null;end;
 i:=public.hotel_hr_followup_create(c,p,current_setting('hotel_test.training')::uuid,gen_random_uuid(),'certificate','Verified completion');
 perform set_config('hotel_test.certificate',i::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000508',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000508"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';i uuid:=current_setting('hotel_test.appeal')::uuid;k uuid:=gen_random_uuid();begin
 if public.hotel_hr_followup_decide(c,p,i,k,'upheld','Review requested')<>i or public.hotel_hr_followup_decide(c,p,i,k,'upheld','Review requested')<>i then raise exception 'appeal decision replay';end if;
 perform public.hotel_hr_followup_decide(c,p,current_setting('hotel_test.certificate')::uuid,gen_random_uuid(),'revoked','Correction');
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000506',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000506"}',true);
do $$ declare q jsonb;begin
 q:=public.hotel_hr_followup_register('10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501',true);
 if jsonb_array_length(q->'items')<>2 or q::text not like '%upheld%' or q::text not like '%revoked%' or q::text like '%"can_decide": true%' then raise exception 'followup register incorrect';end if;
end $$;
reset role;
rollback;

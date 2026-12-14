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




set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000506',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000506"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';i uuid;begin
 i:=public.hotel_submit_workforce_time_off(c,p,gen_random_uuid(),'leave',now()+interval '1 day',now()+interval '1 day 2 hours','Leave');
 perform set_config('hotel_test.notification_item',i::text,true);
 begin perform public.hotel_read_workforce_notification(c,p,true,'timeOffReview:'||i::text);raise exception 'manager notification leaked';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000501',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000501"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';i uuid:=current_setting('hotel_test.notification_item')::uuid;k text:='timeOffReview:'||i::text;begin
 if (public.hotel_workforce_notification_register(c,p,false)->>'unread')::int<>1 then raise exception 'review notification missing';end if;
 if public.hotel_read_workforce_notification(c,p,false,k)<>i or public.hotel_read_workforce_notification(c,p,false,k)<>i then raise exception 'read replay';end if;
 if (public.hotel_workforce_notification_register(c,p,false)->>'unread')::int<>0 then raise exception 'read state missing';end if;
 perform public.hotel_decide_workforce_time_off(c,p,i,gen_random_uuid(),'approved','Coverage');
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000506',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000506"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';i uuid:=current_setting('hotel_test.notification_item')::uuid;begin
 if (public.hotel_workforce_notification_register(c,p,true)->>'unread')::int<>1 then raise exception 'approval notification missing';end if;
 perform public.hotel_read_workforce_notification(c,p,true,'timeOff:'||i::text||':approved');
 if (public.hotel_workforce_notification_register(c,p,true)->>'unread')::int<>0 then raise exception 'employee read missing';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000507',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000507"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';i uuid:=current_setting('hotel_test.notification_item')::uuid;begin
 if (public.hotel_workforce_notification_register(c,p,true)->>'count')::int<>0 then raise exception 'other employee notification leaked';end if;
 begin perform public.hotel_read_workforce_notification(c,p,true,'timeOff:'||i::text||':approved');raise exception 'foreign read accepted';exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;

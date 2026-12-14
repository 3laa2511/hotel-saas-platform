-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000491'),('00000000-0000-0000-0000-000000000492');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000491','00000000-0000-0000-0000-000000000491'),('30000000-0000-0000-0000-000000000492','00000000-0000-0000-0000-000000000492');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000491','attendance-dispatch-alpha','Alpha'),('10000000-0000-0000-0000-000000000492','attendance-dispatch-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000491','10000000-0000-0000-0000-000000000491','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000492','10000000-0000-0000-0000-000000000492','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000491','00000000-0000-0000-0000-000000000491'),('10000000-0000-0000-0000-000000000491','00000000-0000-0000-0000-000000000492');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000491','20000000-0000-0000-0000-000000000491','00000000-0000-0000-0000-000000000491','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000491','00000000-0000-0000-0000-000000000492','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000491','10000000-0000-0000-0000-000000000491','20000000-0000-0000-0000-000000000491','STD','Standard',2),
('40000000-0000-0000-0000-000000000492','10000000-0000-0000-0000-000000000492','20000000-0000-0000-0000-000000000492','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000491','10000000-0000-0000-0000-000000000491','20000000-0000-0000-0000-000000000491','40000000-0000-0000-0000-000000000491','101',2,'active'),
('50000000-0000-0000-0000-000000000492','10000000-0000-0000-0000-000000000491','20000000-0000-0000-0000-000000000491','40000000-0000-0000-0000-000000000491','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000493','10000000-0000-0000-0000-000000000492','20000000-0000-0000-0000-000000000492','40000000-0000-0000-0000-000000000492','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000493','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000494','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000495','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000493','00000000-0000-0000-0000-000000000493'),
('30000000-0000-0000-0000-000000000494','00000000-0000-0000-0000-000000000494'),
('30000000-0000-0000-0000-000000000495','00000000-0000-0000-0000-000000000495');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000491','10000000-0000-0000-0000-000000000491','20000000-0000-0000-0000-000000000491','40000000-0000-0000-0000-000000000491','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000491','00000000-0000-0000-0000-000000000492'),
('60000000-0000-0000-0000-000000000492','10000000-0000-0000-0000-000000000492','20000000-0000-0000-0000-000000000492','40000000-0000-0000-0000-000000000492','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000491','00000000-0000-0000-0000-000000000492');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000494','10000000-0000-0000-0000-000000000491','20000000-0000-0000-0000-000000000491','40000000-0000-0000-0000-000000000491','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000491','00000000-0000-0000-0000-000000000492','financeDirector');

insert into auth.users(id) values ('00000000-0000-0000-0000-000000000496'),('00000000-0000-0000-0000-000000000497');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000496','00000000-0000-0000-0000-000000000496'),('30000000-0000-0000-0000-000000000497','00000000-0000-0000-0000-000000000497');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000491','00000000-0000-0000-0000-000000000496'),('10000000-0000-0000-0000-000000000491','00000000-0000-0000-0000-000000000497');
insert into public.hotel_departments(id,company_id,property_id,code,name) values ('70000000-0000-0000-0000-000000000491','10000000-0000-0000-0000-000000000491','20000000-0000-0000-0000-000000000491','housekeeping','Housekeeping');
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values
('10000000-0000-0000-0000-000000000491','20000000-0000-0000-0000-000000000491','70000000-0000-0000-0000-000000000491','00000000-0000-0000-0000-000000000496','housekeeping'),
('10000000-0000-0000-0000-000000000491','20000000-0000-0000-0000-000000000491','70000000-0000-0000-0000-000000000491','00000000-0000-0000-0000-000000000497','housekeepingManager');

insert into public.hotel_limited_grants(company_id,property_id,user_id,role,subject_id) values ('10000000-0000-0000-0000-000000000491','20000000-0000-0000-0000-000000000491','00000000-0000-0000-0000-000000000496','maintenance','00000000-0000-0000-0000-000000000496');



set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000491',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000491"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000491';p uuid:='20000000-0000-0000-0000-000000000491';w uuid:='00000000-0000-0000-0000-000000000496';w2 uuid:='00000000-0000-0000-0000-000000000497';k uuid:=gen_random_uuid();s uuid;q jsonb;begin
 s:=public.hotel_publish_workforce_shift(c,p,w,k,now()-interval '5 minutes',now()+interval '8 hours','Day shift');
 if public.hotel_publish_workforce_shift(c,p,w,k,now()-interval '5 minutes',now()+interval '8 hours','Day shift')<>s then raise exception 'shift retry';end if;
 begin perform public.hotel_publish_workforce_shift(c,p,w,gen_random_uuid(),now(),now()+interval '2 hours','Overlap');raise exception 'overlap accepted';exception when invalid_parameter_value then null;end;
 perform public.hotel_publish_workforce_shift(c,p,w2,gen_random_uuid(),now(),now()+interval '8 hours','Another worker');
 q:=public.hotel_workforce_register(c,p,false);
 if (q->>'shiftCount')::int<>2 or not (q->>'managerView')::boolean then raise exception 'manager register mismatch';end if;
 perform set_config('hotel_test.dispatch_shift',s::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000496',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000496"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000491';p uuid:='20000000-0000-0000-0000-000000000491';s uuid:=current_setting('hotel_test.dispatch_shift')::uuid;k uuid:=gen_random_uuid();q jsonb;begin
 q:=public.hotel_workforce_register(c,p,true);
 if (q->>'shiftCount')::int<>1 or (q->>'managerView')::boolean or jsonb_array_length(q->'workers')<>0 then raise exception 'self privacy mismatch';end if;
 begin perform public.hotel_workforce_register(c,p,false);raise exception 'manager read allowed';exception when insufficient_privilege then null;end;
 begin perform public.hotel_record_workforce_punch(c,p,s,gen_random_uuid(),'checkOut');raise exception 'checkout before arrival';exception when invalid_parameter_value then null;end;
 if public.hotel_record_workforce_punch(c,p,s,k,'checkIn')<>s or public.hotel_record_workforce_punch(c,p,s,k,'checkIn')<>s then raise exception 'punch replay';end if;
 begin perform public.hotel_record_workforce_punch(c,p,s,gen_random_uuid(),'checkIn');raise exception 'duplicate punch';exception when invalid_parameter_value then null;end;
 if public.hotel_workforce_register(c,p,true)->'items'->0->>'state'<>'checkedIn' then raise exception 'arrival missing';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000491',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000491"}',true);
do $$ declare q jsonb;begin
 q:=public.hotel_cleaning_dispatch_plan('10000000-0000-0000-0000-000000000491','20000000-0000-0000-0000-000000000491');
 if q->'workers'->0->>'user_id'<>'00000000-0000-0000-0000-000000000496' or not (q->'workers'->0->>'checked_in_on_shift')::boolean or (q->'workers'->1->>'checked_in_on_shift')::boolean then raise exception 'attendance ranking mismatch: %',q;end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000496',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000496"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000491';p uuid:='20000000-0000-0000-0000-000000000491';s uuid:=current_setting('hotel_test.dispatch_shift')::uuid;begin
 perform public.hotel_record_workforce_punch(c,p,s,gen_random_uuid(),'checkOut');
 if public.hotel_workforce_register(c,p,true)->'items'->0->>'state'<>'finished' then raise exception 'departure missing';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000497',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000497"}',true);
do $$ begin
 begin perform public.hotel_record_workforce_punch('10000000-0000-0000-0000-000000000491','20000000-0000-0000-0000-000000000491',current_setting('hotel_test.dispatch_shift')::uuid,gen_random_uuid(),'checkIn');raise exception 'foreign worker punch';exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;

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
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000501',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000501"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';w uuid:='00000000-0000-0000-0000-000000000506';s uuid;k uuid:=gen_random_uuid();m uuid:=gen_random_uuid();a timestamptz:=now()+interval '1 hour';b timestamptz:=now()+interval '5 hours';q jsonb;begin
 s:=public.hotel_publish_workforce_shift(c,p,w,k,a,b,'Original');
 perform public.hotel_publish_workforce_shift(c,p,w,gen_random_uuid(),b,b+interval '4 hours','Later');
 begin perform public.hotel_change_workforce_shift(c,p,s,gen_random_uuid(),1,'reschedule',a,b+interval '1 hour','Overlap');raise exception 'overlap accepted';exception when invalid_parameter_value then null;end;
 if public.hotel_change_workforce_shift(c,p,s,m,1,'reschedule',a+interval '1 hour',b,'Change')<>s or public.hotel_change_workforce_shift(c,p,s,m,1,'reschedule',a+interval '1 hour',b,'Change')<>s then raise exception 'change replay';end if;
 begin perform public.hotel_change_workforce_shift(c,p,s,m,1,'reschedule',a,b,'Change');raise exception 'modified replay accepted';exception when invalid_parameter_value then null;end;
 if public.hotel_publish_workforce_shift(c,p,w,k,a,b,'Original')<>s then raise exception 'original publication replay broken';end if;
 begin perform public.hotel_change_workforce_shift(c,p,s,gen_random_uuid(),1,'cancel',null,null,'Stale');raise exception 'stale version accepted';exception when invalid_parameter_value then null;end;
 perform public.hotel_change_workforce_shift(c,p,s,gen_random_uuid(),2,'cancel',null,null,'Cancelled');
 perform public.hotel_publish_workforce_shift(c,p,w,gen_random_uuid(),a,b,'Replacement');
 q:=public.hotel_workforce_shift_history(c,p,s);
 if (q->>'changeCount')::int<>2 or q->'items'->0->>'action'<>'cancel' or q->'items'->1->>'action'<>'reschedule' then raise exception 'history mismatch';end if;
 if not exists(select 1 from jsonb_array_elements(public.hotel_workforce_register(c,p,false)->'items') x where x->>'id'=s::text and x->>'state'='cancelled' and (x->>'version')::int=3) then raise exception 'cancelled state missing';end if;
 perform set_config('hotel_test.cancel_shift',s::text,true);
 s:=public.hotel_publish_workforce_shift(c,p,w,gen_random_uuid(),now()+interval '10 minutes',now()+interval '45 minutes','Early arrival');
 perform set_config('hotel_test.active_shift',s::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000506',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000506"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';s uuid:=current_setting('hotel_test.cancel_shift')::uuid;begin
 begin perform public.hotel_acknowledge_workforce_shift(c,p,s,2);raise exception 'stale receipt accepted';exception when invalid_parameter_value then null;end;
 if public.hotel_acknowledge_workforce_shift(c,p,s,3)<>s or public.hotel_acknowledge_workforce_shift(c,p,s,3)<>s then raise exception 'receipt replay failed';end if;
 if not exists(select 1 from jsonb_array_elements(public.hotel_workforce_register(c,p,true)->'items') x where x->>'id'=s::text and x->>'acknowledged_at' is not null) then raise exception 'receipt missing';end if;
 begin perform public.hotel_record_workforce_punch(c,p,s,gen_random_uuid(),'checkIn');raise exception 'cancelled punch accepted';exception when insufficient_privilege then null;end;
 begin perform public.hotel_workforce_shift_history(c,p,s);raise exception 'manager history exposed';exception when insufficient_privilege then null;end;
 perform public.hotel_record_workforce_punch(c,p,current_setting('hotel_test.active_shift')::uuid,gen_random_uuid(),'checkIn');
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000501',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000501"}',true);
do $$ begin
 begin perform public.hotel_acknowledge_workforce_shift('10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501',current_setting('hotel_test.cancel_shift')::uuid,3);raise exception 'manager impersonation accepted';exception when insufficient_privilege then null;end;
 begin perform public.hotel_change_workforce_shift('10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501',current_setting('hotel_test.active_shift')::uuid,gen_random_uuid(),1,'cancel',null,null,'Already checked in');raise exception 'attendance shift modified';exception when invalid_parameter_value then null;end;
end $$;
reset role;
rollback;

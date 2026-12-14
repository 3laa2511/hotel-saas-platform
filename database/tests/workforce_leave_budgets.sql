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
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';w uuid:='00000000-0000-0000-0000-000000000506';k uuid:=gen_random_uuid();a timestamptz:=date_trunc('day',now() at time zone 'Asia/Riyadh') at time zone 'Asia/Riyadh'+interval '1 day 8 hours';y int;begin
 y:=extract(year from a at time zone 'Asia/Riyadh')::int;
 if public.hotel_set_workforce_leave_budget(c,p,w,y,60,0,k,'Policy fixture')<>w or public.hotel_set_workforce_leave_budget(c,p,w,y,60,0,k,'Policy fixture')<>w then raise exception 'budget replay';end if;
 perform set_config('hotel_test.leave_year',y::text,true);perform set_config('hotel_test.leave_start',a::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000506',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000506"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';a timestamptz:=current_setting('hotel_test.leave_start')::timestamptz;y int:=current_setting('hotel_test.leave_year')::int;i uuid;begin
 i:=public.hotel_submit_workforce_time_off(c,p,gen_random_uuid(),'leave',a,a+interval '2 hours','Leave');
 if (public.hotel_workforce_leave_balance(c,p,y,true)->'items'->0->>'remaining_minutes')::int<>60 then raise exception 'initial balance';end if;
 perform set_config('hotel_test.leave_request',i::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000501',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000501"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';w uuid:='00000000-0000-0000-0000-000000000506';y int:=current_setting('hotel_test.leave_year')::int;i uuid:=current_setting('hotel_test.leave_request')::uuid;q jsonb;begin
 begin perform public.hotel_decide_workforce_time_off(c,p,i,gen_random_uuid(),'approved','Insufficient budget');raise exception 'over budget accepted';exception when invalid_parameter_value then if sqlerrm<>'leave_budget_exceeded' then raise;end if;end;
 perform public.hotel_set_workforce_leave_budget(c,p,w,y,180,1,gen_random_uuid(),'Revised policy');
 perform public.hotel_decide_workforce_time_off(c,p,i,gen_random_uuid(),'approved','Coverage');
 q:=public.hotel_workforce_leave_balance(c,p,y,false);
 if not exists(select 1 from jsonb_array_elements(q->'items') x where x->>'worker_id'=w::text and (x->>'used_minutes')::int=120 and (x->>'remaining_minutes')::int=60) then raise exception 'approved usage missing';end if;
 perform public.hotel_cancel_workforce_time_off(c,p,i,gen_random_uuid(),'Cancelled');
 q:=public.hotel_workforce_leave_balance(c,p,y,false);
 if not exists(select 1 from jsonb_array_elements(q->'items') x where x->>'worker_id'=w::text and (x->>'remaining_minutes')::int=180) then raise exception 'balance not restored';end if;
end $$;
reset role;
rollback;

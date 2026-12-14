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
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';a timestamptz:=now()+interval '1 day';s uuid;t uuid;begin
 s:=public.hotel_publish_workforce_shift(c,p,'00000000-0000-0000-0000-000000000506',gen_random_uuid(),a,a+interval '4 hours','First');
 t:=public.hotel_publish_workforce_shift(c,p,'00000000-0000-0000-0000-000000000507',gen_random_uuid(),a+interval '5 hours',a+interval '9 hours','Second');
 perform set_config('hotel_test.first',s::text,true);perform set_config('hotel_test.second',t::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000506',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000506"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';s uuid:=current_setting('hotel_test.first')::uuid;t uuid:=current_setting('hotel_test.second')::uuid;k uuid:=gen_random_uuid();i uuid;begin
 i:=public.hotel_submit_workforce_swap(c,p,k,s,t,1,'Swap');
 if public.hotel_submit_workforce_swap(c,p,k,s,t,1,'Swap')<>i then raise exception 'submit replay';end if;
 begin perform public.hotel_decide_workforce_swap(c,p,i,gen_random_uuid(),'peer','approved','Self');raise exception 'self consent';exception when insufficient_privilege then null;end;
 perform set_config('hotel_test.swap',i::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000507',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000507"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';i uuid:=current_setting('hotel_test.swap')::uuid;k uuid:=gen_random_uuid();begin
 if public.hotel_decide_workforce_swap(c,p,i,k,'peer','approved','Consent')<>i or public.hotel_decide_workforce_swap(c,p,i,k,'peer','approved','Consent')<>i then raise exception 'peer replay';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000501',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000501"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';i uuid:=current_setting('hotel_test.swap')::uuid;s uuid:=current_setting('hotel_test.first')::uuid;k uuid:=gen_random_uuid();begin
 if public.hotel_decide_workforce_swap(c,p,i,k,'manager','approved','Coverage verified')<>i or public.hotel_decide_workforce_swap(c,p,i,k,'manager','approved','Coverage verified')<>i then raise exception 'manager replay';end if;
 if not exists(select 1 from jsonb_array_elements(public.hotel_workforce_register(c,p,false)->'items') x where x->>'id'=s::text and (x->>'version')::int=2 and (x->>'starts_at')::timestamptz=now()+interval '1 day 5 hours') then raise exception 'swap did not update';end if;
 if (public.hotel_workforce_shift_history(c,p,s)->>'changeCount')::int<>1 then raise exception 'audit missing';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000506',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000506"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';s uuid:=current_setting('hotel_test.first')::uuid;t uuid:=current_setting('hotel_test.second')::uuid;k uuid:=gen_random_uuid();i uuid;j uuid;begin
 i:=public.hotel_submit_workforce_swap(c,p,gen_random_uuid(),s,t,2,'Try again');
 if public.hotel_withdraw_workforce_swap(c,p,i,k,'Changed plans')<>i or public.hotel_withdraw_workforce_swap(c,p,i,k,'Changed plans')<>i then raise exception 'withdraw replay';end if;
 j:=public.hotel_submit_workforce_swap(c,p,gen_random_uuid(),s,t,2,'New request');
 perform set_config('hotel_test.stale',j::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000501',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000501"}',true);
do $$ begin
 perform public.hotel_change_workforce_shift('10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501',current_setting('hotel_test.first')::uuid,gen_random_uuid(),2,'reschedule',now()+interval '2 days',now()+interval '2 days 4 hours','New time');
end $$;
reset role;
insert into hotel_private.workforce_shifts(company_id,property_id,worker_id,request_id,starts_at,ends_at,created_by,reason) values('10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000506',gen_random_uuid(),now()-interval '20 days 4 hours',now()-interval '20 days','00000000-0000-0000-0000-000000000501','Old shift');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000506',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000506"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';s uuid:=current_setting('hotel_test.first')::uuid;t uuid:=current_setting('hotel_test.second')::uuid;q jsonb;begin
 q:=public.hotel_workforce_swap_register(c,p,true);
 if not exists(select 1 from jsonb_array_elements(q->'items') x where x->>'id'=current_setting('hotel_test.stale') and x->>'status'='expired') then raise exception 'stale status missing';end if;
 perform public.hotel_submit_workforce_swap(c,p,gen_random_uuid(),s,t,3,'After schedule changed');
 q:=public.hotel_workforce_correction_candidates(c,p);
 if (q->>'count')::int<>1 then raise exception 'older correction candidate missing';end if;
end $$;
reset role;
rollback;

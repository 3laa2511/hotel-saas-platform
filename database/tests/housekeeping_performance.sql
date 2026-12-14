-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000441'),('00000000-0000-0000-0000-000000000442');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000441','00000000-0000-0000-0000-000000000441'),('30000000-0000-0000-0000-000000000442','00000000-0000-0000-0000-000000000442');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000441','performance-alpha','Alpha'),('10000000-0000-0000-0000-000000000442','performance-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000441','10000000-0000-0000-0000-000000000441','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000442','10000000-0000-0000-0000-000000000442','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000441','00000000-0000-0000-0000-000000000441'),('10000000-0000-0000-0000-000000000441','00000000-0000-0000-0000-000000000442');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000441','20000000-0000-0000-0000-000000000441','00000000-0000-0000-0000-000000000441','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000441','00000000-0000-0000-0000-000000000442','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000441','10000000-0000-0000-0000-000000000441','20000000-0000-0000-0000-000000000441','STD','Standard',2),
('40000000-0000-0000-0000-000000000442','10000000-0000-0000-0000-000000000442','20000000-0000-0000-0000-000000000442','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000441','10000000-0000-0000-0000-000000000441','20000000-0000-0000-0000-000000000441','40000000-0000-0000-0000-000000000441','101',2,'active'),
('50000000-0000-0000-0000-000000000442','10000000-0000-0000-0000-000000000441','20000000-0000-0000-0000-000000000441','40000000-0000-0000-0000-000000000441','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000443','10000000-0000-0000-0000-000000000442','20000000-0000-0000-0000-000000000442','40000000-0000-0000-0000-000000000442','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000443','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000444','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000445','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000443','00000000-0000-0000-0000-000000000443'),
('30000000-0000-0000-0000-000000000444','00000000-0000-0000-0000-000000000444'),
('30000000-0000-0000-0000-000000000445','00000000-0000-0000-0000-000000000445');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000441','10000000-0000-0000-0000-000000000441','20000000-0000-0000-0000-000000000441','40000000-0000-0000-0000-000000000441','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000441','00000000-0000-0000-0000-000000000442'),
('60000000-0000-0000-0000-000000000442','10000000-0000-0000-0000-000000000442','20000000-0000-0000-0000-000000000442','40000000-0000-0000-0000-000000000442','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000441','00000000-0000-0000-0000-000000000442');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000444','10000000-0000-0000-0000-000000000441','20000000-0000-0000-0000-000000000441','40000000-0000-0000-0000-000000000441','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000441','00000000-0000-0000-0000-000000000442','financeDirector');

insert into auth.users(id) values ('00000000-0000-0000-0000-000000000446'),('00000000-0000-0000-0000-000000000447');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000446','00000000-0000-0000-0000-000000000446'),('30000000-0000-0000-0000-000000000447','00000000-0000-0000-0000-000000000447');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000441','00000000-0000-0000-0000-000000000446'),('10000000-0000-0000-0000-000000000441','00000000-0000-0000-0000-000000000447');
insert into public.hotel_departments(id,company_id,property_id,code,name) values ('70000000-0000-0000-0000-000000000441','10000000-0000-0000-0000-000000000441','20000000-0000-0000-0000-000000000441','housekeeping','Housekeeping');
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values
('10000000-0000-0000-0000-000000000441','20000000-0000-0000-0000-000000000441','70000000-0000-0000-0000-000000000441','00000000-0000-0000-0000-000000000446','housekeeping'),
('10000000-0000-0000-0000-000000000441','20000000-0000-0000-0000-000000000441','70000000-0000-0000-0000-000000000441','00000000-0000-0000-0000-000000000447','housekeepingManager');

insert into public.hotel_limited_grants(company_id,property_id,user_id,role,subject_id) values ('10000000-0000-0000-0000-000000000441','20000000-0000-0000-0000-000000000441','00000000-0000-0000-0000-000000000446','maintenance','00000000-0000-0000-0000-000000000446');



set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000441',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000441"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000441';p uuid:='20000000-0000-0000-0000-000000000441';r uuid:='50000000-0000-0000-0000-000000000441';w uuid:='00000000-0000-0000-0000-000000000446';w2 uuid:='00000000-0000-0000-0000-000000000447';t uuid;begin
 perform public.hotel_register_operational_staff_label(c,p,w,'Cleaner A');
 perform public.hotel_register_operational_staff_label(c,p,w2,'Cleaner B');
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),0,'dirty','Turnover');
 select (x->>'id')::uuid into t from jsonb_array_elements(public.hotel_cleaning_task_worklist(c,p)->'items') x where x->>'room_id'=r::text;
 perform public.hotel_assign_cleaning_team(c,p,r,gen_random_uuid(),t,1,w,array[w,w2],'Team');
 perform set_config('hotel_test.performance_task',t::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000446',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000446"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000441';p uuid:='20000000-0000-0000-0000-000000000441';r uuid:='50000000-0000-0000-0000-000000000441';w uuid:='00000000-0000-0000-0000-000000000446';w2 uuid:='00000000-0000-0000-0000-000000000447';t uuid:=current_setting('hotel_test.performance_task')::uuid;begin
 perform public.hotel_acknowledge_cleaning_room(c,p,r,t,2,gen_random_uuid());
 perform public.hotel_record_cleaning_task(c,p,r,gen_random_uuid(),t,2,'start',null,'Begin');
 perform public.hotel_complete_cleaning_team(c,p,r,t,gen_random_uuid(),3,1,array[w,w2],'Team complete');
 begin perform public.hotel_housekeeping_performance(c,p,null,null);raise exception 'worker saw manager metrics';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000441',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000441"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000441';p uuid:='20000000-0000-0000-0000-000000000441';r uuid:='50000000-0000-0000-0000-000000000441';w uuid:='00000000-0000-0000-0000-000000000446';t uuid:=current_setting('hotel_test.performance_task')::uuid;q jsonb;begin
 q:=public.hotel_housekeeping_performance(c,p,null,null);
 if (q->'totals'->>'attempts')::int<>1 or (q->'totals'->>'pendingInspection')::int<>1 or (q->'totals'->>'firstInspected')::int<>0 or (q->>'workerCount')::int<>2 then raise exception 'pending/team metrics mismatch: %',q;end if;
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),2,'dirty','Rework');
 perform public.hotel_assign_cleaning_team(c,p,r,gen_random_uuid(),t,5,w,array[w],'Solo rework');
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000446',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000446"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000441';p uuid:='20000000-0000-0000-0000-000000000441';r uuid:='50000000-0000-0000-0000-000000000441';t uuid:=current_setting('hotel_test.performance_task')::uuid;begin
 perform public.hotel_acknowledge_cleaning_room(c,p,r,t,6,gen_random_uuid());
 perform public.hotel_record_cleaning_task(c,p,r,gen_random_uuid(),t,6,'start',null,'Start rework');
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),3,'cleaned','Done');
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000441',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000441"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000441';p uuid:='20000000-0000-0000-0000-000000000441';r uuid:='50000000-0000-0000-0000-000000000441';a date:=(now() at time zone 'Asia/Riyadh')::date;q jsonb;begin
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),4,'ready','Approved');
 q:=public.hotel_housekeeping_performance(c,p,a,a);
 if (q->'totals'->>'attempts')::int<>2 or (q->'totals'->>'rooms')::int<>1 or (q->'totals'->>'firstInspected')::int<>1 or (q->'totals'->>'firstPassed')::int<>0 or (q->'totals'->>'approvedAttempts')::int<>1 or (q->'totals'->>'reworkAttempts')::int<>1 or (q->'totals'->>'teamAttempts')::int<>1 or (q->'totals'->>'soloAttempts')::int<>1 then raise exception 'cohort mismatch: %',q;end if;
 if not exists(select 1 from jsonb_array_elements(q->'workers') x where x->>'display_name'='Cleaner A' and (x->>'attempts')::int=2 and (x->>'solo_attempts')::int=1 and (x->>'lead_attempts')::int=2) or not exists(select 1 from jsonb_array_elements(q->'workers') x where x->>'display_name'='Cleaner B' and (x->>'attempts')::int=1 and (x->>'team_attempts')::int=1 and (x->>'lead_attempts')::int=0 and x->>'avg_solo_minutes' is null) then raise exception 'worker attribution mismatch';end if;
 if (q->'roomTypes'->0->>'attempts')::int<>2 then raise exception 'room type counts mismatch';end if;
 q:=public.hotel_housekeeping_performance(c,p,a-1,a-1);
 if (q->'totals'->>'attempts')::int<>0 or (q->>'workerCount')::int<>2 then raise exception 'zero activity cohort mismatch';end if;
 begin perform public.hotel_housekeeping_performance(c,p,a-366,a);raise exception 'unbounded range';exception when invalid_parameter_value then null;end;
end $$;
reset role;
rollback;

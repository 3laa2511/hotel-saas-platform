-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000451'),('00000000-0000-0000-0000-000000000452');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000451','00000000-0000-0000-0000-000000000451'),('30000000-0000-0000-0000-000000000452','00000000-0000-0000-0000-000000000452');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000451','dispatch-alpha','Alpha'),('10000000-0000-0000-0000-000000000452','dispatch-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000451','10000000-0000-0000-0000-000000000451','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000452','10000000-0000-0000-0000-000000000452','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000451','00000000-0000-0000-0000-000000000451'),('10000000-0000-0000-0000-000000000451','00000000-0000-0000-0000-000000000452');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000451','20000000-0000-0000-0000-000000000451','00000000-0000-0000-0000-000000000451','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000451','00000000-0000-0000-0000-000000000452','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000451','10000000-0000-0000-0000-000000000451','20000000-0000-0000-0000-000000000451','STD','Standard',2),
('40000000-0000-0000-0000-000000000452','10000000-0000-0000-0000-000000000452','20000000-0000-0000-0000-000000000452','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000451','10000000-0000-0000-0000-000000000451','20000000-0000-0000-0000-000000000451','40000000-0000-0000-0000-000000000451','101',2,'active'),
('50000000-0000-0000-0000-000000000452','10000000-0000-0000-0000-000000000451','20000000-0000-0000-0000-000000000451','40000000-0000-0000-0000-000000000451','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000453','10000000-0000-0000-0000-000000000452','20000000-0000-0000-0000-000000000452','40000000-0000-0000-0000-000000000452','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000453','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000454','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000455','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000453','00000000-0000-0000-0000-000000000453'),
('30000000-0000-0000-0000-000000000454','00000000-0000-0000-0000-000000000454'),
('30000000-0000-0000-0000-000000000455','00000000-0000-0000-0000-000000000455');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000451','10000000-0000-0000-0000-000000000451','20000000-0000-0000-0000-000000000451','40000000-0000-0000-0000-000000000451','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000451','00000000-0000-0000-0000-000000000452'),
('60000000-0000-0000-0000-000000000452','10000000-0000-0000-0000-000000000452','20000000-0000-0000-0000-000000000452','40000000-0000-0000-0000-000000000452','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000451','00000000-0000-0000-0000-000000000452');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000454','10000000-0000-0000-0000-000000000451','20000000-0000-0000-0000-000000000451','40000000-0000-0000-0000-000000000451','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000451','00000000-0000-0000-0000-000000000452','financeDirector');

insert into auth.users(id) values ('00000000-0000-0000-0000-000000000456'),('00000000-0000-0000-0000-000000000457');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000456','00000000-0000-0000-0000-000000000456'),('30000000-0000-0000-0000-000000000457','00000000-0000-0000-0000-000000000457');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000451','00000000-0000-0000-0000-000000000456'),('10000000-0000-0000-0000-000000000451','00000000-0000-0000-0000-000000000457');
insert into public.hotel_departments(id,company_id,property_id,code,name) values ('70000000-0000-0000-0000-000000000451','10000000-0000-0000-0000-000000000451','20000000-0000-0000-0000-000000000451','housekeeping','Housekeeping');
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values
('10000000-0000-0000-0000-000000000451','20000000-0000-0000-0000-000000000451','70000000-0000-0000-0000-000000000451','00000000-0000-0000-0000-000000000456','housekeeping'),
('10000000-0000-0000-0000-000000000451','20000000-0000-0000-0000-000000000451','70000000-0000-0000-0000-000000000451','00000000-0000-0000-0000-000000000457','housekeepingManager');

insert into public.hotel_limited_grants(company_id,property_id,user_id,role,subject_id) values ('10000000-0000-0000-0000-000000000451','20000000-0000-0000-0000-000000000451','00000000-0000-0000-0000-000000000456','maintenance','00000000-0000-0000-0000-000000000456');



set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000451',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000451"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000451';p uuid:='20000000-0000-0000-0000-000000000451';r uuid:='50000000-0000-0000-0000-000000000451';r2 uuid:='50000000-0000-0000-0000-000000000454';rt uuid:='40000000-0000-0000-0000-000000000451';w uuid:='00000000-0000-0000-0000-000000000456';w2 uuid:='00000000-0000-0000-0000-000000000457';a date:=(now() at time zone 'Asia/Riyadh')::date;t uuid;q jsonb;k uuid:=gen_random_uuid();begin
 if public.hotel_set_cleaning_target(c,p,rt,k,0,25,'Standard room')<>rt or public.hotel_set_cleaning_target(c,p,rt,k,0,25,'Standard room')<>rt then raise exception 'target retry mismatch';end if;
 begin perform public.hotel_set_cleaning_target(c,p,rt,k,0,30,'Standard room');raise exception 'changed replay accepted';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_set_cleaning_target(c,p,rt,gen_random_uuid(),0,30,'Stale');raise exception 'stale version accepted';exception when invalid_parameter_value then null;end;
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),0,'dirty','Turnover');
 perform public.hotel_record_room_readiness(c,p,r2,gen_random_uuid(),0,'dirty','Turnover');
 perform public.hotel_create_priced_reservation(c,p,r2,a,a+2,1,0,gen_random_uuid(),'Guest',null,'0123','direct','confirmed','60000000-0000-0000-0000-000000000451',null,23000);
 q:=public.hotel_cleaning_dispatch_plan(c,p);
 if (q->>'roomCount')::int<>2 or q->'items'->0->>'room_id'<>r2::text or not (q->'items'->0->>'arrival_due')::boolean or (q->'items'->0->>'target_minutes')::int<>25 then raise exception 'priority mismatch: %',q;end if;
 select (x->>'task_id')::uuid into t from jsonb_array_elements(q->'items') x where x->>'room_id'=r::text;
 k:=gen_random_uuid();
 if public.hotel_confirm_cleaning_dispatch(c,p,r,t,k,1,w,'Reviewed assignment')<>t or public.hotel_confirm_cleaning_dispatch(c,p,r,t,k,1,w,'Reviewed assignment')<>t then raise exception 'dispatch replay mismatch';end if;
 begin perform public.hotel_confirm_cleaning_dispatch(c,p,r,t,gen_random_uuid(),1,w2,'Stale assignment');raise exception 'stale dispatch accepted';exception when invalid_parameter_value then null;end;
 perform set_config('hotel_test.dispatch_task',t::text,true);
 q:=public.hotel_cleaning_dispatch_plan(c,p);
 if (q->>'roomCount')::int<>1 or q->'workers'->0->>'user_id'<>w2::text or (q->'workers'->1->>'planned_minutes')::int<>25 then raise exception 'load ranking mismatch: %',q;end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000456',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000456"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000451';p uuid:='20000000-0000-0000-0000-000000000451';r uuid:='50000000-0000-0000-0000-000000000451';t uuid:=current_setting('hotel_test.dispatch_task')::uuid;begin
 perform public.hotel_acknowledge_cleaning_room(c,p,r,t,2,gen_random_uuid());
 perform public.hotel_record_cleaning_task(c,p,r,gen_random_uuid(),t,2,'start',null,'Begin');
 begin perform public.hotel_cleaning_dispatch_plan(c,p);raise exception 'worker read manager plan';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000451',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000451"}',true);
select public.hotel_set_cleaning_target('10000000-0000-0000-0000-000000000451','20000000-0000-0000-0000-000000000451','40000000-0000-0000-0000-000000000451',gen_random_uuid(),1,60,'New target');
reset role;
update hotel_private.cleaning_task_events set occurred_at=now()-interval '26 minutes' where task_id=current_setting('hotel_test.dispatch_task')::uuid and action='started';
set local role authenticated;
do $$ declare q jsonb;begin
 q:=public.hotel_cleaning_task_alerts('10000000-0000-0000-0000-000000000451','20000000-0000-0000-0000-000000000451');
 if (q->'totals'->>'cleaningOverdue')::int<>1 or (q->'items'->0->>'target_minutes')::int<>25 then raise exception 'started target changed: %',q;end if;
end $$;
reset role;
rollback;

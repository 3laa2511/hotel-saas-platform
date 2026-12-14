-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000311'),('00000000-0000-0000-0000-000000000312');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000311','00000000-0000-0000-0000-000000000311'),('30000000-0000-0000-0000-000000000312','00000000-0000-0000-0000-000000000312');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000311','tasks-alpha','Alpha'),('10000000-0000-0000-0000-000000000312','tasks-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000311','10000000-0000-0000-0000-000000000311','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000312','10000000-0000-0000-0000-000000000312','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000311','00000000-0000-0000-0000-000000000311'),('10000000-0000-0000-0000-000000000311','00000000-0000-0000-0000-000000000312');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000311','20000000-0000-0000-0000-000000000311','00000000-0000-0000-0000-000000000311','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000311','00000000-0000-0000-0000-000000000312','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000311','10000000-0000-0000-0000-000000000311','20000000-0000-0000-0000-000000000311','STD','Standard',2),
('40000000-0000-0000-0000-000000000312','10000000-0000-0000-0000-000000000312','20000000-0000-0000-0000-000000000312','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000311','10000000-0000-0000-0000-000000000311','20000000-0000-0000-0000-000000000311','40000000-0000-0000-0000-000000000311','101',2,'active'),
('50000000-0000-0000-0000-000000000312','10000000-0000-0000-0000-000000000311','20000000-0000-0000-0000-000000000311','40000000-0000-0000-0000-000000000311','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000313','10000000-0000-0000-0000-000000000312','20000000-0000-0000-0000-000000000312','40000000-0000-0000-0000-000000000312','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000313','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000314','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000315','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000313','00000000-0000-0000-0000-000000000313'),
('30000000-0000-0000-0000-000000000314','00000000-0000-0000-0000-000000000314'),
('30000000-0000-0000-0000-000000000315','00000000-0000-0000-0000-000000000315');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000311','10000000-0000-0000-0000-000000000311','20000000-0000-0000-0000-000000000311','40000000-0000-0000-0000-000000000311','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000311','00000000-0000-0000-0000-000000000312'),
('60000000-0000-0000-0000-000000000312','10000000-0000-0000-0000-000000000312','20000000-0000-0000-0000-000000000312','40000000-0000-0000-0000-000000000312','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000311','00000000-0000-0000-0000-000000000312');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000314','10000000-0000-0000-0000-000000000311','20000000-0000-0000-0000-000000000311','40000000-0000-0000-0000-000000000311','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000311','00000000-0000-0000-0000-000000000312','financeDirector');

insert into auth.users(id) values ('00000000-0000-0000-0000-000000000316'),('00000000-0000-0000-0000-000000000317');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000316','00000000-0000-0000-0000-000000000316'),('30000000-0000-0000-0000-000000000317','00000000-0000-0000-0000-000000000317');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000311','00000000-0000-0000-0000-000000000316'),('10000000-0000-0000-0000-000000000311','00000000-0000-0000-0000-000000000317');
insert into public.hotel_departments(id,company_id,property_id,code,name) values ('70000000-0000-0000-0000-000000000311','10000000-0000-0000-0000-000000000311','20000000-0000-0000-0000-000000000311','housekeeping','Housekeeping');
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values
('10000000-0000-0000-0000-000000000311','20000000-0000-0000-0000-000000000311','70000000-0000-0000-0000-000000000311','00000000-0000-0000-0000-000000000316','housekeeping'),
('10000000-0000-0000-0000-000000000311','20000000-0000-0000-0000-000000000311','70000000-0000-0000-0000-000000000311','00000000-0000-0000-0000-000000000317','housekeepingManager');

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000311',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000311"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000311';p uuid:='20000000-0000-0000-0000-000000000311';r uuid:='50000000-0000-0000-0000-000000000311';worker uuid:='00000000-0000-0000-0000-000000000316';k uuid:=gen_random_uuid();t uuid;existing uuid;begin
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),0,'dirty','Needs cleaning');
 select (x->>'id')::uuid into existing from jsonb_array_elements(public.hotel_cleaning_task_worklist(c,p)->'items') x where x->>'room_id'=r::text;
 begin perform public.hotel_record_cleaning_task(c,p,r,gen_random_uuid(),existing,1,'assign','00000000-0000-0000-0000-000000000312','Invalid worker');raise exception 'ineligible worker accepted';exception when invalid_parameter_value then null;end;
 t:=public.hotel_record_cleaning_task(c,p,r,k,existing,1,'assign',worker,'Assign cleaner');
 if public.hotel_record_cleaning_task(c,p,r,k,existing,1,'assign',worker,'Assign cleaner')<>t then raise exception 'assignment replay mismatch';end if;
 begin perform public.hotel_record_cleaning_task(c,p,r,gen_random_uuid(),existing,1,'assign',worker,'Stale');raise exception 'stale assignment accepted';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),1,'cleaned','Bypass');raise exception 'task bypass accepted';exception when invalid_parameter_value then null;end;
 perform set_config('hotel_test.cleaning_task',t::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000316',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000316"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000311';p uuid:='20000000-0000-0000-0000-000000000311';r uuid:='50000000-0000-0000-0000-000000000311';q jsonb;begin
 q:=public.hotel_cleaning_task_worklist(c,p);
 if (q->>'canAssign')::boolean or jsonb_array_length(q->'items')<>1 or jsonb_array_length(q->'workers')<>0 then raise exception 'worker scope wrong';end if;
 begin perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),1,'cleaned','Not started');raise exception 'unstarted completion accepted';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_record_cleaning_task(c,p,r,gen_random_uuid(),gen_random_uuid(),2,'start',null,'Wrong task');raise exception 'wrong task accepted';exception when invalid_parameter_value then null;end;
 perform public.hotel_record_cleaning_task(c,p,r,gen_random_uuid(),current_setting('hotel_test.cleaning_task')::uuid,2,'start',null,'Start');
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),1,'cleaned','Finished');
 if not exists(select 1 from jsonb_array_elements(public.hotel_cleaning_task_worklist(c,p)->'items') x where x->>'status'='inspection') then raise exception 'inspection queue missing';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000317',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000317"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000311';p uuid:='20000000-0000-0000-0000-000000000311';r uuid:='50000000-0000-0000-0000-000000000311';begin
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),2,'dirty','Failed inspection');
 perform public.hotel_record_cleaning_task(c,p,r,gen_random_uuid(),current_setting('hotel_test.cleaning_task')::uuid,5,'assign','00000000-0000-0000-0000-000000000316','Reassign');
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000316',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000316"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000311';p uuid:='20000000-0000-0000-0000-000000000311';r uuid:='50000000-0000-0000-0000-000000000311';begin
 perform public.hotel_record_cleaning_task(c,p,r,gen_random_uuid(),current_setting('hotel_test.cleaning_task')::uuid,6,'start',null,'Restart');
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),3,'cleaned','Reworked');
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000317',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000317"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000311';p uuid:='20000000-0000-0000-0000-000000000311';r uuid:='50000000-0000-0000-0000-000000000311';begin
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),4,'ready','Inspection passed');
 if not exists(select 1 from jsonb_array_elements(public.hotel_cleaning_task_worklist(c,p)->'items') x where x->>'status'='completed' and (x->>'version')::bigint=9) then raise exception 'task completion missing';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000311',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000311"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000311';p uuid:='20000000-0000-0000-0000-000000000311';r uuid:='50000000-0000-0000-0000-000000000311';a date:=(now() at time zone 'Asia/Riyadh')::date;b uuid;alloc uuid;k uuid:=gen_random_uuid();begin
 b:=public.hotel_create_priced_reservation(c,p,r,a,a+2,2,0,gen_random_uuid(),'Guest',null,'0123','direct','confirmed','60000000-0000-0000-0000-000000000311',null,23000);
 alloc:=(public.hotel_read_priced_reservation(c,p,b)->>'allocationId')::uuid;
 perform public.hotel_record_stay_action(c,p,b,alloc,gen_random_uuid(),'checkIn',true);
 perform public.hotel_record_stay_action(c,p,b,alloc,k,'checkOut',true);
 perform public.hotel_record_stay_action(c,p,b,alloc,k,'checkOut',true);
 if not exists(select 1 from jsonb_array_elements(public.hotel_cleaning_task_worklist(c,p)->'items') x where x->>'status'='queued' and x->>'room_id'=r::text) then raise exception 'checkout task missing';end if;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.cleaning_tasks where company_id='10000000-0000-0000-0000-000000000311')<>2 then raise exception 'duplicate checkout task';end if;
 if (select count(*) from hotel_private.cleaning_task_events where task_id=current_setting('hotel_test.cleaning_task')::uuid)<>9 then raise exception 'task audit count wrong';end if;
end $$;
rollback;

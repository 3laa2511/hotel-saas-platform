-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000401'),('00000000-0000-0000-0000-000000000402');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000401'),('30000000-0000-0000-0000-000000000402','00000000-0000-0000-0000-000000000402');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000401','teams-alpha','Alpha'),('10000000-0000-0000-0000-000000000402','teams-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000401','10000000-0000-0000-0000-000000000401','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000402','10000000-0000-0000-0000-000000000402','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000401'),('10000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000402');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000401','20000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000401','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000402','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000401','10000000-0000-0000-0000-000000000401','20000000-0000-0000-0000-000000000401','STD','Standard',2),
('40000000-0000-0000-0000-000000000402','10000000-0000-0000-0000-000000000402','20000000-0000-0000-0000-000000000402','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000401','10000000-0000-0000-0000-000000000401','20000000-0000-0000-0000-000000000401','40000000-0000-0000-0000-000000000401','101',2,'active'),
('50000000-0000-0000-0000-000000000402','10000000-0000-0000-0000-000000000401','20000000-0000-0000-0000-000000000401','40000000-0000-0000-0000-000000000401','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000403','10000000-0000-0000-0000-000000000402','20000000-0000-0000-0000-000000000402','40000000-0000-0000-0000-000000000402','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000403','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000404','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000405','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000403','00000000-0000-0000-0000-000000000403'),
('30000000-0000-0000-0000-000000000404','00000000-0000-0000-0000-000000000404'),
('30000000-0000-0000-0000-000000000405','00000000-0000-0000-0000-000000000405');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000401','10000000-0000-0000-0000-000000000401','20000000-0000-0000-0000-000000000401','40000000-0000-0000-0000-000000000401','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000402'),
('60000000-0000-0000-0000-000000000402','10000000-0000-0000-0000-000000000402','20000000-0000-0000-0000-000000000402','40000000-0000-0000-0000-000000000402','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000402');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000404','10000000-0000-0000-0000-000000000401','20000000-0000-0000-0000-000000000401','40000000-0000-0000-0000-000000000401','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000402','financeDirector');

insert into auth.users(id) values ('00000000-0000-0000-0000-000000000406'),('00000000-0000-0000-0000-000000000407');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000406','00000000-0000-0000-0000-000000000406'),('30000000-0000-0000-0000-000000000407','00000000-0000-0000-0000-000000000407');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000406'),('10000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000407');
insert into public.hotel_departments(id,company_id,property_id,code,name) values ('70000000-0000-0000-0000-000000000401','10000000-0000-0000-0000-000000000401','20000000-0000-0000-0000-000000000401','housekeeping','Housekeeping');
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values
('10000000-0000-0000-0000-000000000401','20000000-0000-0000-0000-000000000401','70000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000406','housekeeping'),
('10000000-0000-0000-0000-000000000401','20000000-0000-0000-0000-000000000401','70000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000407','housekeepingManager');

insert into public.hotel_limited_grants(company_id,property_id,user_id,role,subject_id) values ('10000000-0000-0000-0000-000000000401','20000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000406','maintenance','00000000-0000-0000-0000-000000000406');
-- Simulate the current time falling inside an already approved interval.
insert into hotel_private.workforce_time_off(company_id,property_id,worker_id,request_id,kind,starts_at,ends_at,reason,status,decided_by,decided_at,decision_reason,decision_request)
values('10000000-0000-0000-0000-000000000401','20000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000406',gen_random_uuid(),'leave',now()-interval '1 hour',now()+interval '1 hour','Fixture leave','approved','00000000-0000-0000-0000-000000000401',now()-interval '2 hours','Approved fixture',gen_random_uuid());
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000401',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000401"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000401';p uuid:='20000000-0000-0000-0000-000000000401';r uuid:='50000000-0000-0000-0000-000000000401';w uuid:='00000000-0000-0000-0000-000000000406';w2 uuid:='00000000-0000-0000-0000-000000000407';task uuid;k uuid:=gen_random_uuid();begin
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),0,'dirty','Needs cleaning');
 select (x->>'id')::uuid into task from jsonb_array_elements(public.hotel_cleaning_task_worklist(c,p)->'items') x where x->>'room_id'=r::text;
 begin
  perform public.hotel_record_cleaning_task(c,p,r,gen_random_uuid(),task,1,'assign',w,'Unavailable worker');
  raise exception 'unavailable individual accepted';
 exception when invalid_parameter_value then if sqlerrm<>'worker_on_approved_time_off' then raise;end if;end;
 begin
  perform public.hotel_assign_cleaning_team(c,p,r,gen_random_uuid(),task,1,w2,array[w2,w],'Unavailable team member');
  raise exception 'unavailable team accepted';
 exception when invalid_parameter_value then if sqlerrm<>'worker_on_approved_time_off' then raise;end if;end;
 if exists(select 1 from jsonb_array_elements(public.hotel_cleaning_dispatch_plan(c,p)->'workers') x where x->>'user_id'=w::text) then raise exception 'unavailable dispatch candidate';end if;
 if public.hotel_assign_cleaning_team(c,p,r,k,task,1,w2,array[w2],'Available worker')<>task then raise exception 'available worker blocked';end if;
 perform set_config('hotel_test.team_task',task::text,true);
end $$;
reset role;
-- A previously assigned worker becomes unavailable before starting.
insert into hotel_private.workforce_time_off(company_id,property_id,worker_id,request_id,kind,starts_at,ends_at,reason,status,decided_by,decided_at,decision_reason,decision_request)
values('10000000-0000-0000-0000-000000000401','20000000-0000-0000-0000-000000000401','00000000-0000-0000-0000-000000000407',gen_random_uuid(),'leave',now()-interval '1 hour',now()+interval '1 hour','Fixture leave','approved','00000000-0000-0000-0000-000000000401',now()-interval '2 hours','Approved fixture',gen_random_uuid());
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000407',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000407"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000401';p uuid:='20000000-0000-0000-0000-000000000401';r uuid:='50000000-0000-0000-0000-000000000401';task uuid:=current_setting('hotel_test.team_task')::uuid;begin
 perform public.hotel_acknowledge_cleaning_room(c,p,r,task,2,gen_random_uuid());
 begin
  perform public.hotel_record_cleaning_task(c,p,r,gen_random_uuid(),task,2,'start',null,'Begin');
  raise exception 'unavailable start accepted';
 exception when invalid_parameter_value then if sqlerrm<>'worker_on_approved_time_off' then raise;end if;end;
end $$;
reset role;
rollback;

-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000421'),('00000000-0000-0000-0000-000000000422');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000421','00000000-0000-0000-0000-000000000421'),('30000000-0000-0000-0000-000000000422','00000000-0000-0000-0000-000000000422');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000421','alert-alpha','Alpha'),('10000000-0000-0000-0000-000000000422','alert-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000421','10000000-0000-0000-0000-000000000421','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000422','10000000-0000-0000-0000-000000000422','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000421','00000000-0000-0000-0000-000000000421'),('10000000-0000-0000-0000-000000000421','00000000-0000-0000-0000-000000000422');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000421','20000000-0000-0000-0000-000000000421','00000000-0000-0000-0000-000000000421','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000421','00000000-0000-0000-0000-000000000422','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000421','10000000-0000-0000-0000-000000000421','20000000-0000-0000-0000-000000000421','STD','Standard',2),
('40000000-0000-0000-0000-000000000422','10000000-0000-0000-0000-000000000422','20000000-0000-0000-0000-000000000422','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000421','10000000-0000-0000-0000-000000000421','20000000-0000-0000-0000-000000000421','40000000-0000-0000-0000-000000000421','101',2,'active'),
('50000000-0000-0000-0000-000000000422','10000000-0000-0000-0000-000000000421','20000000-0000-0000-0000-000000000421','40000000-0000-0000-0000-000000000421','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000423','10000000-0000-0000-0000-000000000422','20000000-0000-0000-0000-000000000422','40000000-0000-0000-0000-000000000422','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000423','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000424','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000425','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000423','00000000-0000-0000-0000-000000000423'),
('30000000-0000-0000-0000-000000000424','00000000-0000-0000-0000-000000000424'),
('30000000-0000-0000-0000-000000000425','00000000-0000-0000-0000-000000000425');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000421','10000000-0000-0000-0000-000000000421','20000000-0000-0000-0000-000000000421','40000000-0000-0000-0000-000000000421','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000421','00000000-0000-0000-0000-000000000422'),
('60000000-0000-0000-0000-000000000422','10000000-0000-0000-0000-000000000422','20000000-0000-0000-0000-000000000422','40000000-0000-0000-0000-000000000422','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000421','00000000-0000-0000-0000-000000000422');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000424','10000000-0000-0000-0000-000000000421','20000000-0000-0000-0000-000000000421','40000000-0000-0000-0000-000000000421','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000421','00000000-0000-0000-0000-000000000422','financeDirector');

insert into auth.users(id) values ('00000000-0000-0000-0000-000000000426'),('00000000-0000-0000-0000-000000000427');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000426','00000000-0000-0000-0000-000000000426'),('30000000-0000-0000-0000-000000000427','00000000-0000-0000-0000-000000000427');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000421','00000000-0000-0000-0000-000000000426'),('10000000-0000-0000-0000-000000000421','00000000-0000-0000-0000-000000000427');
insert into public.hotel_departments(id,company_id,property_id,code,name) values ('70000000-0000-0000-0000-000000000421','10000000-0000-0000-0000-000000000421','20000000-0000-0000-0000-000000000421','housekeeping','Housekeeping');
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values
('10000000-0000-0000-0000-000000000421','20000000-0000-0000-0000-000000000421','70000000-0000-0000-0000-000000000421','00000000-0000-0000-0000-000000000426','housekeeping'),
('10000000-0000-0000-0000-000000000421','20000000-0000-0000-0000-000000000421','70000000-0000-0000-0000-000000000421','00000000-0000-0000-0000-000000000427','housekeepingManager');

insert into public.hotel_limited_grants(company_id,property_id,user_id,role,subject_id) values ('10000000-0000-0000-0000-000000000421','20000000-0000-0000-0000-000000000421','00000000-0000-0000-0000-000000000426','maintenance','00000000-0000-0000-0000-000000000426');

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000421',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000421"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000421';p uuid:='20000000-0000-0000-0000-000000000421';r uuid:='50000000-0000-0000-0000-000000000421';w uuid:='00000000-0000-0000-0000-000000000426';task uuid;q jsonb;begin
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),0,'dirty','Test turnover');
 select (x->>'id')::uuid into task from jsonb_array_elements(public.hotel_cleaning_task_worklist(c,p)->'items') x where x->>'room_id'=r::text;
 perform public.hotel_assign_cleaning_team(c,p,r,gen_random_uuid(),task,1,w,array[w],'Assign');
 perform set_config('hotel_test.alert_task',task::text,true);
 q:=public.hotel_cleaning_task_alerts(c,p);
 if (q->'totals'->>'newAssignment')::int<>1 or (q->>'managerView')::boolean is distinct from true then raise exception 'manager alert missing: %',q;end if;
end $$;
reset role;
update hotel_private.cleaning_task_events set occurred_at=now()-interval '16 minutes' where task_id=current_setting('hotel_test.alert_task')::uuid and action='assigned';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000426',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000426"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000421';p uuid:='20000000-0000-0000-0000-000000000421';r uuid:='50000000-0000-0000-0000-000000000421';task uuid:=current_setting('hotel_test.alert_task')::uuid;q jsonb;begin
 q:=public.hotel_cleaning_task_alerts(c,p);
 if (q->'totals'->>'receiptOverdue')::int<>1 or (q->>'managerView')::boolean is distinct from false then raise exception 'worker overdue alert missing: %',q;end if;
 perform public.hotel_acknowledge_cleaning_room(c,p,r,task,2,gen_random_uuid());
 if (public.hotel_cleaning_task_alerts(c,p)->'totals'->>'total')::int<>0 then raise exception 'receipt alert not cleared';end if;
end $$;
reset role;
update hotel_private.cleaning_task_receipts set acknowledged_at=now()-interval '16 minutes' where assignment_event_id in(select id from hotel_private.cleaning_task_events where task_id=current_setting('hotel_test.alert_task')::uuid and action='assigned');
set local role authenticated;
do $$ declare c uuid:='10000000-0000-0000-0000-000000000421';p uuid:='20000000-0000-0000-0000-000000000421';r uuid:='50000000-0000-0000-0000-000000000421';task uuid:=current_setting('hotel_test.alert_task')::uuid;begin
 if (public.hotel_cleaning_task_alerts(c,p)->'totals'->>'startOverdue')::int<>1 then raise exception 'start reminder missing';end if;
 perform public.hotel_record_cleaning_task(c,p,r,gen_random_uuid(),task,2,'start',null,'Start');
end $$;
reset role;
update hotel_private.cleaning_task_events set occurred_at=now()-interval '61 minutes' where task_id=current_setting('hotel_test.alert_task')::uuid and action='started';
set local role authenticated;
do $$ declare c uuid:='10000000-0000-0000-0000-000000000421';p uuid:='20000000-0000-0000-0000-000000000421';r uuid:='50000000-0000-0000-0000-000000000421';begin
 if (public.hotel_cleaning_task_alerts(c,p)->'totals'->>'cleaningOverdue')::int<>1 then raise exception 'cleaning reminder missing';end if;
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),1,'cleaned','Done');
 if (public.hotel_cleaning_task_alerts(c,p)->'totals'->>'total')::int<>0 then raise exception 'completed cleaning still alerted';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000422',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000422"}',true);
do $$ begin
 begin perform public.hotel_cleaning_task_alerts('10000000-0000-0000-0000-000000000421','20000000-0000-0000-0000-000000000421');raise exception 'unauthorized alerts';exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;

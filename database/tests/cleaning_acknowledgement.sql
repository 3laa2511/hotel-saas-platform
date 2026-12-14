-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000411'),('00000000-0000-0000-0000-000000000412');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000411','00000000-0000-0000-0000-000000000411'),('30000000-0000-0000-0000-000000000412','00000000-0000-0000-0000-000000000412');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000411','receipt-alpha','Alpha'),('10000000-0000-0000-0000-000000000412','receipt-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000411','10000000-0000-0000-0000-000000000411','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000412','10000000-0000-0000-0000-000000000412','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000411','00000000-0000-0000-0000-000000000411'),('10000000-0000-0000-0000-000000000411','00000000-0000-0000-0000-000000000412');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000411','20000000-0000-0000-0000-000000000411','00000000-0000-0000-0000-000000000411','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000411','00000000-0000-0000-0000-000000000412','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000411','10000000-0000-0000-0000-000000000411','20000000-0000-0000-0000-000000000411','STD','Standard',2),
('40000000-0000-0000-0000-000000000412','10000000-0000-0000-0000-000000000412','20000000-0000-0000-0000-000000000412','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000411','10000000-0000-0000-0000-000000000411','20000000-0000-0000-0000-000000000411','40000000-0000-0000-0000-000000000411','101',2,'active'),
('50000000-0000-0000-0000-000000000412','10000000-0000-0000-0000-000000000411','20000000-0000-0000-0000-000000000411','40000000-0000-0000-0000-000000000411','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000413','10000000-0000-0000-0000-000000000412','20000000-0000-0000-0000-000000000412','40000000-0000-0000-0000-000000000412','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000413','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000414','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000415','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000413','00000000-0000-0000-0000-000000000413'),
('30000000-0000-0000-0000-000000000414','00000000-0000-0000-0000-000000000414'),
('30000000-0000-0000-0000-000000000415','00000000-0000-0000-0000-000000000415');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000411','10000000-0000-0000-0000-000000000411','20000000-0000-0000-0000-000000000411','40000000-0000-0000-0000-000000000411','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000411','00000000-0000-0000-0000-000000000412'),
('60000000-0000-0000-0000-000000000412','10000000-0000-0000-0000-000000000412','20000000-0000-0000-0000-000000000412','40000000-0000-0000-0000-000000000412','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000411','00000000-0000-0000-0000-000000000412');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000414','10000000-0000-0000-0000-000000000411','20000000-0000-0000-0000-000000000411','40000000-0000-0000-0000-000000000411','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000411','00000000-0000-0000-0000-000000000412','financeDirector');

insert into auth.users(id) values ('00000000-0000-0000-0000-000000000416'),('00000000-0000-0000-0000-000000000417');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000416','00000000-0000-0000-0000-000000000416'),('30000000-0000-0000-0000-000000000417','00000000-0000-0000-0000-000000000417');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000411','00000000-0000-0000-0000-000000000416'),('10000000-0000-0000-0000-000000000411','00000000-0000-0000-0000-000000000417');
insert into public.hotel_departments(id,company_id,property_id,code,name) values ('70000000-0000-0000-0000-000000000411','10000000-0000-0000-0000-000000000411','20000000-0000-0000-0000-000000000411','housekeeping','Housekeeping');
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values
('10000000-0000-0000-0000-000000000411','20000000-0000-0000-0000-000000000411','70000000-0000-0000-0000-000000000411','00000000-0000-0000-0000-000000000416','housekeeping'),
('10000000-0000-0000-0000-000000000411','20000000-0000-0000-0000-000000000411','70000000-0000-0000-0000-000000000411','00000000-0000-0000-0000-000000000417','housekeepingManager');

insert into public.hotel_limited_grants(company_id,property_id,user_id,role,subject_id) values ('10000000-0000-0000-0000-000000000411','20000000-0000-0000-0000-000000000411','00000000-0000-0000-0000-000000000416','maintenance','00000000-0000-0000-0000-000000000416');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000411',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000411"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000411';p uuid:='20000000-0000-0000-0000-000000000411';r uuid:='50000000-0000-0000-0000-000000000411';r2 uuid:='50000000-0000-0000-0000-000000000414';w uuid:='00000000-0000-0000-0000-000000000416';w2 uuid:='00000000-0000-0000-0000-000000000417';t uuid;k uuid:=gen_random_uuid();task uuid;begin
 t:=public.hotel_maintenance_action(c,p,r2,gen_random_uuid(),null,0,'report','Plumbing','routine',null);
 if public.hotel_assign_external_maintenance(c,p,t,k,1,'Vendor','External technician',4,'Outside specialist')<>t or public.hotel_assign_external_maintenance(c,p,t,k,1,'Vendor','External technician',4,'Outside specialist')<>t then raise exception 'external replay failed';end if;
 begin perform public.hotel_assign_maintenance_ticket(c,p,t,gen_random_uuid(),1,0,w,4,'Internal');raise exception 'double assignment accepted';exception when invalid_parameter_value then null;end;
 if jsonb_array_length(public.hotel_maintenance_assignment_worklist(c,p)->'items')<>0 then raise exception 'external in internal queue';end if;
 perform public.hotel_maintenance_action(c,p,r2,gen_random_uuid(),t,1,'start','Vendor arrived',null,null);
 perform public.hotel_maintenance_action(c,p,r2,gen_random_uuid(),t,2,'repair','Manager verified vendor repair',null,null);
 if not exists(select 1 from jsonb_array_elements(public.hotel_external_maintenance_worklist(c,p)->'items') x where x->>'id'=t::text and x->>'technician_name'='External technician' and x->>'recorded_by'=auth.uid()::text) then raise exception 'external evidence missing';end if;
 perform public.hotel_register_operational_staff_label(c,p,w,'Cleaner A');
 perform public.hotel_register_operational_staff_label(c,p,w2,'Cleaner B');
 if public.hotel_register_operational_staff_label(c,p,w,'Cleaner A')<>w then raise exception 'name replay failed';end if;
 begin perform public.hotel_register_operational_staff_label(c,p,w,'Changed name');raise exception 'label overwrite accepted';exception when invalid_parameter_value then null;end;
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),0,'dirty','Needs cleaning');
 select (x->>'id')::uuid into task from jsonb_array_elements(public.hotel_cleaning_task_worklist(c,p)->'items') x where x->>'room_id'=r::text;
 k:=gen_random_uuid();
 perform public.hotel_assign_cleaning_team(c,p,r,k,task,1,w,array[w,w2],'Team');
 if public.hotel_assign_cleaning_team(c,p,r,k,task,1,w,array[w2,w],'Team')<>task then raise exception 'team replay failed';end if;
 begin perform public.hotel_assign_cleaning_team(c,p,r,k,task,1,w,array[w],'Team');raise exception 'modified team accepted';exception when invalid_parameter_value then null;end;
 if not exists(select 1 from jsonb_array_elements(public.hotel_daily_room_board(c,p,null,null,null)->'items') x where x->>'room_id'=r::text and x->>'cleaning_status'='assigned' and x->>'cleaning_acknowledged_at' is null) then raise exception 'board assignment state missing';end if;
 perform set_config('hotel_test.receipt_task',task::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000416',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000416"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000411';p uuid:='20000000-0000-0000-0000-000000000411';r uuid:='50000000-0000-0000-0000-000000000411';task uuid:=current_setting('hotel_test.receipt_task')::uuid;w uuid:='00000000-0000-0000-0000-000000000416';w2 uuid:='00000000-0000-0000-0000-000000000417';k uuid:=gen_random_uuid();e uuid;begin
 begin perform public.hotel_record_cleaning_task(c,p,r,gen_random_uuid(),task,2,'start',null,'Missing receipt');raise exception 'start without receipt accepted';exception when invalid_parameter_value then if sqlerrm<>'room_acknowledgement_required' then raise;end if;end;
 if public.hotel_acknowledge_cleaning_room(c,p,r,task,2,k)<>task or public.hotel_acknowledge_cleaning_room(c,p,r,task,2,k)<>task then raise exception 'ack replay failed';end if;
 if not exists(select 1 from jsonb_array_elements(public.hotel_cleaning_task_worklist(c,p)->'items') x where x->>'id'=task::text and x->>'my_acknowledged_at' is not null and x->>'lead_acknowledged_at' is not null) then raise exception 'receipt missing';end if;
 perform public.hotel_record_cleaning_task(c,p,r,gen_random_uuid(),task,2,'start',null,'Begin');
 if public.hotel_acknowledge_cleaning_room(c,p,r,task,2,k)<>task then raise exception 'ack replay after start failed';end if;
 k:=gen_random_uuid();
 begin perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),1,'cleaned','Bypass team');raise exception 'missing attestation accepted';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_complete_cleaning_team(c,p,r,task,gen_random_uuid(),3,1,array[w,gen_random_uuid()],'Fake');raise exception 'foreign participant accepted';exception when invalid_parameter_value then null;end;
 e:=public.hotel_complete_cleaning_team(c,p,r,task,k,3,1,array[w,w2],'Both performed work');
 if public.hotel_complete_cleaning_team(c,p,r,task,k,3,1,array[w2,w],'Both performed work')<>e then raise exception 'completion replay failed';end if;
 begin perform public.hotel_cleaning_execution_history(c,p);raise exception 'worker saw manager report';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000417',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000417"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000411';p uuid:='20000000-0000-0000-0000-000000000411';r uuid:='50000000-0000-0000-0000-000000000411';q jsonb;begin
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),2,'ready','Verified');
 q:=public.hotel_cleaning_execution_history(c,p);
 if (q->>'executionCount')::int<>1 or jsonb_array_length(q->'items'->0->'actual_members')<>2 or not exists(select 1 from jsonb_array_elements(q->'items'->0->'participants') x where x->>'name'='Cleaner A') or not exists(select 1 from jsonb_array_elements(q->'items'->0->'participants') x where x->>'name'='Cleaner B') or q->'items'->0->>'inspector_name'<>'Cleaner B' or q->'items'->0->>'inspection'<>'approved' or q->'items'->0->>'inspected_by'<>auth.uid()::text or (q->'items'->0->>'elapsed_minutes')::numeric<0 then raise exception 'team evidence mismatch: %',q;end if;
end $$;
reset role;
rollback;

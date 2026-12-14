-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000391'),('00000000-0000-0000-0000-000000000392');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000391','00000000-0000-0000-0000-000000000391'),('30000000-0000-0000-0000-000000000392','00000000-0000-0000-0000-000000000392');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000391','assignment-alpha','Alpha'),('10000000-0000-0000-0000-000000000392','assignment-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000391','10000000-0000-0000-0000-000000000391','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000392','10000000-0000-0000-0000-000000000392','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000391','00000000-0000-0000-0000-000000000391'),('10000000-0000-0000-0000-000000000391','00000000-0000-0000-0000-000000000392');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000391','20000000-0000-0000-0000-000000000391','00000000-0000-0000-0000-000000000391','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000391','00000000-0000-0000-0000-000000000392','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000391','10000000-0000-0000-0000-000000000391','20000000-0000-0000-0000-000000000391','STD','Standard',2),
('40000000-0000-0000-0000-000000000392','10000000-0000-0000-0000-000000000392','20000000-0000-0000-0000-000000000392','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000391','10000000-0000-0000-0000-000000000391','20000000-0000-0000-0000-000000000391','40000000-0000-0000-0000-000000000391','101',2,'active'),
('50000000-0000-0000-0000-000000000392','10000000-0000-0000-0000-000000000391','20000000-0000-0000-0000-000000000391','40000000-0000-0000-0000-000000000391','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000393','10000000-0000-0000-0000-000000000392','20000000-0000-0000-0000-000000000392','40000000-0000-0000-0000-000000000392','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000393','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000394','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000395','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000393','00000000-0000-0000-0000-000000000393'),
('30000000-0000-0000-0000-000000000394','00000000-0000-0000-0000-000000000394'),
('30000000-0000-0000-0000-000000000395','00000000-0000-0000-0000-000000000395');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000391','10000000-0000-0000-0000-000000000391','20000000-0000-0000-0000-000000000391','40000000-0000-0000-0000-000000000391','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000391','00000000-0000-0000-0000-000000000392'),
('60000000-0000-0000-0000-000000000392','10000000-0000-0000-0000-000000000392','20000000-0000-0000-0000-000000000392','40000000-0000-0000-0000-000000000392','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000391','00000000-0000-0000-0000-000000000392');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000394','10000000-0000-0000-0000-000000000391','20000000-0000-0000-0000-000000000391','40000000-0000-0000-0000-000000000391','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000391','00000000-0000-0000-0000-000000000392','financeDirector');

insert into auth.users(id) values ('00000000-0000-0000-0000-000000000396');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000396','00000000-0000-0000-0000-000000000396');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000391','00000000-0000-0000-0000-000000000396');
insert into public.hotel_departments(id,company_id,property_id,code,name) values ('70000000-0000-0000-0000-000000000391','10000000-0000-0000-0000-000000000391','20000000-0000-0000-0000-000000000391','maintenance','Maintenance');
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values ('10000000-0000-0000-0000-000000000391','20000000-0000-0000-0000-000000000391','70000000-0000-0000-0000-000000000391','00000000-0000-0000-0000-000000000396','maintenanceManager');

insert into auth.users(id) values ('00000000-0000-0000-0000-000000000397'),('00000000-0000-0000-0000-000000000398');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000397','00000000-0000-0000-0000-000000000397'),('30000000-0000-0000-0000-000000000398','00000000-0000-0000-0000-000000000398');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000391','00000000-0000-0000-0000-000000000397'),('10000000-0000-0000-0000-000000000391','00000000-0000-0000-0000-000000000398');
insert into public.hotel_limited_grants(company_id,property_id,user_id,role,subject_id) values
('10000000-0000-0000-0000-000000000391','20000000-0000-0000-0000-000000000391','00000000-0000-0000-0000-000000000397','maintenance','00000000-0000-0000-0000-000000000397'),
('10000000-0000-0000-0000-000000000391','20000000-0000-0000-0000-000000000391','00000000-0000-0000-0000-000000000398','maintenance','00000000-0000-0000-0000-000000000398');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000391',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000391"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000391';p uuid:='20000000-0000-0000-0000-000000000391';r uuid:='50000000-0000-0000-0000-000000000391';t uuid;k uuid:=gen_random_uuid();w uuid:='00000000-0000-0000-0000-000000000397';q jsonb;begin
 t:=public.hotel_maintenance_action(c,p,r,gen_random_uuid(),null,0,'report','Cooling fault','routine',null);
 perform set_config('hotel_test.assigned_ticket',t::text,true);
 begin perform public.hotel_assign_maintenance_ticket(c,p,t,gen_random_uuid(),1,0,'00000000-0000-0000-0000-000000000392',4,'Invalid worker');raise exception 'ineligible assignment';exception when invalid_parameter_value then null;end;
 if public.hotel_assign_maintenance_ticket(c,p,t,k,1,0,w,4,'Assign')<>t or public.hotel_assign_maintenance_ticket(c,p,t,k,1,0,w,4,'Assign')<>t then raise exception 'assignment replay mismatch';end if;
 begin perform public.hotel_assign_maintenance_ticket(c,p,t,k,1,0,w,5,'Assign');raise exception 'changed replay accepted';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_assign_maintenance_ticket(c,p,t,gen_random_uuid(),1,0,w,4,'Stale');raise exception 'stale assignment accepted';exception when invalid_parameter_value then null;end;
 perform public.hotel_assign_maintenance_ticket(c,p,t,gen_random_uuid(),1,1,'00000000-0000-0000-0000-000000000398',2,'Reassign before start');
 begin perform public.hotel_maintenance_action(c,p,r,gen_random_uuid(),t,1,'start','Manager bypass',null,null);raise exception 'manager bypass';exception when insufficient_privilege then null;end;
 q:=public.hotel_maintenance_assignment_worklist(c,p);
 if not (q->>'canAssign')::boolean or jsonb_array_length(q->'workers')<>2 or jsonb_array_length(q->'items')<>1 then raise exception 'manager worklist mismatch';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000397',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000397"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000391';p uuid:='20000000-0000-0000-0000-000000000391';r uuid:='50000000-0000-0000-0000-000000000391';t uuid:=current_setting('hotel_test.assigned_ticket')::uuid;begin
 if jsonb_array_length(public.hotel_maintenance_assignment_worklist(c,p)->'items')<>0 then raise exception 'foreign assignment exposed';end if;
 begin perform public.hotel_maintenance_action(c,p,r,gen_random_uuid(),t,1,'start','Not assigned',null,null);raise exception 'former assignee started';exception when insufficient_privilege then null;end;
 begin perform public.hotel_technician_performance(c,p,null,null);raise exception 'technician accessed manager report';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000398',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000398"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000391';p uuid:='20000000-0000-0000-0000-000000000391';r uuid:='50000000-0000-0000-0000-000000000391';t uuid:=current_setting('hotel_test.assigned_ticket')::uuid;q jsonb;k uuid:=gen_random_uuid();begin
 q:=public.hotel_maintenance_assignment_worklist(c,p);
 if (q->>'canAssign')::boolean or jsonb_array_length(q->'workers')<>0 or jsonb_array_length(q->'items')<>1 or not (q->'items'->0->>'assigned_to_me')::boolean then raise exception 'worker worklist mismatch';end if;
 begin perform public.hotel_maintenance_action(c,p,r,gen_random_uuid(),t,1,'block','Unauthorized',null,'outOfOrder');raise exception 'technician blocked sales';exception when insufficient_privilege then null;end;
 perform public.hotel_maintenance_action(c,p,r,k,t,1,'start','Start',null,null);
 perform public.hotel_maintenance_action(c,p,r,k,t,1,'start','Start',null,null);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000391',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000391"}',true);
do $$ begin
 begin perform public.hotel_assign_maintenance_ticket('10000000-0000-0000-0000-000000000391','20000000-0000-0000-0000-000000000391',current_setting('hotel_test.assigned_ticket')::uuid,gen_random_uuid(),2,2,'00000000-0000-0000-0000-000000000397',4,'After start');raise exception 'mid-repair reassignment';exception when invalid_parameter_value then null;end;
end $$;
reset role;
update hotel_private.maintenance_assignments set assigned_at=now()-interval '3 hours',due_at=now()-interval '1 hour' where ticket_id=current_setting('hotel_test.assigned_ticket')::uuid;
set local role authenticated;
do $$ declare q jsonb;begin
 q:=public.hotel_technician_performance('10000000-0000-0000-0000-000000000391','20000000-0000-0000-0000-000000000391',null,null);
 if (q->'items'->0->>'overdue_now')::int<>1 then raise exception 'overdue metric missing';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000398',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000398"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000391';p uuid:='20000000-0000-0000-0000-000000000391';r uuid:='50000000-0000-0000-0000-000000000391';t uuid:=current_setting('hotel_test.assigned_ticket')::uuid;begin
 perform public.hotel_maintenance_action(c,p,r,gen_random_uuid(),t,2,'repair','Fixed',null,null);
 begin perform public.hotel_maintenance_action(c,p,r,gen_random_uuid(),t,3,'close','Not authorized',null,null);raise exception 'technician closed ticket';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000391',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000391"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000391';p uuid:='20000000-0000-0000-0000-000000000391';q jsonb;begin
 q:=public.hotel_technician_performance(c,p,null,null);
 if (q->'items'->0->>'repaired_period')::int<>1 or (q->'items'->0->>'on_time_period')::int<>0 or (q->'items'->0->>'overdue_now')::int<>0 then raise exception 'performance mismatch: %',q;end if;
 perform public.hotel_maintenance_action(c,p,'50000000-0000-0000-0000-000000000391',gen_random_uuid(),current_setting('hotel_test.assigned_ticket')::uuid,3,'close','Verified',null,null);
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.maintenance_assignment_events where ticket_id=current_setting('hotel_test.assigned_ticket')::uuid)<>2 then raise exception 'assignment audit mismatch';end if;
end $$;
rollback;

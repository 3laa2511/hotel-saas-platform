-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000431'),('00000000-0000-0000-0000-000000000432');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000431','00000000-0000-0000-0000-000000000431'),('30000000-0000-0000-0000-000000000432','00000000-0000-0000-0000-000000000432');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000431','worker-alpha','Alpha'),('10000000-0000-0000-0000-000000000432','worker-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000431','10000000-0000-0000-0000-000000000431','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000432','10000000-0000-0000-0000-000000000432','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000431','00000000-0000-0000-0000-000000000431'),('10000000-0000-0000-0000-000000000431','00000000-0000-0000-0000-000000000432');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000431','20000000-0000-0000-0000-000000000431','00000000-0000-0000-0000-000000000431','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000431','00000000-0000-0000-0000-000000000432','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000431','10000000-0000-0000-0000-000000000431','20000000-0000-0000-0000-000000000431','STD','Standard',2),
('40000000-0000-0000-0000-000000000432','10000000-0000-0000-0000-000000000432','20000000-0000-0000-0000-000000000432','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000431','10000000-0000-0000-0000-000000000431','20000000-0000-0000-0000-000000000431','40000000-0000-0000-0000-000000000431','101',2,'active'),
('50000000-0000-0000-0000-000000000432','10000000-0000-0000-0000-000000000431','20000000-0000-0000-0000-000000000431','40000000-0000-0000-0000-000000000431','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000433','10000000-0000-0000-0000-000000000432','20000000-0000-0000-0000-000000000432','40000000-0000-0000-0000-000000000432','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000433','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000434','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000435','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000433','00000000-0000-0000-0000-000000000433'),
('30000000-0000-0000-0000-000000000434','00000000-0000-0000-0000-000000000434'),
('30000000-0000-0000-0000-000000000435','00000000-0000-0000-0000-000000000435');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000431','10000000-0000-0000-0000-000000000431','20000000-0000-0000-0000-000000000431','40000000-0000-0000-0000-000000000431','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000431','00000000-0000-0000-0000-000000000432'),
('60000000-0000-0000-0000-000000000432','10000000-0000-0000-0000-000000000432','20000000-0000-0000-0000-000000000432','40000000-0000-0000-0000-000000000432','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000431','00000000-0000-0000-0000-000000000432');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000434','10000000-0000-0000-0000-000000000431','20000000-0000-0000-0000-000000000431','40000000-0000-0000-0000-000000000431','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000431','00000000-0000-0000-0000-000000000432','financeDirector');

insert into auth.users(id) values ('00000000-0000-0000-0000-000000000436'),('00000000-0000-0000-0000-000000000437');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000436','00000000-0000-0000-0000-000000000436'),('30000000-0000-0000-0000-000000000437','00000000-0000-0000-0000-000000000437');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000431','00000000-0000-0000-0000-000000000436'),('10000000-0000-0000-0000-000000000431','00000000-0000-0000-0000-000000000437');
insert into public.hotel_departments(id,company_id,property_id,code,name) values ('70000000-0000-0000-0000-000000000431','10000000-0000-0000-0000-000000000431','20000000-0000-0000-0000-000000000431','housekeeping','Housekeeping');
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values
('10000000-0000-0000-0000-000000000431','20000000-0000-0000-0000-000000000431','70000000-0000-0000-0000-000000000431','00000000-0000-0000-0000-000000000436','housekeeping'),
('10000000-0000-0000-0000-000000000431','20000000-0000-0000-0000-000000000431','70000000-0000-0000-0000-000000000431','00000000-0000-0000-0000-000000000437','housekeepingManager');

insert into public.hotel_limited_grants(company_id,property_id,user_id,role,subject_id) values ('10000000-0000-0000-0000-000000000431','20000000-0000-0000-0000-000000000431','00000000-0000-0000-0000-000000000436','maintenance','00000000-0000-0000-0000-000000000436');


set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000431',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000431"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000431';p uuid:='20000000-0000-0000-0000-000000000431';r uuid:='50000000-0000-0000-0000-000000000431';r2 uuid:='50000000-0000-0000-0000-000000000434';w uuid:='00000000-0000-0000-0000-000000000436';w2 uuid:='00000000-0000-0000-0000-000000000437';t uuid;begin
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),0,'dirty','Turnover');
 select (x->>'id')::uuid into t from jsonb_array_elements(public.hotel_cleaning_task_worklist(c,p)->'items') x where x->>'room_id'=r::text;
 perform public.hotel_assign_cleaning_team(c,p,r,gen_random_uuid(),t,1,w,array[w],'Worker task');
 perform set_config('hotel_test.worker_task',t::text,true);
 perform public.hotel_record_room_readiness(c,p,r2,gen_random_uuid(),0,'dirty','Turnover');
 select (x->>'id')::uuid into t from jsonb_array_elements(public.hotel_cleaning_task_worklist(c,p)->'items') x where x->>'room_id'=r2::text;
 perform public.hotel_assign_cleaning_team(c,p,r2,gen_random_uuid(),t,1,w2,array[w2],'Supervisor task');
 perform set_config('hotel_test.supervisor_task',t::text,true);
 if (public.hotel_cleaning_task_worklist(c,p)->>'taskCount')::int<>2 then raise exception 'manager list mismatch';end if;
 begin perform public.hotel_worker_cleaning_worklist(c,p);raise exception 'non-cleaner allowed into worker portal';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000436',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000436"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000431';p uuid:='20000000-0000-0000-0000-000000000431';q jsonb;begin
 q:=public.hotel_worker_cleaning_worklist(c,p);
 if (q->>'canAssign')::boolean or (q->>'taskCount')::int<>1 or q->'items'->0->>'id'<>current_setting('hotel_test.worker_task') or jsonb_array_length(q->'workers')<>0 or jsonb_array_length(q->'candidates')<>0 then raise exception 'worker privacy mismatch: %',q;end if;
 q:=public.hotel_worker_cleaning_alerts(c,p);
 if (q->>'managerView')::boolean or (q->'totals'->>'total')::int<>1 or q->'items'->0->>'task_id'<>current_setting('hotel_test.worker_task') then raise exception 'worker alert scope mismatch';end if;
 begin perform public.hotel_worker_cleaning_worklist('10000000-0000-0000-0000-000000000432','20000000-0000-0000-0000-000000000432');raise exception 'cross tenant worker read';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000437',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000437"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000431';p uuid:='20000000-0000-0000-0000-000000000431';q jsonb;begin
 if (public.hotel_cleaning_task_worklist(c,p)->>'taskCount')::int<>2 then raise exception 'supervisor management list mismatch';end if;
 q:=public.hotel_worker_cleaning_worklist(c,p);
 if (q->>'canAssign')::boolean or (q->>'taskCount')::int<>1 or q->'items'->0->>'id'<>current_setting('hotel_test.supervisor_task') then raise exception 'supervisor worker-mode leakage';end if;
 q:=public.hotel_worker_cleaning_alerts(c,p);
 if (q->>'managerView')::boolean or (q->'totals'->>'total')::int<>1 or q->'items'->0->>'task_id'<>current_setting('hotel_test.supervisor_task') then raise exception 'supervisor worker alert leakage';end if;
end $$;
reset role;
rollback;

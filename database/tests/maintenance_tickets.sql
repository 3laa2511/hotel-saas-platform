-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000321'),('00000000-0000-0000-0000-000000000322');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000321','00000000-0000-0000-0000-000000000321'),('30000000-0000-0000-0000-000000000322','00000000-0000-0000-0000-000000000322');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000321','maintenance-alpha','Alpha'),('10000000-0000-0000-0000-000000000322','maintenance-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000321','10000000-0000-0000-0000-000000000321','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000322','10000000-0000-0000-0000-000000000322','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000321','00000000-0000-0000-0000-000000000321'),('10000000-0000-0000-0000-000000000321','00000000-0000-0000-0000-000000000322');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000321','20000000-0000-0000-0000-000000000321','00000000-0000-0000-0000-000000000321','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000321','00000000-0000-0000-0000-000000000322','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000321','10000000-0000-0000-0000-000000000321','20000000-0000-0000-0000-000000000321','STD','Standard',2),
('40000000-0000-0000-0000-000000000322','10000000-0000-0000-0000-000000000322','20000000-0000-0000-0000-000000000322','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000321','10000000-0000-0000-0000-000000000321','20000000-0000-0000-0000-000000000321','40000000-0000-0000-0000-000000000321','101',2,'active'),
('50000000-0000-0000-0000-000000000322','10000000-0000-0000-0000-000000000321','20000000-0000-0000-0000-000000000321','40000000-0000-0000-0000-000000000321','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000323','10000000-0000-0000-0000-000000000322','20000000-0000-0000-0000-000000000322','40000000-0000-0000-0000-000000000322','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000323','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000324','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000325','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000323','00000000-0000-0000-0000-000000000323'),
('30000000-0000-0000-0000-000000000324','00000000-0000-0000-0000-000000000324'),
('30000000-0000-0000-0000-000000000325','00000000-0000-0000-0000-000000000325');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000321','10000000-0000-0000-0000-000000000321','20000000-0000-0000-0000-000000000321','40000000-0000-0000-0000-000000000321','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000321','00000000-0000-0000-0000-000000000322'),
('60000000-0000-0000-0000-000000000322','10000000-0000-0000-0000-000000000322','20000000-0000-0000-0000-000000000322','40000000-0000-0000-0000-000000000322','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000321','00000000-0000-0000-0000-000000000322');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000324','10000000-0000-0000-0000-000000000321','20000000-0000-0000-0000-000000000321','40000000-0000-0000-0000-000000000321','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000321','00000000-0000-0000-0000-000000000322','financeDirector');

insert into auth.users(id) values ('00000000-0000-0000-0000-000000000326');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000326','00000000-0000-0000-0000-000000000326');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000321','00000000-0000-0000-0000-000000000326');
insert into public.hotel_departments(id,company_id,property_id,code,name) values ('70000000-0000-0000-0000-000000000321','10000000-0000-0000-0000-000000000321','20000000-0000-0000-0000-000000000321','maintenance','Maintenance');
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values ('10000000-0000-0000-0000-000000000321','20000000-0000-0000-0000-000000000321','70000000-0000-0000-0000-000000000321','00000000-0000-0000-0000-000000000326','maintenanceManager');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000321',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000321"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000321';p uuid:='20000000-0000-0000-0000-000000000321';r uuid:='50000000-0000-0000-0000-000000000321';free uuid:='50000000-0000-0000-0000-000000000324';a date:=(now() at time zone 'Asia/Riyadh')::date;b uuid;alloc uuid;t uuid;k uuid:=gen_random_uuid();begin
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),0,'cleaned','Initial cleaning');
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),1,'ready','Initial inspection');
 perform public.hotel_record_room_readiness(c,p,free,gen_random_uuid(),0,'cleaned','Initial cleaning');
 perform public.hotel_record_room_readiness(c,p,free,gen_random_uuid(),1,'ready','Initial inspection');
 b:=public.hotel_create_priced_reservation(c,p,r,a,a+2,2,0,gen_random_uuid(),'Guest',null,'0123','direct','confirmed','60000000-0000-0000-0000-000000000321',null,23000);
 alloc:=(public.hotel_read_priced_reservation(c,p,b)->>'allocationId')::uuid;
 t:=public.hotel_maintenance_action(c,p,r,k,null,0,'report','Electrical fault','urgent',null);
 if public.hotel_maintenance_action(c,p,r,k,null,0,'report','Electrical fault','urgent',null)<>t then raise exception 'report replay failed';end if;
 begin perform public.hotel_maintenance_action(c,p,r,gen_random_uuid(),t,1,'block','Suspend',null,'outOfOrder');raise exception 'booked room blocked';exception when invalid_parameter_value then if sqlerrm<>'room_has_occupancy_or_booked_nights' then raise;end if;end;
 begin perform public.hotel_record_stay_action(c,p,b,alloc,gen_random_uuid(),'checkIn',true);raise exception 'urgent room admitted';exception when invalid_parameter_value then if sqlerrm<>'urgent_maintenance_review_required' then raise;end if;end;
 perform set_config('hotel_test.maintenance_booked',t::text,true);perform set_config('hotel_test.maintenance_res',b::text,true);perform set_config('hotel_test.maintenance_alloc',alloc::text,true);
 t:=public.hotel_maintenance_action(c,p,free,gen_random_uuid(),null,0,'report','Plumbing fault','routine',null);
 perform public.hotel_maintenance_action(c,p,free,gen_random_uuid(),t,1,'block','Suspend',null,'outOfService');
 begin perform public.hotel_create_priced_reservation(c,p,free,a,a+1,1,0,gen_random_uuid(),'Test',null,'0123','direct','confirmed','60000000-0000-0000-0000-000000000321',null,11500);raise exception 'suspended room sold';exception when invalid_parameter_value then null;end;
 perform set_config('hotel_test.maintenance_free',t::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000326',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000326"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000321';p uuid:='20000000-0000-0000-0000-000000000321';r uuid:='50000000-0000-0000-0000-000000000321';free uuid:='50000000-0000-0000-0000-000000000324';t uuid:=current_setting('hotel_test.maintenance_free')::uuid;b uuid:=current_setting('hotel_test.maintenance_booked')::uuid;begin
 begin perform public.hotel_maintenance_action(c,p,free,gen_random_uuid(),t,2,'close','Unauthorized',null,null);raise exception 'maintenance manager controlled inventory';exception when insufficient_privilege then null;end;
 perform public.hotel_maintenance_action(c,p,free,gen_random_uuid(),t,2,'start','Start',null,null);
 begin perform public.hotel_maintenance_action(c,p,free,gen_random_uuid(),gen_random_uuid(),3,'repair','Wrong ticket',null,null);raise exception 'wrong ticket accepted';exception when invalid_parameter_value then null;end;
 perform public.hotel_maintenance_action(c,p,free,gen_random_uuid(),t,3,'repair','Fixed',null,null);
 perform public.hotel_maintenance_action(c,p,r,gen_random_uuid(),b,1,'start','Start',null,null);
 perform public.hotel_maintenance_action(c,p,r,gen_random_uuid(),b,2,'repair','Fixed',null,null);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000321',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000321"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000321';p uuid:='20000000-0000-0000-0000-000000000321';r uuid:='50000000-0000-0000-0000-000000000321';free uuid:='50000000-0000-0000-0000-000000000324';t uuid:=current_setting('hotel_test.maintenance_free')::uuid;k uuid:=gen_random_uuid();begin
 perform public.hotel_maintenance_action(c,p,free,k,t,4,'close','Verified repair',null,null);
 perform public.hotel_maintenance_action(c,p,free,k,t,4,'close','Verified repair',null,null);
 if not exists(select 1 from jsonb_array_elements(public.hotel_housekeeping_worklist(c,p)->'items') x where x->>'room_id'=free::text and x->>'state'='dirty' and x->>'inventory_status'='active') then raise exception 'release readiness mismatch';end if;
 if not exists(select 1 from jsonb_array_elements(public.hotel_cleaning_task_worklist(c,p)->'items') x where x->>'room_id'=free::text and x->>'status'='queued') then raise exception 'release cleaning task missing';end if;
 perform public.hotel_maintenance_action(c,p,r,gen_random_uuid(),current_setting('hotel_test.maintenance_booked')::uuid,3,'close','Verified repair',null,null);
 perform public.hotel_record_stay_action(c,p,current_setting('hotel_test.maintenance_res')::uuid,current_setting('hotel_test.maintenance_alloc')::uuid,gen_random_uuid(),'checkIn',true);
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.maintenance_ticket_events where company_id='10000000-0000-0000-0000-000000000321')<>9 then raise exception 'maintenance event count mismatch';end if;
 if (select count(*) from hotel_private.room_nights where company_id='10000000-0000-0000-0000-000000000321')<>2 then raise exception 'booked nights altered';end if;
end $$;
rollback;

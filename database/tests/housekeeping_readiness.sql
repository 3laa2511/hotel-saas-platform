-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000301'),('00000000-0000-0000-0000-000000000302');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000301','00000000-0000-0000-0000-000000000301'),('30000000-0000-0000-0000-000000000302','00000000-0000-0000-0000-000000000302');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000301','readiness-alpha','Alpha'),('10000000-0000-0000-0000-000000000302','readiness-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000301','10000000-0000-0000-0000-000000000301','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000302','10000000-0000-0000-0000-000000000302','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000301','00000000-0000-0000-0000-000000000301'),('10000000-0000-0000-0000-000000000301','00000000-0000-0000-0000-000000000302');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000301','20000000-0000-0000-0000-000000000301','00000000-0000-0000-0000-000000000301','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000301','00000000-0000-0000-0000-000000000302','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000301','10000000-0000-0000-0000-000000000301','20000000-0000-0000-0000-000000000301','STD','Standard',2),
('40000000-0000-0000-0000-000000000302','10000000-0000-0000-0000-000000000302','20000000-0000-0000-0000-000000000302','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000301','10000000-0000-0000-0000-000000000301','20000000-0000-0000-0000-000000000301','40000000-0000-0000-0000-000000000301','101',2,'active'),
('50000000-0000-0000-0000-000000000302','10000000-0000-0000-0000-000000000301','20000000-0000-0000-0000-000000000301','40000000-0000-0000-0000-000000000301','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000303','10000000-0000-0000-0000-000000000302','20000000-0000-0000-0000-000000000302','40000000-0000-0000-0000-000000000302','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000303','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000304','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000305','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000303','00000000-0000-0000-0000-000000000303'),
('30000000-0000-0000-0000-000000000304','00000000-0000-0000-0000-000000000304'),
('30000000-0000-0000-0000-000000000305','00000000-0000-0000-0000-000000000305');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000301','10000000-0000-0000-0000-000000000301','20000000-0000-0000-0000-000000000301','40000000-0000-0000-0000-000000000301','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000301','00000000-0000-0000-0000-000000000302'),
('60000000-0000-0000-0000-000000000302','10000000-0000-0000-0000-000000000302','20000000-0000-0000-0000-000000000302','40000000-0000-0000-0000-000000000302','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000301','00000000-0000-0000-0000-000000000302');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000304','10000000-0000-0000-0000-000000000301','20000000-0000-0000-0000-000000000301','40000000-0000-0000-0000-000000000301','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000301','00000000-0000-0000-0000-000000000302','financeDirector');

insert into auth.users(id) values ('00000000-0000-0000-0000-000000000306'),('00000000-0000-0000-0000-000000000307');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000306','00000000-0000-0000-0000-000000000306'),('30000000-0000-0000-0000-000000000307','00000000-0000-0000-0000-000000000307');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000301','00000000-0000-0000-0000-000000000306'),('10000000-0000-0000-0000-000000000301','00000000-0000-0000-0000-000000000307');
insert into public.hotel_departments(id,company_id,property_id,code,name) values ('70000000-0000-0000-0000-000000000301','10000000-0000-0000-0000-000000000301','20000000-0000-0000-0000-000000000301','housekeeping','Housekeeping');
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values
('10000000-0000-0000-0000-000000000301','20000000-0000-0000-0000-000000000301','70000000-0000-0000-0000-000000000301','00000000-0000-0000-0000-000000000306','housekeeping'),
('10000000-0000-0000-0000-000000000301','20000000-0000-0000-0000-000000000301','70000000-0000-0000-0000-000000000301','00000000-0000-0000-0000-000000000307','housekeepingManager');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000301',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000301"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000301';p uuid:='20000000-0000-0000-0000-000000000301';r uuid:='50000000-0000-0000-0000-000000000301';a date:=(now() at time zone 'Asia/Riyadh')::date;b uuid;alloc uuid;begin
 b:=public.hotel_create_priced_reservation(c,p,r,a,a+2,2,0,gen_random_uuid(),'Test guest',null,'0123','direct','confirmed','60000000-0000-0000-0000-000000000301',null,23000);
 alloc:=(public.hotel_read_priced_reservation(c,p,b)->>'allocationId')::uuid;
 perform set_config('hotel_test.hk_booking',b::text,true);perform set_config('hotel_test.hk_alloc',alloc::text,true);
 begin perform public.hotel_record_stay_action(c,p,b,alloc,gen_random_uuid(),'checkIn',true);raise exception 'unknown room admitted';exception when invalid_parameter_value then if sqlerrm<>'room_not_ready' then raise;end if;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000306',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000306"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000301';p uuid:='20000000-0000-0000-0000-000000000301';r uuid:='50000000-0000-0000-0000-000000000301';k uuid:=gen_random_uuid();e uuid;q jsonb;begin
 q:=public.hotel_housekeeping_worklist(c,p);
 if not (q->>'canEdit')::boolean or (q->>'canInspect')::boolean then raise exception 'worker capabilities incorrect';end if;
 e:=public.hotel_record_room_readiness(c,p,r,k,0,'cleaned','Cleaned and linen replaced');
 if public.hotel_record_room_readiness(c,p,r,k,0,'cleaned','Cleaned and linen replaced')<>e then raise exception 'replay mismatch';end if;
 begin perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),1,'ready','Self inspection');raise exception 'worker inspection accepted';exception when insufficient_privilege then null;end;
 begin perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),0,'dirty','Stale');raise exception 'stale update accepted';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_front_office_worklist(c,p);raise exception 'housekeeping exposed guest list';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000307',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000307"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000301';p uuid:='20000000-0000-0000-0000-000000000301';r uuid:='50000000-0000-0000-0000-000000000301';blocked uuid:='50000000-0000-0000-0000-000000000302';begin
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),1,'ready','Inspected');
 perform public.hotel_record_room_readiness(c,p,blocked,gen_random_uuid(),0,'cleaned','Cleaned');
 begin perform public.hotel_record_room_readiness(c,p,blocked,gen_random_uuid(),1,'ready','Blocked room');raise exception 'out-of-order room approved';exception when invalid_parameter_value then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000301',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000301"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000301';p uuid:='20000000-0000-0000-0000-000000000301';r uuid:='50000000-0000-0000-0000-000000000301';b uuid:=current_setting('hotel_test.hk_booking')::uuid;alloc uuid:=current_setting('hotel_test.hk_alloc')::uuid;k uuid:=gen_random_uuid();q jsonb;begin
 perform public.hotel_record_stay_action(c,p,b,alloc,gen_random_uuid(),'checkIn',true);
 begin perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),2,'dirty','Occupied');raise exception 'occupied state edited';exception when invalid_parameter_value then null;end;
 perform public.hotel_record_stay_action(c,p,b,alloc,k,'checkOut',true);
 perform public.hotel_record_stay_action(c,p,b,alloc,k,'checkOut',true);
 q:=public.hotel_housekeeping_worklist(c,p);
 if not exists(select 1 from jsonb_array_elements(q->'items') x where x->>'room_id'=r::text and x->>'state'='dirty' and (x->>'version')::bigint=3 and not (x->>'occupied')::boolean) then raise exception 'checkout turnover missing';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000302',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000302"}',true);
do $$ begin
 begin perform public.hotel_housekeeping_worklist('10000000-0000-0000-0000-000000000301','20000000-0000-0000-0000-000000000301');raise exception 'finance accessed housekeeping';exception when insufficient_privilege then null;end;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.room_readiness_events where stay_id=current_setting('hotel_test.hk_booking')::uuid)<>1 then raise exception 'duplicate turnover';end if;
 if (select count(*) from hotel_private.room_nights where company_id='10000000-0000-0000-0000-000000000301')<>2 then raise exception 'turnover released booked nights';end if;
end $$;
rollback;

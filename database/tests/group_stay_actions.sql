-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000351'),('00000000-0000-0000-0000-000000000352');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000351','00000000-0000-0000-0000-000000000351'),('30000000-0000-0000-0000-000000000352','00000000-0000-0000-0000-000000000352');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000351','group-stay-alpha','Alpha'),('10000000-0000-0000-0000-000000000352','group-stay-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000351','10000000-0000-0000-0000-000000000351','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000352','10000000-0000-0000-0000-000000000352','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000351','00000000-0000-0000-0000-000000000351'),('10000000-0000-0000-0000-000000000351','00000000-0000-0000-0000-000000000352');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000351','20000000-0000-0000-0000-000000000351','00000000-0000-0000-0000-000000000351','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000351','00000000-0000-0000-0000-000000000352','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000351','10000000-0000-0000-0000-000000000351','20000000-0000-0000-0000-000000000351','STD','Standard',2),
('40000000-0000-0000-0000-000000000352','10000000-0000-0000-0000-000000000352','20000000-0000-0000-0000-000000000352','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000351','10000000-0000-0000-0000-000000000351','20000000-0000-0000-0000-000000000351','40000000-0000-0000-0000-000000000351','101',2,'active'),
('50000000-0000-0000-0000-000000000352','10000000-0000-0000-0000-000000000351','20000000-0000-0000-0000-000000000351','40000000-0000-0000-0000-000000000351','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000353','10000000-0000-0000-0000-000000000352','20000000-0000-0000-0000-000000000352','40000000-0000-0000-0000-000000000352','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000353','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000354','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000355','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000353','00000000-0000-0000-0000-000000000353'),
('30000000-0000-0000-0000-000000000354','00000000-0000-0000-0000-000000000354'),
('30000000-0000-0000-0000-000000000355','00000000-0000-0000-0000-000000000355');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000351','10000000-0000-0000-0000-000000000351','20000000-0000-0000-0000-000000000351','40000000-0000-0000-0000-000000000351','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000351','00000000-0000-0000-0000-000000000352'),
('60000000-0000-0000-0000-000000000352','10000000-0000-0000-0000-000000000352','20000000-0000-0000-0000-000000000352','40000000-0000-0000-0000-000000000352','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000351','00000000-0000-0000-0000-000000000352');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000354','10000000-0000-0000-0000-000000000351','20000000-0000-0000-0000-000000000351','40000000-0000-0000-0000-000000000351','104',2);

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000351',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000351"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000351';p uuid:='20000000-0000-0000-0000-000000000351';r uuid:='50000000-0000-0000-0000-000000000351';r2 uuid:='50000000-0000-0000-0000-000000000354';plan uuid:='60000000-0000-0000-0000-000000000351';a date:=(now() at time zone 'Asia/Riyadh')::date;g uuid;lines jsonb;q jsonb;stale jsonb;k uuid:=gen_random_uuid();d uuid;begin
 lines:=jsonb_build_array(jsonb_build_object('roomId',r,'planId',plan,'adults',2,'children',0,'guestName','Guest A','email','customer1@example.test','expectedTotal',23000),jsonb_build_object('roomId',r2,'planId',plan,'adults',1,'children',0,'guestName','Guest B','phone','0123','expectedTotal',23000));
 g:=public.hotel_create_reservation_group(c,p,gen_random_uuid(),'Group stay','direct',a,a+2,lines,46000);
 perform set_config('hotel_test.group_stay',g::text,true);
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),0,'cleaned','Clean');
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),1,'ready','Inspect');
 stale:=public.hotel_quote_group_stay_action(c,p,g,'checkIn');
 if (stale->>'ready')::boolean or not exists(select 1 from jsonb_array_elements(stale->'members') x where x->>'blocker'='notReady') then raise exception 'blocked readiness missing';end if;
 begin perform public.hotel_apply_group_stay_action(c,p,g,k,'checkIn',stale,'Arrival',true);raise exception 'partial group admitted';exception when invalid_parameter_value then null;end;
 perform public.hotel_record_room_readiness(c,p,r2,gen_random_uuid(),0,'cleaned','Clean');
 perform public.hotel_record_room_readiness(c,p,r2,gen_random_uuid(),1,'ready','Inspect');
 q:=public.hotel_quote_group_stay_action(c,p,g,'checkIn');
 if (q->>'ready')::boolean is distinct from true then raise exception 'ready group blocked';end if;
 begin perform public.hotel_apply_group_stay_action(c,p,g,k,'checkIn',stale,'Arrival',true);raise exception 'stale group quote accepted';exception when invalid_parameter_value then null;end;
 d:=public.hotel_apply_group_stay_action(c,p,g,k,'checkIn',q,'Arrival',true);
 if public.hotel_apply_group_stay_action(c,p,g,k,'checkIn',q,'Arrival',true)<>d then raise exception 'group arrival replay failed';end if;
 if (select count(*) from jsonb_array_elements(public.hotel_front_office_worklist(c,p)->'items') x where x->>'status'='inHouse')<>2 then raise exception 'group arrival count';end if;
 q:=public.hotel_quote_group_stay_action(c,p,g,'checkOut');k:=gen_random_uuid();
 if (q->>'ready')::boolean is distinct from true then raise exception 'group checkout blocked';end if;
 begin perform public.hotel_apply_group_stay_action(c,p,g,k,'checkOut',q,'Departure',false);raise exception 'unconfirmed checkout accepted';exception when invalid_parameter_value then null;end;
 d:=public.hotel_apply_group_stay_action(c,p,g,k,'checkOut',q,'Departure',true);
 if public.hotel_apply_group_stay_action(c,p,g,k,'checkOut',q,'Departure',true)<>d then raise exception 'group checkout replay failed';end if;
 if (select count(*) from jsonb_array_elements(public.hotel_housekeeping_worklist(c,p)->'items') x where x->>'state'='dirty')<>2 then raise exception 'group turnover mismatch';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000352',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000352"}',true);
do $$ begin
 begin perform public.hotel_quote_group_stay_action('10000000-0000-0000-0000-000000000351','20000000-0000-0000-0000-000000000351',current_setting('hotel_test.group_stay')::uuid,'checkIn');raise exception 'unauthorized group quote';exception when insufficient_privilege then null;end;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.group_stay_actions where group_id=current_setting('hotel_test.group_stay')::uuid)<>2 then raise exception 'group audit mismatch';end if;
 if (select count(*) from hotel_private.reservation_stays where company_id='10000000-0000-0000-0000-000000000351' and checked_out_at is not null)<>2 then raise exception 'group checkout count';end if;
 if (select count(*) from hotel_private.room_nights where company_id='10000000-0000-0000-0000-000000000351')<>4 then raise exception 'group checkout released nights';end if;
 if (select count(*) from hotel_private.cleaning_tasks where company_id='10000000-0000-0000-0000-000000000351')<>2 then raise exception 'group checkout cleaning tasks';end if;
end $$;
rollback;

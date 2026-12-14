-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000331'),('00000000-0000-0000-0000-000000000332');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000331','00000000-0000-0000-0000-000000000331'),('30000000-0000-0000-0000-000000000332','00000000-0000-0000-0000-000000000332');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000331','move-alpha','Alpha'),('10000000-0000-0000-0000-000000000332','move-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000331','10000000-0000-0000-0000-000000000331','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000332','10000000-0000-0000-0000-000000000332','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000331','00000000-0000-0000-0000-000000000331'),('10000000-0000-0000-0000-000000000331','00000000-0000-0000-0000-000000000332');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000331','20000000-0000-0000-0000-000000000331','00000000-0000-0000-0000-000000000331','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000331','00000000-0000-0000-0000-000000000332','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000331','10000000-0000-0000-0000-000000000331','20000000-0000-0000-0000-000000000331','STD','Standard',2),
('40000000-0000-0000-0000-000000000332','10000000-0000-0000-0000-000000000332','20000000-0000-0000-0000-000000000332','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000331','10000000-0000-0000-0000-000000000331','20000000-0000-0000-0000-000000000331','40000000-0000-0000-0000-000000000331','101',2,'active'),
('50000000-0000-0000-0000-000000000332','10000000-0000-0000-0000-000000000331','20000000-0000-0000-0000-000000000331','40000000-0000-0000-0000-000000000331','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000333','10000000-0000-0000-0000-000000000332','20000000-0000-0000-0000-000000000332','40000000-0000-0000-0000-000000000332','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000333','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000334','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000335','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000333','00000000-0000-0000-0000-000000000333'),
('30000000-0000-0000-0000-000000000334','00000000-0000-0000-0000-000000000334'),
('30000000-0000-0000-0000-000000000335','00000000-0000-0000-0000-000000000335');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000331','10000000-0000-0000-0000-000000000331','20000000-0000-0000-0000-000000000331','40000000-0000-0000-0000-000000000331','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000331','00000000-0000-0000-0000-000000000332'),
('60000000-0000-0000-0000-000000000332','10000000-0000-0000-0000-000000000332','20000000-0000-0000-0000-000000000332','40000000-0000-0000-0000-000000000332','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000331','00000000-0000-0000-0000-000000000332');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000334','10000000-0000-0000-0000-000000000331','20000000-0000-0000-0000-000000000331','40000000-0000-0000-0000-000000000331','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000331','00000000-0000-0000-0000-000000000332','financeDirector');

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000331',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000331"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000331';p uuid:='20000000-0000-0000-0000-000000000331';r uuid:='50000000-0000-0000-0000-000000000331';a date:=(now() at time zone 'Asia/Riyadh')::date;b uuid;al uuid;begin
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),0,'cleaned','Initial cleaning');
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),1,'ready','Initial inspection');
 b:=public.hotel_create_priced_reservation(c,p,r,a,a+2,2,0,gen_random_uuid(),'Test guest',null,'0123','direct','confirmed','60000000-0000-0000-0000-000000000331',null,23000);
 al:=(public.hotel_read_priced_reservation(c,p,b)->>'allocationId')::uuid;
 perform set_config('hotel_test.move_booking',b::text,true);perform set_config('hotel_test.move_alloc',al::text,true);
end $$;
reset role;
-- Rollback-only fixture simulates a two-night booking that started yesterday.
update hotel_private.room_allocations set arrival=arrival-1,departure=departure-1 where id=current_setting('hotel_test.move_alloc')::uuid;
update hotel_private.room_nights set night=night-1 where allocation_id=current_setting('hotel_test.move_alloc')::uuid and night=(now() at time zone 'Asia/Riyadh')::date;
update hotel_private.room_nights set night=night-1 where allocation_id=current_setting('hotel_test.move_alloc')::uuid and night=(now() at time zone 'Asia/Riyadh')::date+1;
set local role authenticated;
do $$ declare c uuid:='10000000-0000-0000-0000-000000000331';p uuid:='20000000-0000-0000-0000-000000000331';r uuid:='50000000-0000-0000-0000-000000000331';target uuid:='50000000-0000-0000-0000-000000000334';a date:=(now() at time zone 'Asia/Riyadh')::date;b uuid:=current_setting('hotel_test.move_booking')::uuid;al uuid:=current_setting('hotel_test.move_alloc')::uuid;k uuid:=gen_random_uuid();m uuid;q jsonb;before jsonb;after jsonb;begin
 perform public.hotel_record_stay_action(c,p,b,al,k,'checkIn',true);
 perform set_config('hotel_test.move_checkin',k::text,true);
 q:=public.hotel_in_house_room_options(c,p,b,al);
 if jsonb_array_length(q->'items')<>0 then raise exception 'unready room listed';end if;
 begin perform public.hotel_move_in_house_room(c,p,b,al,target,a,gen_random_uuid(),'Move',true);raise exception 'unready target accepted';exception when invalid_parameter_value then null;end;
 perform public.hotel_record_room_readiness(c,p,target,gen_random_uuid(),0,'cleaned','Cleaning');
 perform public.hotel_record_room_readiness(c,p,target,gen_random_uuid(),1,'ready','Inspection');
 q:=public.hotel_in_house_room_options(c,p,b,al);
 if jsonb_array_length(q->'items')<>1 or q->'items'->0->>'room_id'<>target::text then raise exception 'ready option missing: %',q;end if;
 begin perform public.hotel_move_in_house_room(c,p,b,al,target,a-1,gen_random_uuid(),'Stale date',true);raise exception 'stale business date accepted';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_move_in_house_room(c,p,b,al,target,a,gen_random_uuid(),'Unconfirmed',false);raise exception 'unconfirmed move accepted';exception when invalid_parameter_value then null;end;
 before:=public.hotel_read_priced_reservation(c,p,b);
 k:=gen_random_uuid();m:=public.hotel_move_in_house_room(c,p,b,al,target,a,k,'Guest physically relocated',true);
 if public.hotel_move_in_house_room(c,p,b,al,target,a,k,'Guest physically relocated',true)<>m then raise exception 'move replay failed';end if;
 begin perform public.hotel_move_in_house_room(c,p,b,al,target,a,gen_random_uuid(),'Stale allocation',true);raise exception 'stale move accepted';exception when invalid_parameter_value then null;end;
 after:=public.hotel_read_priced_reservation(c,p,b);
 if before->'price' is distinct from after->'price' or after->>'allocationId'=al::text then raise exception 'price or allocation mismatch';end if;
 if not exists(select 1 from jsonb_array_elements(public.hotel_front_office_worklist(c,p)->'items') x where x->>'reservation_id'=b::text and x->>'room_id'=target::text and x->>'arrival'=(a-1)::text and x->>'departure'=(a+1)::text and x->>'status'='inHouse') then raise exception 'worklist lost stay dates or room';end if;
 if not exists(select 1 from jsonb_array_elements(public.hotel_housekeeping_worklist(c,p)->'items') x where x->>'room_id'=r::text and x->>'state'='dirty' and not (x->>'occupied')::boolean) then raise exception 'old room turnover missing';end if;
 if not exists(select 1 from jsonb_array_elements(public.hotel_cleaning_task_worklist(c,p)->'items') x where x->>'room_id'=r::text and x->>'status'='queued') then raise exception 'old room cleaning task missing';end if;
 if public.hotel_record_stay_action(c,p,b,al,current_setting('hotel_test.move_checkin')::uuid,'checkIn',true)->>'status'<>'inHouse' then raise exception 'original checkin replay failed';end if;
 begin perform public.hotel_record_stay_action(c,p,b,al,gen_random_uuid(),'checkOut',true);raise exception 'stale checkout accepted';exception when invalid_parameter_value then null;end;
 perform public.hotel_record_stay_action(c,p,b,(after->>'allocationId')::uuid,gen_random_uuid(),'checkOut',true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000332',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000332"}',true);
do $$ begin
 begin perform public.hotel_in_house_room_options('10000000-0000-0000-0000-000000000331','20000000-0000-0000-0000-000000000331',current_setting('hotel_test.move_booking')::uuid,current_setting('hotel_test.move_alloc')::uuid);raise exception 'unauthorized move options';exception when insufficient_privilege then null;end;
end $$;
reset role;
do $$ declare a date:=(now() at time zone 'Asia/Riyadh')::date;begin
 if (select count(*) from hotel_private.room_nights where company_id='10000000-0000-0000-0000-000000000331')<>2 then raise exception 'night total changed';end if;
 if not exists(select 1 from hotel_private.room_nights where room_id='50000000-0000-0000-0000-000000000331' and night=a-1 and allocation_id=current_setting('hotel_test.move_alloc')::uuid) then raise exception 'historical night lost';end if;
 if not exists(select 1 from hotel_private.room_nights where room_id='50000000-0000-0000-0000-000000000334' and night=a) then raise exception 'remaining night not moved';end if;
 if (select count(*) from hotel_private.reservation_room_changes where reservation_id=current_setting('hotel_test.move_booking')::uuid and in_house_effective_date=a)<>1 then raise exception 'duplicate move history';end if;
end $$;
rollback;

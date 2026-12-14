-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000291'),('00000000-0000-0000-0000-000000000292');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000291','00000000-0000-0000-0000-000000000291'),('30000000-0000-0000-0000-000000000292','00000000-0000-0000-0000-000000000292');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000291','stay-alpha','Alpha'),('10000000-0000-0000-0000-000000000292','stay-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000291','10000000-0000-0000-0000-000000000291','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000292','10000000-0000-0000-0000-000000000292','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000291','00000000-0000-0000-0000-000000000291'),('10000000-0000-0000-0000-000000000291','00000000-0000-0000-0000-000000000292');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000291','20000000-0000-0000-0000-000000000291','00000000-0000-0000-0000-000000000291','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000291','00000000-0000-0000-0000-000000000292','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000291','10000000-0000-0000-0000-000000000291','20000000-0000-0000-0000-000000000291','STD','Standard',2),
('40000000-0000-0000-0000-000000000292','10000000-0000-0000-0000-000000000292','20000000-0000-0000-0000-000000000292','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000291','10000000-0000-0000-0000-000000000291','20000000-0000-0000-0000-000000000291','40000000-0000-0000-0000-000000000291','101',2,'active'),
('50000000-0000-0000-0000-000000000292','10000000-0000-0000-0000-000000000291','20000000-0000-0000-0000-000000000291','40000000-0000-0000-0000-000000000291','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000293','10000000-0000-0000-0000-000000000292','20000000-0000-0000-0000-000000000292','40000000-0000-0000-0000-000000000292','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000293','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000294','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000295','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000293','00000000-0000-0000-0000-000000000293'),
('30000000-0000-0000-0000-000000000294','00000000-0000-0000-0000-000000000294'),
('30000000-0000-0000-0000-000000000295','00000000-0000-0000-0000-000000000295');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000291','10000000-0000-0000-0000-000000000291','20000000-0000-0000-0000-000000000291','40000000-0000-0000-0000-000000000291','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000291','00000000-0000-0000-0000-000000000292'),
('60000000-0000-0000-0000-000000000292','10000000-0000-0000-0000-000000000292','20000000-0000-0000-0000-000000000292','40000000-0000-0000-0000-000000000292','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000291','00000000-0000-0000-0000-000000000292');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000294','10000000-0000-0000-0000-000000000291','20000000-0000-0000-0000-000000000291','40000000-0000-0000-0000-000000000291','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000291','00000000-0000-0000-0000-000000000292','financeDirector');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000291',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000291"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000291'; p uuid:='20000000-0000-0000-0000-000000000291'; r uuid:='50000000-0000-0000-0000-000000000291'; plan uuid:='60000000-0000-0000-0000-000000000291'; a date:=(now() at time zone 'Asia/Riyadh')::date; b uuid; future uuid; alloc uuid; k uuid:=gen_random_uuid(); q jsonb; begin
 b:=public.hotel_create_priced_reservation(c,p,r,a,a+2,2,0,gen_random_uuid(),'Arrival Guest','customer1@example.test',null,'direct','confirmed',plan,null,23000);
 future:=public.hotel_create_priced_reservation(c,p,r,a+2,a+3,1,0,gen_random_uuid(),'Future Guest',null,'0123','direct','confirmed',plan,null,11500);
 alloc:=(public.hotel_read_priced_reservation(c,p,b)->>'allocationId')::uuid;
 perform set_config('hotel_test.stay_booking',b::text,true);perform set_config('hotel_test.stay_alloc',alloc::text,true);perform set_config('hotel_test.future_booking',future::text,true);
 if not exists(select 1 from jsonb_array_elements(public.hotel_front_office_worklist(c,p)->'items') x where x->>'reservation_id'=b::text and x->>'status'='arrivalDue') then raise exception 'arrival worklist missing'; end if;
 begin perform public.hotel_record_stay_action(c,p,b,alloc,gen_random_uuid(),'checkOut',true);raise exception 'checkout before arrival';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_record_stay_action(c,p,b,alloc,gen_random_uuid(),'checkIn',false);raise exception 'unconfirmed arrival';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_record_stay_action(c,p,future,(public.hotel_read_priced_reservation(c,p,future)->>'allocationId')::uuid,gen_random_uuid(),'checkIn',true);raise exception 'early arrival accepted';exception when invalid_parameter_value then null;end;
 q:=public.hotel_record_stay_action(c,p,b,alloc,k,'checkIn',true);
 if q->>'status'<>'inHouse' or q->>'checkedInAt' is null or public.hotel_record_stay_action(c,p,b,alloc,k,'checkIn',true) is distinct from q then raise exception 'checkin replay mismatch';end if;
 begin perform public.hotel_record_stay_action(c,p,b,alloc,gen_random_uuid(),'checkIn',true);raise exception 'duplicate arrival';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_transition_reservation(c,p,b,'cancel','Not allowed after arrival');raise exception 'arrived reservation cancelled';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_change_reservation_dates(c,p,b,alloc,a,a+3,plan,null,34500,gen_random_uuid(),'Not allowed');raise exception 'arrived reservation changed';exception when invalid_parameter_value or unique_violation then null;end;
end $$;
reset role;
do $$ declare c uuid:='10000000-0000-0000-0000-000000000291'; p uuid:='20000000-0000-0000-0000-000000000291'; f uuid:=current_setting('hotel_test.future_booking')::uuid; begin
 begin insert into hotel_private.reservation_stays(company_id,property_id,reservation_id,allocation_id,room_id,checked_in_by,check_in_request_id)
 select c,p,b.id,b.allocation_id,b.room_id,'00000000-0000-0000-0000-000000000291',gen_random_uuid() from hotel_private.reservations b where b.id=f;
 raise exception 'concurrent physical occupancy accepted';exception when unique_violation then null;end;
 if (select count(*) from hotel_private.room_nights where company_id=c)<>3 then raise exception 'arrival or failed changes removed reserved nights';end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000292',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000292"}',true);
do $$ begin
 begin perform public.hotel_front_office_worklist('10000000-0000-0000-0000-000000000291','20000000-0000-0000-0000-000000000291');raise exception 'finance read front office';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000291',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000291"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000291'; p uuid:='20000000-0000-0000-0000-000000000291'; b uuid:=current_setting('hotel_test.stay_booking')::uuid; a uuid:=current_setting('hotel_test.stay_alloc')::uuid; k uuid:=gen_random_uuid(); q jsonb; begin
 q:=public.hotel_record_stay_action(c,p,b,a,k,'checkOut',true);
 if q->>'status'<>'checkedOut' or q->>'checkedOutAt' is null or public.hotel_record_stay_action(c,p,b,a,k,'checkOut',true) is distinct from q then raise exception 'checkout replay failed';end if;
 begin perform public.hotel_record_stay_action(c,p,b,a,gen_random_uuid(),'checkIn',true);raise exception 'closed stay reopened';exception when invalid_parameter_value then null;end;
 if not exists(select 1 from jsonb_array_elements(public.hotel_front_office_worklist(c,p)->'items') x where x->>'reservation_id'=b::text and x->>'status'='checkedOut') then raise exception 'checkout worklist missing';end if;
 if (public.hotel_read_priced_reservation(c,p,b)->'price'->>'totalMinor')::bigint<>23000 then raise exception 'checkout altered charge';end if;
 begin perform public.hotel_front_office_worklist(c,'20000000-0000-0000-0000-000000000292');raise exception 'cross property access';exception when insufficient_privilege then null;end;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.reservation_stays where company_id='10000000-0000-0000-0000-000000000291')<>1 then raise exception 'stay count mismatch';end if;
 if (select count(*) from hotel_private.room_nights where company_id='10000000-0000-0000-0000-000000000291')<>3 then raise exception 'checkout released booked nights prematurely';end if;
end $$;
rollback;

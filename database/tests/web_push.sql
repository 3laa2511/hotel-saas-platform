-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000141'),('00000000-0000-0000-0000-000000000142');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000141','00000000-0000-0000-0000-000000000141'),('30000000-0000-0000-0000-000000000142','00000000-0000-0000-0000-000000000142');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000141','push-alpha','Alpha'),('10000000-0000-0000-0000-000000000142','push-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000141','10000000-0000-0000-0000-000000000141','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000142','10000000-0000-0000-0000-000000000142','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000141','00000000-0000-0000-0000-000000000141'),('10000000-0000-0000-0000-000000000141','00000000-0000-0000-0000-000000000142');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000141','20000000-0000-0000-0000-000000000141','00000000-0000-0000-0000-000000000141','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000141','00000000-0000-0000-0000-000000000142','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000141','10000000-0000-0000-0000-000000000141','20000000-0000-0000-0000-000000000141','STD','Standard',2),
('40000000-0000-0000-0000-000000000142','10000000-0000-0000-0000-000000000142','20000000-0000-0000-0000-000000000142','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000141','10000000-0000-0000-0000-000000000141','20000000-0000-0000-0000-000000000141','40000000-0000-0000-0000-000000000141','101',2,'active'),
('50000000-0000-0000-0000-000000000142','10000000-0000-0000-0000-000000000141','20000000-0000-0000-0000-000000000141','40000000-0000-0000-0000-000000000141','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000143','10000000-0000-0000-0000-000000000142','20000000-0000-0000-0000-000000000142','40000000-0000-0000-0000-000000000142','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000143','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000144','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000145','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000143','00000000-0000-0000-0000-000000000143'),
('30000000-0000-0000-0000-000000000144','00000000-0000-0000-0000-000000000144'),
('30000000-0000-0000-0000-000000000145','00000000-0000-0000-0000-000000000145');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000141','10000000-0000-0000-0000-000000000141','20000000-0000-0000-0000-000000000141','40000000-0000-0000-0000-000000000141','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000141','00000000-0000-0000-0000-000000000142'),
('60000000-0000-0000-0000-000000000142','10000000-0000-0000-0000-000000000142','20000000-0000-0000-0000-000000000142','40000000-0000-0000-0000-000000000142','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000141','00000000-0000-0000-0000-000000000142');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000144','10000000-0000-0000-0000-000000000141','20000000-0000-0000-0000-000000000141','40000000-0000-0000-0000-000000000141','104',2);
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000141',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000141"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000141'; p uuid:='20000000-0000-0000-0000-000000000141'; r uuid:='50000000-0000-0000-0000-000000000141'; plan uuid:='60000000-0000-0000-0000-000000000141'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; b uuid; other uuid; secret text;
begin
 b:=public.hotel_create_priced_reservation(c,p,r,a,a+2,2,0,gen_random_uuid(),'Customer One','customer1@example.test',null,'direct','confirmed',plan,null,23000);
 other:=public.hotel_create_priced_reservation(c,p,r,a+4,a+6,2,0,gen_random_uuid(),'Customer Two','customer2@example.test',null,'direct','confirmed',plan,null,23000);
 secret:=public.hotel_issue_booking_claim(c,p,b);
 perform set_config('hotel_test.customer_booking',b::text,true);
 perform set_config('hotel_test.customer_secret',secret,true);
 perform set_config('hotel_test.other_booking',other::text,true);
 perform set_config('hotel_test.other_secret',public.hotel_issue_booking_claim(c,p,other),true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000143',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000143"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000141'; p uuid:='20000000-0000-0000-0000-000000000141'; b uuid:=current_setting('hotel_test.customer_booking')::uuid; a date:=(now() at time zone 'Asia/Riyadh')::date+1; alloc uuid; req uuid:=gen_random_uuid(); begin
 if not public.hotel_claim_booking(c,p,b,current_setting('hotel_test.customer_secret')) then raise exception 'claim failed'; end if;
 if public.hotel_customer_email_preferences(c,p)<> '{"bookingEmail":false,"offerEmail":false}'::jsonb then raise exception 'email defaults not opt-in'; end if;
 perform public.hotel_set_offer_subscription(c,p,true);
 if public.hotel_set_customer_email_preferences(c,p,true,true) <> '{"bookingEmail":true,"offerEmail":true}'::jsonb then raise exception 'opt-in failed'; end if;
 select x.allocation_id into alloc from public.hotel_customer_bookings(c,p) x where x.reservation_id=b;
 perform public.hotel_request_customer_dates(c,p,b,alloc,a,a+3,false,34500,req);
 if (select count(*) from public.hotel_customer_date_request_history(c,p) x where x.request_id=req and x.status='pending')<>1 then raise exception 'request history missing'; end if;
 perform set_config('hotel_test.email_req',req::text,true);
 begin perform hotel_private.prepare_customer_email_outbox(100); raise exception 'client can queue email'; exception when insufficient_privilege then null; end;
end $$;
do $$ begin
 if not public.hotel_register_push_device('10000000-0000-0000-0000-000000000141','20000000-0000-0000-0000-000000000141','https://fcm.googleapis.com/fcm/send/synthetic-test',true,true) then raise exception 'registration failed'; end if;
 begin perform public.hotel_register_push_device('10000000-0000-0000-0000-000000000141','20000000-0000-0000-0000-000000000141','https://127.0.0.1/private',true,true); raise exception 'unsafe endpoint accepted'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000144',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000144"}',true);
do $$ begin
 if public.hotel_register_push_device('10000000-0000-0000-0000-000000000141','20000000-0000-0000-0000-000000000141','https://fcm.googleapis.com/fcm/send/synthetic-test',true,true) then raise exception 'endpoint reassigned'; end if;
 perform public.hotel_disable_push_device('10000000-0000-0000-0000-000000000141','20000000-0000-0000-0000-000000000141','https://fcm.googleapis.com/fcm/send/synthetic-test');
 begin perform * from hotel_private.push_devices; raise exception 'device table exposed'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000141',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000141"}',true);
do $$ begin
 perform public.hotel_decide_customer_dates('10000000-0000-0000-0000-000000000141','20000000-0000-0000-0000-000000000141',current_setting('hotel_test.email_req')::uuid,true,'Approved');
 perform public.hotel_publish_offer('10000000-0000-0000-0000-000000000141','20000000-0000-0000-0000-000000000141','60000000-0000-0000-0000-000000000141','70000000-0000-0000-0000-000000000141','Weekend','20 percent off',2000,clock_timestamp()+interval '1 day');
end $$;
reset role;
set local role hotel_push_worker;
do $$ declare j uuid; ep text; i integer; begin
 for i in 1..3 loop
 select x.attempt_id,x.endpoint into j,ep from hotel_push_delivery.take_one() x;
 if j is null or ep is distinct from 'https://fcm.googleapis.com/fcm/send/synthetic-test' then raise exception 'missing expected push'; end if;
 if not hotel_push_delivery.finish(j,'accepted') then raise exception 'finish failed'; end if;
 end loop;
 if exists(select 1 from hotel_push_delivery.take_one()) then raise exception 'duplicate delivery'; end if;
 begin perform * from hotel_private.push_devices; raise exception 'worker raw device access'; exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role authenticated;
do $$ begin
 begin perform * from hotel_push_delivery.take_one(); raise exception 'customer worker access'; exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;

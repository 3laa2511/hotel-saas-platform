-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000131'),('00000000-0000-0000-0000-000000000132');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000131','00000000-0000-0000-0000-000000000131'),('30000000-0000-0000-0000-000000000132','00000000-0000-0000-0000-000000000132');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000131','worker-alpha','Alpha'),('10000000-0000-0000-0000-000000000132','worker-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000131','10000000-0000-0000-0000-000000000131','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000132','10000000-0000-0000-0000-000000000132','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000131','00000000-0000-0000-0000-000000000131'),('10000000-0000-0000-0000-000000000131','00000000-0000-0000-0000-000000000132');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000131','20000000-0000-0000-0000-000000000131','00000000-0000-0000-0000-000000000131','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000131','00000000-0000-0000-0000-000000000132','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000131','10000000-0000-0000-0000-000000000131','20000000-0000-0000-0000-000000000131','STD','Standard',2),
('40000000-0000-0000-0000-000000000132','10000000-0000-0000-0000-000000000132','20000000-0000-0000-0000-000000000132','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000131','10000000-0000-0000-0000-000000000131','20000000-0000-0000-0000-000000000131','40000000-0000-0000-0000-000000000131','101',2,'active'),
('50000000-0000-0000-0000-000000000132','10000000-0000-0000-0000-000000000131','20000000-0000-0000-0000-000000000131','40000000-0000-0000-0000-000000000131','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000133','10000000-0000-0000-0000-000000000132','20000000-0000-0000-0000-000000000132','40000000-0000-0000-0000-000000000132','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000133','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000134','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000135','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000133','00000000-0000-0000-0000-000000000133'),
('30000000-0000-0000-0000-000000000134','00000000-0000-0000-0000-000000000134'),
('30000000-0000-0000-0000-000000000135','00000000-0000-0000-0000-000000000135');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000131','10000000-0000-0000-0000-000000000131','20000000-0000-0000-0000-000000000131','40000000-0000-0000-0000-000000000131','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000131','00000000-0000-0000-0000-000000000132'),
('60000000-0000-0000-0000-000000000132','10000000-0000-0000-0000-000000000132','20000000-0000-0000-0000-000000000132','40000000-0000-0000-0000-000000000132','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000131','00000000-0000-0000-0000-000000000132');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000134','10000000-0000-0000-0000-000000000131','20000000-0000-0000-0000-000000000131','40000000-0000-0000-0000-000000000131','104',2);
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000131',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000131"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000131'; p uuid:='20000000-0000-0000-0000-000000000131'; r uuid:='50000000-0000-0000-0000-000000000131'; plan uuid:='60000000-0000-0000-0000-000000000131'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; b uuid; other uuid; secret text;
begin
 b:=public.hotel_create_priced_reservation(c,p,r,a,a+2,2,0,gen_random_uuid(),'Customer One','customer1@example.test',null,'direct','confirmed',plan,null,23000);
 other:=public.hotel_create_priced_reservation(c,p,r,a+4,a+6,2,0,gen_random_uuid(),'Customer Two','customer2@example.test',null,'direct','confirmed',plan,null,23000);
 secret:=public.hotel_issue_booking_claim(c,p,b);
 perform set_config('hotel_test.customer_booking',b::text,true);
 perform set_config('hotel_test.customer_secret',secret,true);
 perform set_config('hotel_test.other_booking',other::text,true);
 perform set_config('hotel_test.other_secret',public.hotel_issue_booking_claim(c,p,other),true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000133',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000133"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000131'; p uuid:='20000000-0000-0000-0000-000000000131'; b uuid:=current_setting('hotel_test.customer_booking')::uuid; a date:=(now() at time zone 'Asia/Riyadh')::date+1; alloc uuid; req uuid:=gen_random_uuid(); begin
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
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000134',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000134"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000131'; p uuid:='20000000-0000-0000-0000-000000000131'; begin
 if exists(select 1 from public.hotel_customer_date_request_history(c,p)) then raise exception 'foreign request exposed'; end if;
 perform public.hotel_set_offer_subscription(c,p,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000131',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000131"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000131'; p uuid:='20000000-0000-0000-0000-000000000131'; begin
 perform public.hotel_decide_customer_dates(c,p,current_setting('hotel_test.email_req')::uuid,true,'Approved');
 perform public.hotel_publish_offer(c,p,'60000000-0000-0000-0000-000000000131','70000000-0000-0000-0000-000000000131','Weekend','20 percent off',2000,clock_timestamp()+interval '1 day');
end $$;
reset role;
do $$ begin
 if hotel_private.prepare_customer_email_outbox(100)<>3 or hotel_private.prepare_customer_email_outbox(100)<>0 then raise exception 'queue missing or duplicate'; end if;
 if (select count(*) from hotel_private.customer_email_outbox where user_id='00000000-0000-0000-0000-000000000133' and status='pending')<>3 or exists(select 1 from hotel_private.customer_email_outbox where user_id<>'00000000-0000-0000-0000-000000000133') then raise exception 'recipient consent isolation failed'; end if;
end $$;
set local role hotel_email_worker;
do $$
declare j uuid; t uuid; payload jsonb;
begin
 if hotel_delivery.prepare()<>0 then raise exception 'duplicate preparation'; end if;
 select x.job_id,x.token into j,t from hotel_delivery.lease_booking() x;
 if j is null or t is null then raise exception 'worker could not lease booking'; end if;
 payload:=hotel_delivery.begin_booking(j,t);
 if payload->>'category' is distinct from 'booking' or payload->>'recipient' is distinct from 'customer1@example.test' or payload->>'companyId' is distinct from '10000000-0000-0000-0000-000000000131' or payload->>'propertyId' is distinct from '20000000-0000-0000-0000-000000000131' then raise exception 'worker payload mismatch'; end if;
 if not hotel_delivery.finish_booking(j,t,'accepted','synthetic-worker-acceptance') then raise exception 'worker could not finish'; end if;
 begin perform * from hotel_private.customer_email_outbox; raise exception 'worker raw queue access'; exception when insufficient_privilege then null; end;
 begin perform * from auth.users; raise exception 'worker raw auth access'; exception when insufficient_privilege then null; end;
 begin perform * from hotel_private.lease_email_jobs(1); raise exception 'worker broad lease access'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.customer_email_outbox where category='offer' and status='pending')<>1 then raise exception 'marketing job consumed'; end if;
end $$;
set local role authenticated;
do $$ begin
 begin perform hotel_delivery.prepare(); raise exception 'customer worker access'; exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;

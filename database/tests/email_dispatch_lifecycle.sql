-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000121'),('00000000-0000-0000-0000-000000000122');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000121','00000000-0000-0000-0000-000000000121'),('30000000-0000-0000-0000-000000000122','00000000-0000-0000-0000-000000000122');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000121','dispatch-alpha','Alpha'),('10000000-0000-0000-0000-000000000122','dispatch-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000121','10000000-0000-0000-0000-000000000121','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000122','10000000-0000-0000-0000-000000000122','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000121','00000000-0000-0000-0000-000000000121'),('10000000-0000-0000-0000-000000000121','00000000-0000-0000-0000-000000000122');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000121','20000000-0000-0000-0000-000000000121','00000000-0000-0000-0000-000000000121','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000121','00000000-0000-0000-0000-000000000122','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000121','10000000-0000-0000-0000-000000000121','20000000-0000-0000-0000-000000000121','STD','Standard',2),
('40000000-0000-0000-0000-000000000122','10000000-0000-0000-0000-000000000122','20000000-0000-0000-0000-000000000122','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000121','10000000-0000-0000-0000-000000000121','20000000-0000-0000-0000-000000000121','40000000-0000-0000-0000-000000000121','101',2,'active'),
('50000000-0000-0000-0000-000000000122','10000000-0000-0000-0000-000000000121','20000000-0000-0000-0000-000000000121','40000000-0000-0000-0000-000000000121','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000123','10000000-0000-0000-0000-000000000122','20000000-0000-0000-0000-000000000122','40000000-0000-0000-0000-000000000122','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000123','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000124','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000125','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000123','00000000-0000-0000-0000-000000000123'),
('30000000-0000-0000-0000-000000000124','00000000-0000-0000-0000-000000000124'),
('30000000-0000-0000-0000-000000000125','00000000-0000-0000-0000-000000000125');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000121','10000000-0000-0000-0000-000000000121','20000000-0000-0000-0000-000000000121','40000000-0000-0000-0000-000000000121','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000121','00000000-0000-0000-0000-000000000122'),
('60000000-0000-0000-0000-000000000122','10000000-0000-0000-0000-000000000122','20000000-0000-0000-0000-000000000122','40000000-0000-0000-0000-000000000122','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000121','00000000-0000-0000-0000-000000000122');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000124','10000000-0000-0000-0000-000000000121','20000000-0000-0000-0000-000000000121','40000000-0000-0000-0000-000000000121','104',2);
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000121',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000121"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000121'; p uuid:='20000000-0000-0000-0000-000000000121'; r uuid:='50000000-0000-0000-0000-000000000121'; plan uuid:='60000000-0000-0000-0000-000000000121'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; b uuid; other uuid; secret text;
begin
 b:=public.hotel_create_priced_reservation(c,p,r,a,a+2,2,0,gen_random_uuid(),'Customer One','customer1@example.test',null,'direct','confirmed',plan,null,23000);
 other:=public.hotel_create_priced_reservation(c,p,r,a+4,a+6,2,0,gen_random_uuid(),'Customer Two','customer2@example.test',null,'direct','confirmed',plan,null,23000);
 secret:=public.hotel_issue_booking_claim(c,p,b);
 perform set_config('hotel_test.customer_booking',b::text,true);
 perform set_config('hotel_test.customer_secret',secret,true);
 perform set_config('hotel_test.other_booking',other::text,true);
 perform set_config('hotel_test.other_secret',public.hotel_issue_booking_claim(c,p,other),true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000123',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000123"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000121'; p uuid:='20000000-0000-0000-0000-000000000121'; b uuid:=current_setting('hotel_test.customer_booking')::uuid; a date:=(now() at time zone 'Asia/Riyadh')::date+1; alloc uuid; req uuid:=gen_random_uuid(); begin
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
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000124',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000124"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000121'; p uuid:='20000000-0000-0000-0000-000000000121'; begin
 if exists(select 1 from public.hotel_customer_date_request_history(c,p)) then raise exception 'foreign request exposed'; end if;
 perform public.hotel_set_offer_subscription(c,p,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000121',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000121"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000121'; p uuid:='20000000-0000-0000-0000-000000000121'; begin
 perform public.hotel_decide_customer_dates(c,p,current_setting('hotel_test.email_req')::uuid,true,'Approved');
 perform public.hotel_publish_offer(c,p,'60000000-0000-0000-0000-000000000121','70000000-0000-0000-0000-000000000121','Weekend','20 percent off',2000,clock_timestamp()+interval '1 day');
end $$;
reset role;
do $$ begin
 if hotel_private.prepare_customer_email_outbox(100)<>3 or hotel_private.prepare_customer_email_outbox(100)<>0 then raise exception 'queue missing or duplicate'; end if;
 if (select count(*) from hotel_private.customer_email_outbox where user_id='00000000-0000-0000-0000-000000000123' and status='pending')<>3 or exists(select 1 from hotel_private.customer_email_outbox where user_id<>'00000000-0000-0000-0000-000000000123') then raise exception 'recipient consent isolation failed'; end if;
end $$;
do $$
declare job uuid; tok uuid; payload jsonb; second_job uuid; second_tok uuid; third_job uuid; third_tok uuid;
begin
 select x.job_id,x.token into job,tok from hotel_private.lease_email_jobs(1) x;
 if job is null or (select count(*) from hotel_private.customer_email_outbox where status='leased')<>1 then raise exception 'lease failed'; end if;
 if hotel_private.begin_email_dispatch(job,gen_random_uuid()) is not null then raise exception 'invalid token accepted'; end if;
 payload:=hotel_private.begin_email_dispatch(job,tok);
 if payload->>'recipient' is distinct from 'customer1@example.test' or payload->>'idempotencyKey' is distinct from 'hotel-email-'||job::text then raise exception 'recipient or key mismatch'; end if;
 if hotel_private.begin_email_dispatch(job,tok) is not null then raise exception 'duplicate dispatch'; end if;
 if not hotel_private.finish_email_dispatch(job,tok,'retryable_rejection') then raise exception 'retry failed'; end if;
 if exists(select 1 from hotel_private.customer_email_outbox q where q.id=job and (q.status<>'pending' or q.attempt_count<>1 or q.available_at<=clock_timestamp())) then raise exception 'retry backoff missing'; end if;
 select x.job_id,x.token into second_job,second_tok from hotel_private.lease_email_jobs(1) x;
 if second_job is null or second_job=job then raise exception 'retry leased too early'; end if;
 if hotel_private.begin_email_dispatch(second_job,second_tok) is null then raise exception 'second dispatch failed'; end if;
 if not hotel_private.finish_email_dispatch(second_job,second_tok,'accepted','synthetic-provider-id') or hotel_private.finish_email_dispatch(second_job,second_tok,'accepted','synthetic-provider-id') then raise exception 'acceptance state failed'; end if;
 select x.job_id,x.token into third_job,third_tok from hotel_private.lease_email_jobs(1) x;
 if third_job is null or hotel_private.begin_email_dispatch(third_job,third_tok) is null then raise exception 'third dispatch failed'; end if;
 update hotel_private.customer_email_outbox set lease_until=clock_timestamp()-interval '1 second' where id=third_job;
 perform * from hotel_private.lease_email_jobs(1);
 if not exists(select 1 from hotel_private.customer_email_outbox where id=third_job and status='uncertain') then raise exception 'ambiguous send retried'; end if;
 update hotel_private.customer_email_outbox set available_at=clock_timestamp()-interval '1 second' where id=job;
 select x.token into tok from hotel_private.lease_email_jobs(1) x where x.job_id=job;
 if tok is null then raise exception 'retry not leaseable'; end if;
 perform set_config('hotel_test.leased_job',job::text,true);
 perform set_config('hotel_test.leased_token',tok::text,true);
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000123',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000123"}',true);
do $$ begin
 begin perform * from hotel_private.lease_email_jobs(1); raise exception 'client leased jobs'; exception when insufficient_privilege then null; end;
 perform public.hotel_set_customer_email_preferences('10000000-0000-0000-0000-000000000121','20000000-0000-0000-0000-000000000121',false,false);
end $$;
reset role;
do $$ begin
 if hotel_private.begin_email_dispatch(current_setting('hotel_test.leased_job')::uuid,current_setting('hotel_test.leased_token')::uuid) is not null then raise exception 'opted-out leased job dispatched'; end if;
 if (select count(*) from hotel_private.customer_email_outbox where status='accepted')<>1 or (select count(*) from hotel_private.customer_email_outbox where status='suppressed')<>1 or (select count(*) from hotel_private.customer_email_outbox where status='uncertain')<>1 then raise exception 'final state mismatch'; end if;
end $$;
rollback;

-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000101'),('00000000-0000-0000-0000-000000000102');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000101','00000000-0000-0000-0000-000000000101'),('30000000-0000-0000-0000-000000000102','00000000-0000-0000-0000-000000000102');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000101','customer-alpha','Alpha'),('10000000-0000-0000-0000-000000000102','customer-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000101','10000000-0000-0000-0000-000000000101','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000102','10000000-0000-0000-0000-000000000102','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000101','00000000-0000-0000-0000-000000000101'),('10000000-0000-0000-0000-000000000101','00000000-0000-0000-0000-000000000102');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000101','20000000-0000-0000-0000-000000000101','00000000-0000-0000-0000-000000000101','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000101','00000000-0000-0000-0000-000000000102','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000101','10000000-0000-0000-0000-000000000101','20000000-0000-0000-0000-000000000101','STD','Standard',2),
('40000000-0000-0000-0000-000000000102','10000000-0000-0000-0000-000000000102','20000000-0000-0000-0000-000000000102','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000101','10000000-0000-0000-0000-000000000101','20000000-0000-0000-0000-000000000101','40000000-0000-0000-0000-000000000101','101',2,'active'),
('50000000-0000-0000-0000-000000000102','10000000-0000-0000-0000-000000000101','20000000-0000-0000-0000-000000000101','40000000-0000-0000-0000-000000000101','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000103','10000000-0000-0000-0000-000000000102','20000000-0000-0000-0000-000000000102','40000000-0000-0000-0000-000000000102','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000103','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000104','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000105','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000103','00000000-0000-0000-0000-000000000103'),
('30000000-0000-0000-0000-000000000104','00000000-0000-0000-0000-000000000104'),
('30000000-0000-0000-0000-000000000105','00000000-0000-0000-0000-000000000105');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000101','10000000-0000-0000-0000-000000000101','20000000-0000-0000-0000-000000000101','40000000-0000-0000-0000-000000000101','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000101','00000000-0000-0000-0000-000000000102'),
('60000000-0000-0000-0000-000000000102','10000000-0000-0000-0000-000000000102','20000000-0000-0000-0000-000000000102','40000000-0000-0000-0000-000000000102','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000101','00000000-0000-0000-0000-000000000102');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000104','10000000-0000-0000-0000-000000000101','20000000-0000-0000-0000-000000000101','40000000-0000-0000-0000-000000000101','104',2);
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000101',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000101"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000101'; p uuid:='20000000-0000-0000-0000-000000000101'; r uuid:='50000000-0000-0000-0000-000000000101'; plan uuid:='60000000-0000-0000-0000-000000000101'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; b uuid; other uuid; secret text;
begin
 b:=public.hotel_create_priced_reservation(c,p,r,a,a+2,2,0,gen_random_uuid(),'Customer One','customer1@example.test',null,'direct','confirmed',plan,null,23000);
 other:=public.hotel_create_priced_reservation(c,p,r,a+4,a+6,2,0,gen_random_uuid(),'Customer Two','customer2@example.test',null,'direct','confirmed',plan,null,23000);
 secret:=public.hotel_issue_booking_claim(c,p,b);
 perform set_config('hotel_test.customer_booking',b::text,true);
 perform set_config('hotel_test.customer_secret',secret,true);
 perform set_config('hotel_test.other_booking',other::text,true);
 perform set_config('hotel_test.other_secret',public.hotel_issue_booking_claim(c,p,other),true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000104',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000104"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000101'; p uuid:='20000000-0000-0000-0000-000000000101'; b uuid:=current_setting('hotel_test.customer_booking')::uuid; other uuid:=current_setting('hotel_test.other_booking')::uuid; begin
 if public.hotel_claim_booking(c,p,b,current_setting('hotel_test.customer_secret')) then raise exception 'wrong email claimed booking'; end if;
 if not public.hotel_claim_booking(c,p,other,current_setting('hotel_test.other_secret')) then raise exception 'second customer claim failed'; end if;
 if (select count(*) from public.hotel_customer_bookings(c,p))<>1 or exists(select 1 from public.hotel_customer_booking_feed(c,p) f where f.reservation_id=b) then raise exception 'foreign booking leak'; end if;
 if public.hotel_mark_booking_event_read(c,p,'booking:99999999') then raise exception 'unknown event read'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000103',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000103"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000101'; p uuid:='20000000-0000-0000-0000-000000000101'; b uuid:=current_setting('hotel_test.customer_booking')::uuid; a date:=(now() at time zone 'Asia/Riyadh')::date+1; alloc uuid; q jsonb; req uuid:=gen_random_uuid(); event text;
begin
 if public.hotel_claim_booking(c,p,b,repeat('0',64)) then raise exception 'invalid code accepted'; end if;
 if not public.hotel_claim_booking(c,p,b,current_setting('hotel_test.customer_secret')) or public.hotel_claim_booking(c,p,b,current_setting('hotel_test.customer_secret')) then raise exception 'single-use claim failure'; end if;
 select x.allocation_id into alloc from public.hotel_customer_bookings(c,p) x where x.reservation_id=b;
 if alloc is null or (select count(*) from public.hotel_customer_bookings(c,p))<>1 then raise exception 'booking ownership failure'; end if;
 select x.event_key into event from public.hotel_customer_booking_feed(c,p) x where x.reservation_id=b and x.kind='created';
 if event is null or not public.hotel_mark_booking_event_read(c,p,event) or not exists(select 1 from public.hotel_customer_booking_feed(c,p) x where x.event_key=event and x.is_read) then raise exception 'read receipt missing'; end if;
 q:=public.hotel_customer_date_quote(c,p,b,alloc,a,a+3,false);
 if (q->>'totalMinor')::bigint<>34500 then raise exception 'customer quote wrong'; end if;
 begin perform public.hotel_request_customer_dates(c,p,b,alloc,a,a+3,false,1,req); raise exception 'wrong price accepted'; exception when invalid_parameter_value then null; end;
 if public.hotel_request_customer_dates(c,p,b,alloc,a,a+3,false,34500,req) is distinct from req or public.hotel_request_customer_dates(c,p,b,alloc,a,a+3,false,34500,req) is distinct from req then raise exception 'request replay failed'; end if;
 if not exists(select 1 from public.hotel_customer_booking_feed(c,p) x where x.kind='date_request_submitted' and not x.is_read) then raise exception 'submission notification missing'; end if;
 begin perform public.hotel_decide_customer_dates(c,p,req,true,'Forbidden'); raise exception 'customer self-approved'; exception when insufficient_privilege then null; end;
 if not exists(select 1 from public.hotel_customer_bookings(c,p) x where x.reservation_id=b and x.departure=a+2 and x.total_minor=23000) then raise exception 'request modified booking prematurely'; end if;
 perform set_config('hotel_test.date_req',req::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000101',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000101"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000101'; p uuid:='20000000-0000-0000-0000-000000000101'; req uuid:=current_setting('hotel_test.date_req')::uuid; begin
 if (select count(*) from public.hotel_list_staff_date_requests(c,p))<>1 then raise exception 'staff queue missing'; end if;
 if public.hotel_decide_customer_dates(c,p,req,true,'Approved')<>'approved' or public.hotel_decide_customer_dates(c,p,req,true,'Approved')<>'approved' then raise exception 'approval failed'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000103',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000103"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000101'; p uuid:='20000000-0000-0000-0000-000000000101'; b uuid:=current_setting('hotel_test.customer_booking')::uuid; a date:=(now() at time zone 'Asia/Riyadh')::date+1; alloc uuid; req uuid:=gen_random_uuid(); begin
 if not exists(select 1 from public.hotel_customer_bookings(c,p) x where x.reservation_id=b and x.departure=a+3 and x.total_minor=34500) then raise exception 'approved amendment missing'; end if;
 if (select count(*) from public.hotel_customer_booking_feed(c,p) x where x.kind='dates_changed' and x.total_minor=34500)<>1 or (select count(*) from public.hotel_customer_booking_feed(c,p) x where x.kind='date_request_approved')<>1 then raise exception 'approval notifications missing or duplicated'; end if;
 select x.allocation_id into alloc from public.hotel_customer_bookings(c,p) x where x.reservation_id=b;
 perform public.hotel_request_customer_dates(c,p,b,alloc,a,a+2,false,23000,req);
 if not public.hotel_withdraw_customer_dates(c,p,req) or public.hotel_withdraw_customer_dates(c,p,req) then raise exception 'withdrawal failed'; end if;
 if not exists(select 1 from public.hotel_customer_booking_feed(c,p) x where x.kind='date_request_withdrawn') then raise exception 'withdraw notification missing'; end if;
 req:=gen_random_uuid();
 perform public.hotel_request_customer_dates(c,p,b,alloc,a,a+2,false,23000,req);
 perform set_config('hotel_test.stale_request',req::text,true);
end $$;
reset role;
update hotel_private.rate_plans set nightly_minor=12000 where id='60000000-0000-0000-0000-000000000101';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000101',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000101"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000101'; p uuid:='20000000-0000-0000-0000-000000000101'; req uuid:=current_setting('hotel_test.stale_request')::uuid; begin
 begin perform public.hotel_decide_customer_dates(c,p,req,true,'Changed price'); raise exception 'stale quote approved'; exception when invalid_parameter_value then null; end;
 if (select count(*) from public.hotel_list_staff_date_requests(c,p) x where x.request_id=req)<>1 then raise exception 'failed approval lost request'; end if;
 if public.hotel_decide_customer_dates(c,p,req,false,'New price requires new consent')<>'rejected' then raise exception 'reject failed'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000103',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000103"}',true);
do $$ begin
 if not exists(select 1 from public.hotel_customer_booking_feed('10000000-0000-0000-0000-000000000101','20000000-0000-0000-0000-000000000101') x where x.kind='date_request_rejected') then raise exception 'rejection notification missing'; end if;
 if not exists(select 1 from public.hotel_customer_bookings('10000000-0000-0000-0000-000000000101','20000000-0000-0000-0000-000000000101') x where x.total_minor=34500) then raise exception 'failed approval altered price'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000101',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000101"}',true);
do $$ begin
 if not public.hotel_revoke_booking_claim('10000000-0000-0000-0000-000000000101','20000000-0000-0000-0000-000000000101',current_setting('hotel_test.customer_booking')::uuid) then raise exception 'revoke failed'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000103',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000103"}',true);
do $$ begin
 if exists(select 1 from public.hotel_customer_bookings('10000000-0000-0000-0000-000000000101','20000000-0000-0000-0000-000000000101')) or exists(select 1 from public.hotel_customer_booking_feed('10000000-0000-0000-0000-000000000101','20000000-0000-0000-0000-000000000101')) then raise exception 'revoked link still visible'; end if;
end $$;
reset role;
rollback;

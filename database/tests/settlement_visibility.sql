-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000171'),('00000000-0000-0000-0000-000000000172');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000171','00000000-0000-0000-0000-000000000171'),('30000000-0000-0000-0000-000000000172','00000000-0000-0000-0000-000000000172');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000171','visibility-alpha','Alpha'),('10000000-0000-0000-0000-000000000172','visibility-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000171','10000000-0000-0000-0000-000000000171','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000172','10000000-0000-0000-0000-000000000172','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000171','00000000-0000-0000-0000-000000000171'),('10000000-0000-0000-0000-000000000171','00000000-0000-0000-0000-000000000172');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000171','20000000-0000-0000-0000-000000000171','00000000-0000-0000-0000-000000000171','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000171','00000000-0000-0000-0000-000000000172','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000171','10000000-0000-0000-0000-000000000171','20000000-0000-0000-0000-000000000171','STD','Standard',2),
('40000000-0000-0000-0000-000000000172','10000000-0000-0000-0000-000000000172','20000000-0000-0000-0000-000000000172','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000171','10000000-0000-0000-0000-000000000171','20000000-0000-0000-0000-000000000171','40000000-0000-0000-0000-000000000171','101',2,'active'),
('50000000-0000-0000-0000-000000000172','10000000-0000-0000-0000-000000000171','20000000-0000-0000-0000-000000000171','40000000-0000-0000-0000-000000000171','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000173','10000000-0000-0000-0000-000000000172','20000000-0000-0000-0000-000000000172','40000000-0000-0000-0000-000000000172','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000173','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000174','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000175','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000173','00000000-0000-0000-0000-000000000173'),
('30000000-0000-0000-0000-000000000174','00000000-0000-0000-0000-000000000174'),
('30000000-0000-0000-0000-000000000175','00000000-0000-0000-0000-000000000175');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000171','10000000-0000-0000-0000-000000000171','20000000-0000-0000-0000-000000000171','40000000-0000-0000-0000-000000000171','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000171','00000000-0000-0000-0000-000000000172'),
('60000000-0000-0000-0000-000000000172','10000000-0000-0000-0000-000000000172','20000000-0000-0000-0000-000000000172','40000000-0000-0000-0000-000000000172','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000171','00000000-0000-0000-0000-000000000172');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000174','10000000-0000-0000-0000-000000000171','20000000-0000-0000-0000-000000000171','40000000-0000-0000-0000-000000000171','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000171','00000000-0000-0000-0000-000000000172','financeDirector');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000171',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000171"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000171'; p uuid:='20000000-0000-0000-0000-000000000171'; r uuid:='50000000-0000-0000-0000-000000000171'; plan uuid:='60000000-0000-0000-0000-000000000171'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; b uuid;
begin
 b:=public.hotel_create_priced_reservation(c,p,r,a,a+2,2,0,gen_random_uuid(),'Test Guest','customer1@example.test',null,'direct','confirmed',plan,null,23000);
 perform set_config('hotel_test.settlement_booking',b::text,true);
 perform set_config('hotel_test.settlement_claim',public.hotel_issue_booking_claim(c,p,b),true);
 begin perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'receipt',23000,'SAR','cash','receipt-1'); raise exception 'manager wrote settlement'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000172',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000172"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000171'; p uuid:='20000000-0000-0000-0000-000000000171'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; req uuid:=gen_random_uuid(); entry uuid; s jsonb;
begin
 begin perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'receipt',23001,'SAR','cash','overpayment'); raise exception 'overpayment allowed'; exception when invalid_parameter_value then null; end;
 entry:=public.hotel_record_reservation_settlement(c,p,b,req,'receipt',23000,'SAR','cash','receipt-1');
 if public.hotel_record_reservation_settlement(c,p,b,req,'receipt',23000,'SAR','cash','receipt-1') is distinct from entry then raise exception 'replay failed'; end if;
 begin perform public.hotel_record_reservation_settlement(c,p,b,req,'receipt',1,'SAR','cash','receipt-1'); raise exception 'changed replay allowed'; exception when invalid_parameter_value then null; end;
 s:=public.hotel_reservation_settlement_summary(c,p,b);
 if (s->>'dueMinor')::bigint<>0 or (s->>'recordedNetMinor')::bigint<>23000 then raise exception 'receipt balance mismatch'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000171',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000171"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000171'; p uuid:='20000000-0000-0000-0000-000000000171'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; plan uuid:='60000000-0000-0000-0000-000000000171'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; alloc uuid;
begin
 alloc:=(public.hotel_read_priced_reservation(c,p,b)->>'allocationId')::uuid;
 perform public.hotel_change_reservation_dates(c,p,b,alloc,a,a+3,plan,null,34500,gen_random_uuid(),'Extend');
 if (public.hotel_reservation_settlement_summary(c,p,b)->>'dueMinor')::bigint<>11500 then raise exception 'extension balance wrong'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000172',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000172"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000171'; p uuid:='20000000-0000-0000-0000-000000000171'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; begin
 begin perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'receipt',11500,'USD','cash','wrong-currency'); raise exception 'wrong currency accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'receipt',11500,'SAR','cash','receipt-1'); raise exception 'duplicate reference accepted'; exception when unique_violation then null; end;
 perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'receipt',11500,'SAR','cash','receipt-2');
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000171',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000171"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000171'; p uuid:='20000000-0000-0000-0000-000000000171'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; plan uuid:='60000000-0000-0000-0000-000000000171'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; begin
 perform public.hotel_change_reservation_dates(c,p,b,(public.hotel_read_priced_reservation(c,p,b)->>'allocationId')::uuid,a,a+2,plan,null,23000,gen_random_uuid(),'Shorten');
 if (public.hotel_reservation_settlement_summary(c,p,b)->>'creditMinor')::bigint<>11500 then raise exception 'shortening credit wrong'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000172',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000172"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000171'; p uuid:='20000000-0000-0000-0000-000000000171'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; begin
 begin perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'refund',11501,'SAR','cash','refund-over'); raise exception 'excess refund accepted'; exception when invalid_parameter_value then null; end;
 perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'refund',11500,'SAR','cash','refund-1');
 if (public.hotel_reservation_settlement_summary(c,p,b)->>'creditMinor')::bigint<>0 then raise exception 'refund balance wrong'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000173',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000173"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000171'; p uuid:='20000000-0000-0000-0000-000000000171'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; begin
 begin perform public.hotel_reservation_settlement_summary(c,p,b); raise exception 'unlinked customer read'; exception when insufficient_privilege then null; end;
 if not public.hotel_claim_booking(c,p,b,current_setting('hotel_test.settlement_claim')) then raise exception 'claim failed'; end if;
 if (public.hotel_reservation_settlement_summary(c,p,b)->>'recordedNetMinor')::bigint<>23000 then raise exception 'owned balance wrong'; end if;
 begin perform * from hotel_private.reservation_settlement_entries; raise exception 'raw ledger exposed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.reservation_price_adjustments where company_id='10000000-0000-0000-0000-000000000171')<>2 or (select sum(delta_minor) from hotel_private.reservation_price_adjustments where company_id='10000000-0000-0000-0000-000000000171')<>0 then raise exception 'price adjustment history wrong'; end if;
 if (select count(*) from hotel_private.reservation_settlement_entries where company_id='10000000-0000-0000-0000-000000000171')<>3 then raise exception 'settlement entry count wrong'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000173',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000173"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000171'; p uuid:='20000000-0000-0000-0000-000000000171'; k text; begin
 if (select count(*) from public.hotel_customer_booking_feed(c,p) where kind='receipt_recorded')<>2 or (select count(*) from public.hotel_customer_booking_feed(c,p) where kind='refund_recorded' and total_minor=11500)<>1 then raise exception 'settlement event missing or repeated'; end if;
 select event_key into k from public.hotel_customer_booking_feed(c,p) where kind='refund_recorded';
 if not public.hotel_mark_booking_event_read(c,p,k) then raise exception 'receipt read failed'; end if;
 begin perform * from public.hotel_finance_settlement_worklist(c,p); raise exception 'customer finance access'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000174',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000174"}',true);
do $$ begin
 if exists(select 1 from public.hotel_customer_booking_feed('10000000-0000-0000-0000-000000000171','20000000-0000-0000-0000-000000000171')) then raise exception 'unlinked customer event leak'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000172',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000172"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000171'; p uuid:='20000000-0000-0000-0000-000000000171'; begin
 if (select count(*) from public.hotel_finance_settlement_worklist(c,p) where (summary->>'recordedNetMinor')::bigint=23000 and (summary->>'dueMinor')::bigint=0)<>1 then raise exception 'finance worklist wrong'; end if;
 begin perform * from public.hotel_finance_settlement_worklist('10000000-0000-0000-0000-000000000172','20000000-0000-0000-0000-000000000172'); raise exception 'foreign worklist access'; exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;

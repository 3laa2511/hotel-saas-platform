-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000161'),('00000000-0000-0000-0000-000000000162');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000161','00000000-0000-0000-0000-000000000161'),('30000000-0000-0000-0000-000000000162','00000000-0000-0000-0000-000000000162');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000161','settlement-alpha','Alpha'),('10000000-0000-0000-0000-000000000162','settlement-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000161','10000000-0000-0000-0000-000000000161','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000162','10000000-0000-0000-0000-000000000162','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000161','00000000-0000-0000-0000-000000000161'),('10000000-0000-0000-0000-000000000161','00000000-0000-0000-0000-000000000162');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000161','20000000-0000-0000-0000-000000000161','00000000-0000-0000-0000-000000000161','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000161','00000000-0000-0000-0000-000000000162','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000161','10000000-0000-0000-0000-000000000161','20000000-0000-0000-0000-000000000161','STD','Standard',2),
('40000000-0000-0000-0000-000000000162','10000000-0000-0000-0000-000000000162','20000000-0000-0000-0000-000000000162','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000161','10000000-0000-0000-0000-000000000161','20000000-0000-0000-0000-000000000161','40000000-0000-0000-0000-000000000161','101',2,'active'),
('50000000-0000-0000-0000-000000000162','10000000-0000-0000-0000-000000000161','20000000-0000-0000-0000-000000000161','40000000-0000-0000-0000-000000000161','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000163','10000000-0000-0000-0000-000000000162','20000000-0000-0000-0000-000000000162','40000000-0000-0000-0000-000000000162','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000163','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000164','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000165','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000163','00000000-0000-0000-0000-000000000163'),
('30000000-0000-0000-0000-000000000164','00000000-0000-0000-0000-000000000164'),
('30000000-0000-0000-0000-000000000165','00000000-0000-0000-0000-000000000165');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000161','10000000-0000-0000-0000-000000000161','20000000-0000-0000-0000-000000000161','40000000-0000-0000-0000-000000000161','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000161','00000000-0000-0000-0000-000000000162'),
('60000000-0000-0000-0000-000000000162','10000000-0000-0000-0000-000000000162','20000000-0000-0000-0000-000000000162','40000000-0000-0000-0000-000000000162','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000161','00000000-0000-0000-0000-000000000162');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000164','10000000-0000-0000-0000-000000000161','20000000-0000-0000-0000-000000000161','40000000-0000-0000-0000-000000000161','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000161','00000000-0000-0000-0000-000000000162','financeDirector');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000161',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000161"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000161'; p uuid:='20000000-0000-0000-0000-000000000161'; r uuid:='50000000-0000-0000-0000-000000000161'; plan uuid:='60000000-0000-0000-0000-000000000161'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; b uuid;
begin
 b:=public.hotel_create_priced_reservation(c,p,r,a,a+2,2,0,gen_random_uuid(),'Test Guest','customer1@example.test',null,'direct','confirmed',plan,null,23000);
 perform set_config('hotel_test.settlement_booking',b::text,true);
 perform set_config('hotel_test.settlement_claim',public.hotel_issue_booking_claim(c,p,b),true);
 begin perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'receipt',23000,'SAR','cash','receipt-1'); raise exception 'manager wrote settlement'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000162',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000162"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000161'; p uuid:='20000000-0000-0000-0000-000000000161'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; req uuid:=gen_random_uuid(); entry uuid; s jsonb;
begin
 begin perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'receipt',23001,'SAR','cash','overpayment'); raise exception 'overpayment allowed'; exception when invalid_parameter_value then null; end;
 entry:=public.hotel_record_reservation_settlement(c,p,b,req,'receipt',23000,'SAR','cash','receipt-1');
 if public.hotel_record_reservation_settlement(c,p,b,req,'receipt',23000,'SAR','cash','receipt-1') is distinct from entry then raise exception 'replay failed'; end if;
 begin perform public.hotel_record_reservation_settlement(c,p,b,req,'receipt',1,'SAR','cash','receipt-1'); raise exception 'changed replay allowed'; exception when invalid_parameter_value then null; end;
 s:=public.hotel_reservation_settlement_summary(c,p,b);
 if (s->>'dueMinor')::bigint<>0 or (s->>'recordedNetMinor')::bigint<>23000 then raise exception 'receipt balance mismatch'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000161',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000161"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000161'; p uuid:='20000000-0000-0000-0000-000000000161'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; plan uuid:='60000000-0000-0000-0000-000000000161'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; alloc uuid;
begin
 alloc:=(public.hotel_read_priced_reservation(c,p,b)->>'allocationId')::uuid;
 perform public.hotel_change_reservation_dates(c,p,b,alloc,a,a+3,plan,null,34500,gen_random_uuid(),'Extend');
 if (public.hotel_reservation_settlement_summary(c,p,b)->>'dueMinor')::bigint<>11500 then raise exception 'extension balance wrong'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000162',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000162"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000161'; p uuid:='20000000-0000-0000-0000-000000000161'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; begin
 begin perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'receipt',11500,'USD','cash','wrong-currency'); raise exception 'wrong currency accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'receipt',11500,'SAR','cash','receipt-1'); raise exception 'duplicate reference accepted'; exception when unique_violation then null; end;
 perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'receipt',11500,'SAR','cash','receipt-2');
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000161',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000161"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000161'; p uuid:='20000000-0000-0000-0000-000000000161'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; plan uuid:='60000000-0000-0000-0000-000000000161'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; begin
 perform public.hotel_change_reservation_dates(c,p,b,(public.hotel_read_priced_reservation(c,p,b)->>'allocationId')::uuid,a,a+2,plan,null,23000,gen_random_uuid(),'Shorten');
 if (public.hotel_reservation_settlement_summary(c,p,b)->>'creditMinor')::bigint<>11500 then raise exception 'shortening credit wrong'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000162',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000162"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000161'; p uuid:='20000000-0000-0000-0000-000000000161'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; begin
 begin perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'refund',11501,'SAR','cash','refund-over'); raise exception 'excess refund accepted'; exception when invalid_parameter_value then null; end;
 perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'refund',11500,'SAR','cash','refund-1');
 if (public.hotel_reservation_settlement_summary(c,p,b)->>'creditMinor')::bigint<>0 then raise exception 'refund balance wrong'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000163',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000163"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000161'; p uuid:='20000000-0000-0000-0000-000000000161'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; begin
 begin perform public.hotel_reservation_settlement_summary(c,p,b); raise exception 'unlinked customer read'; exception when insufficient_privilege then null; end;
 if not public.hotel_claim_booking(c,p,b,current_setting('hotel_test.settlement_claim')) then raise exception 'claim failed'; end if;
 if (public.hotel_reservation_settlement_summary(c,p,b)->>'recordedNetMinor')::bigint<>23000 then raise exception 'owned balance wrong'; end if;
 begin perform * from hotel_private.reservation_settlement_entries; raise exception 'raw ledger exposed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.reservation_price_adjustments where company_id='10000000-0000-0000-0000-000000000161')<>2 or (select sum(delta_minor) from hotel_private.reservation_price_adjustments where company_id='10000000-0000-0000-0000-000000000161')<>0 then raise exception 'price adjustment history wrong'; end if;
 if (select count(*) from hotel_private.reservation_settlement_entries where company_id='10000000-0000-0000-0000-000000000161')<>3 then raise exception 'settlement entry count wrong'; end if;
end $$;
rollback;

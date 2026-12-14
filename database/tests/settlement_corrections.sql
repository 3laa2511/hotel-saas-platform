-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000281'),('00000000-0000-0000-0000-000000000282');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000281','00000000-0000-0000-0000-000000000281'),('30000000-0000-0000-0000-000000000282','00000000-0000-0000-0000-000000000282');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000281','correction-alpha','Alpha'),('10000000-0000-0000-0000-000000000282','correction-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000281','10000000-0000-0000-0000-000000000281','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000282','10000000-0000-0000-0000-000000000282','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000281','00000000-0000-0000-0000-000000000281'),('10000000-0000-0000-0000-000000000281','00000000-0000-0000-0000-000000000282');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000281','20000000-0000-0000-0000-000000000281','00000000-0000-0000-0000-000000000281','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000281','00000000-0000-0000-0000-000000000282','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000281','10000000-0000-0000-0000-000000000281','20000000-0000-0000-0000-000000000281','STD','Standard',2),
('40000000-0000-0000-0000-000000000282','10000000-0000-0000-0000-000000000282','20000000-0000-0000-0000-000000000282','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000281','10000000-0000-0000-0000-000000000281','20000000-0000-0000-0000-000000000281','40000000-0000-0000-0000-000000000281','101',2,'active'),
('50000000-0000-0000-0000-000000000282','10000000-0000-0000-0000-000000000281','20000000-0000-0000-0000-000000000281','40000000-0000-0000-0000-000000000281','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000283','10000000-0000-0000-0000-000000000282','20000000-0000-0000-0000-000000000282','40000000-0000-0000-0000-000000000282','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000283','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000284','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000285','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000283','00000000-0000-0000-0000-000000000283'),
('30000000-0000-0000-0000-000000000284','00000000-0000-0000-0000-000000000284'),
('30000000-0000-0000-0000-000000000285','00000000-0000-0000-0000-000000000285');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000281','10000000-0000-0000-0000-000000000281','20000000-0000-0000-0000-000000000281','40000000-0000-0000-0000-000000000281','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000281','00000000-0000-0000-0000-000000000282'),
('60000000-0000-0000-0000-000000000282','10000000-0000-0000-0000-000000000282','20000000-0000-0000-0000-000000000282','40000000-0000-0000-0000-000000000282','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000281','00000000-0000-0000-0000-000000000282');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000284','10000000-0000-0000-0000-000000000281','20000000-0000-0000-0000-000000000281','40000000-0000-0000-0000-000000000281','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000281','00000000-0000-0000-0000-000000000282','financeDirector');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000281',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000281"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000281'; p uuid:='20000000-0000-0000-0000-000000000281'; r uuid:='50000000-0000-0000-0000-000000000281'; plan uuid:='60000000-0000-0000-0000-000000000281'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; b uuid;
begin
 b:=public.hotel_create_priced_reservation(c,p,r,a,a+2,2,0,gen_random_uuid(),'Test Guest','customer1@example.test',null,'direct','confirmed',plan,null,23000);
 perform set_config('hotel_test.settlement_booking',b::text,true);
 perform set_config('hotel_test.settlement_claim',public.hotel_issue_booking_claim(c,p,b),true);
 begin perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'receipt',23000,'SAR','cash','receipt-1'); raise exception 'manager wrote settlement'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000282',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000282"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000281'; p uuid:='20000000-0000-0000-0000-000000000281'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; req uuid:=gen_random_uuid(); entry uuid; s jsonb;
begin
 begin perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'receipt',23001,'SAR','cash','overpayment'); raise exception 'overpayment allowed'; exception when invalid_parameter_value then null; end;
 entry:=public.hotel_record_reservation_settlement(c,p,b,req,'receipt',23000,'SAR','cash','receipt-1');
 if public.hotel_record_reservation_settlement(c,p,b,req,'receipt',23000,'SAR','cash','receipt-1') is distinct from entry then raise exception 'replay failed'; end if;
 begin perform public.hotel_record_reservation_settlement(c,p,b,req,'receipt',1,'SAR','cash','receipt-1'); raise exception 'changed replay allowed'; exception when invalid_parameter_value then null; end;
 s:=public.hotel_reservation_settlement_summary(c,p,b);
 if (s->>'dueMinor')::bigint<>0 or (s->>'recordedNetMinor')::bigint<>23000 then raise exception 'receipt balance mismatch'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000281',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000281"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000281'; p uuid:='20000000-0000-0000-0000-000000000281'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; plan uuid:='60000000-0000-0000-0000-000000000281'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; alloc uuid;
begin
 alloc:=(public.hotel_read_priced_reservation(c,p,b)->>'allocationId')::uuid;
 perform public.hotel_change_reservation_dates(c,p,b,alloc,a,a+3,plan,null,34500,gen_random_uuid(),'Extend');
 if (public.hotel_reservation_settlement_summary(c,p,b)->>'dueMinor')::bigint<>11500 then raise exception 'extension balance wrong'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000282',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000282"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000281'; p uuid:='20000000-0000-0000-0000-000000000281'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; begin
 begin perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'receipt',11500,'USD','cash','wrong-currency'); raise exception 'wrong currency accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'receipt',11500,'SAR','cash','receipt-1'); raise exception 'duplicate reference accepted'; exception when unique_violation then null; end;
 perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'receipt',11500,'SAR','cash','receipt-2');
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000281',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000281"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000281'; p uuid:='20000000-0000-0000-0000-000000000281'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; plan uuid:='60000000-0000-0000-0000-000000000281'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; begin
 perform public.hotel_change_reservation_dates(c,p,b,(public.hotel_read_priced_reservation(c,p,b)->>'allocationId')::uuid,a,a+2,plan,null,23000,gen_random_uuid(),'Shorten');
 if (public.hotel_reservation_settlement_summary(c,p,b)->>'creditMinor')::bigint<>11500 then raise exception 'shortening credit wrong'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000282',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000282"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000281'; p uuid:='20000000-0000-0000-0000-000000000281'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; begin
 begin perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'refund',11501,'SAR','cash','refund-over'); raise exception 'excess refund accepted'; exception when invalid_parameter_value then null; end;
 perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'refund',11500,'SAR','cash','refund-1');
 if (public.hotel_reservation_settlement_summary(c,p,b)->>'creditMinor')::bigint<>0 then raise exception 'refund balance wrong'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000283',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000283"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000281'; p uuid:='20000000-0000-0000-0000-000000000281'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; begin
 begin perform public.hotel_reservation_settlement_summary(c,p,b); raise exception 'unlinked customer read'; exception when insufficient_privilege then null; end;
 if not public.hotel_claim_booking(c,p,b,current_setting('hotel_test.settlement_claim')) then raise exception 'claim failed'; end if;
 if (public.hotel_reservation_settlement_summary(c,p,b)->>'recordedNetMinor')::bigint<>23000 then raise exception 'owned balance wrong'; end if;
 begin perform * from hotel_private.reservation_settlement_entries; raise exception 'raw ledger exposed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.reservation_price_adjustments where company_id='10000000-0000-0000-0000-000000000281')<>2 or (select sum(delta_minor) from hotel_private.reservation_price_adjustments where company_id='10000000-0000-0000-0000-000000000281')<>0 then raise exception 'price adjustment history wrong'; end if;
 if (select count(*) from hotel_private.reservation_settlement_entries where company_id='10000000-0000-0000-0000-000000000281')<>3 then raise exception 'settlement entry count wrong'; end if;
end $$;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000286');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000286','00000000-0000-0000-0000-000000000286');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000281','00000000-0000-0000-0000-000000000286');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000281','00000000-0000-0000-0000-000000000286','financeDirector');
select set_config('hotel_test.original_refund',(select id::text from hotel_private.reservation_settlement_entries where company_id='10000000-0000-0000-0000-000000000281' and kind='refund'),true);
select set_config('hotel_test.original_receipt',(select id::text from hotel_private.reservation_settlement_entries where company_id='10000000-0000-0000-0000-000000000281' and kind='receipt' and amount_minor=11500),true);
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000282',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000282"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000281'; p uuid:='20000000-0000-0000-0000-000000000281'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; e uuid:=current_setting('hotel_test.original_refund')::uuid; req uuid:=gen_random_uuid(); rid uuid; begin
 begin perform public.hotel_request_settlement_correction(c,p,b,current_setting('hotel_test.original_receipt')::uuid,gen_random_uuid(),'Receipt error'); raise exception 'dependent receipt correction allowed'; exception when invalid_parameter_value then null; end;
 rid:=public.hotel_request_settlement_correction(c,p,b,e,req,'Refund was recorded in error');
 if public.hotel_request_settlement_correction(c,p,b,e,req,'Refund was recorded in error') is distinct from rid then raise exception 'request replay failed'; end if;
 begin perform public.hotel_decide_settlement_correction(c,p,rid,'approved','Self approval'); raise exception 'self approval allowed'; exception when insufficient_privilege then null; end;
 if (public.hotel_reservation_settlement_summary(c,p,b)->>'recordedNetMinor')::bigint<>23000 then raise exception 'pending request changed balance'; end if;
 perform set_config('hotel_test.correction_request',rid::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000286',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000286"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000281'; p uuid:='20000000-0000-0000-0000-000000000281'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; rid uuid:=current_setting('hotel_test.correction_request')::uuid; s jsonb; begin
 if not exists(select 1 from jsonb_array_elements(public.hotel_settlement_correction_register(c,p,b)->'requests') x where (x->>'id')::uuid=rid and (x->>'can_decide')::boolean) then raise exception 'independent approver not available'; end if;
 if public.hotel_decide_settlement_correction(c,p,rid,'approved','Verified recording error') is distinct from rid then raise exception 'approval failed'; end if;
 if public.hotel_decide_settlement_correction(c,p,rid,'approved','Verified recording error') is distinct from rid then raise exception 'approval replay failed'; end if;
 s:=public.hotel_reservation_financial_statement(c,p,b);
 if (s->>'reconciled')::boolean is distinct from true or (s->'summary'->>'recordedNetMinor')::bigint<>34500 or (s->'summary'->>'recordedRefundsMinor')::bigint<>0 or (s->'summary'->>'creditMinor')::bigint<>11500 then raise exception 'refund reversal balance mismatch: %',s; end if;
 if not exists(select 1 from jsonb_array_elements(s->'postings') j where (j->>'is_correction')::boolean is true) then raise exception 'correction posting missing'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000282',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000282"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000281'; p uuid:='20000000-0000-0000-0000-000000000281'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; e uuid:=current_setting('hotel_test.original_receipt')::uuid; rid uuid; begin
 begin perform public.hotel_request_settlement_correction(c,p,b,current_setting('hotel_test.original_refund')::uuid,gen_random_uuid(),'Duplicate correction'); raise exception 'reversed entry accepted'; exception when invalid_parameter_value then null; end;
 rid:=public.hotel_request_settlement_correction(c,p,b,e,gen_random_uuid(),'Receipt was recorded in error');
 perform set_config('hotel_test.correction_request',rid::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000286',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000286"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000281'; p uuid:='20000000-0000-0000-0000-000000000281'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; s jsonb; begin
 perform public.hotel_decide_settlement_correction(c,p,current_setting('hotel_test.correction_request')::uuid,'approved','Verified recording error');
 s:=public.hotel_reservation_financial_statement(c,p,b);
 if (s->>'reconciled')::boolean is distinct from true or (s->'summary'->>'recordedNetMinor')::bigint<>23000 or (s->'summary'->>'recordedReceiptsMinor')::bigint<>23000 or (s->'summary'->>'creditMinor')::bigint<>0 then raise exception 'receipt correction mismatch: %',s; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000283',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000283"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000281'; p uuid:='20000000-0000-0000-0000-000000000281'; b uuid:=current_setting('hotel_test.settlement_booking')::uuid; begin
 if (select count(*) from public.hotel_customer_booking_feed(c,p) where kind='settlement_corrected')<>2 then raise exception 'correction notification mismatch'; end if;
 begin perform public.hotel_settlement_correction_register(c,p,b); raise exception 'customer accessed corrections register'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.reservation_settlement_entries where company_id='10000000-0000-0000-0000-000000000281')<>5 then raise exception 'original entries lost or duplicate reversal'; end if;
 if (select count(*) from hotel_private.reservation_settlement_entries where company_id='10000000-0000-0000-0000-000000000281' and reversal_of is not null)<>2 then raise exception 'reversal count mismatch'; end if;
end $$;
rollback;

-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000251'),('00000000-0000-0000-0000-000000000252');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000251','00000000-0000-0000-0000-000000000251'),('30000000-0000-0000-0000-000000000252','00000000-0000-0000-0000-000000000252');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000251','refund-alpha','Alpha'),('10000000-0000-0000-0000-000000000252','refund-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000251','10000000-0000-0000-0000-000000000251','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000252','10000000-0000-0000-0000-000000000252','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000251','00000000-0000-0000-0000-000000000251'),('10000000-0000-0000-0000-000000000251','00000000-0000-0000-0000-000000000252');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000251','20000000-0000-0000-0000-000000000251','00000000-0000-0000-0000-000000000251','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000251','00000000-0000-0000-0000-000000000252','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000251','10000000-0000-0000-0000-000000000251','20000000-0000-0000-0000-000000000251','STD','Standard',2),
('40000000-0000-0000-0000-000000000252','10000000-0000-0000-0000-000000000252','20000000-0000-0000-0000-000000000252','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000251','10000000-0000-0000-0000-000000000251','20000000-0000-0000-0000-000000000251','40000000-0000-0000-0000-000000000251','101',2,'active'),
('50000000-0000-0000-0000-000000000252','10000000-0000-0000-0000-000000000251','20000000-0000-0000-0000-000000000251','40000000-0000-0000-0000-000000000251','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000253','10000000-0000-0000-0000-000000000252','20000000-0000-0000-0000-000000000252','40000000-0000-0000-0000-000000000252','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000253','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000254','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000255','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000253','00000000-0000-0000-0000-000000000253'),
('30000000-0000-0000-0000-000000000254','00000000-0000-0000-0000-000000000254'),
('30000000-0000-0000-0000-000000000255','00000000-0000-0000-0000-000000000255');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000251','10000000-0000-0000-0000-000000000251','20000000-0000-0000-0000-000000000251','40000000-0000-0000-0000-000000000251','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000251','00000000-0000-0000-0000-000000000252'),
('60000000-0000-0000-0000-000000000252','10000000-0000-0000-0000-000000000252','20000000-0000-0000-0000-000000000252','40000000-0000-0000-0000-000000000252','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000251','00000000-0000-0000-0000-000000000252');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000254','10000000-0000-0000-0000-000000000251','20000000-0000-0000-0000-000000000251','40000000-0000-0000-0000-000000000251','104',2);
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000251',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000251"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000251'; p uuid:='20000000-0000-0000-0000-000000000251'; r uuid:='50000000-0000-0000-0000-000000000251'; r2 uuid:='50000000-0000-0000-0000-000000000254'; plan uuid:='60000000-0000-0000-0000-000000000251'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; req uuid:=gen_random_uuid(); lines jsonb; g uuid; blocker uuid; s jsonb;
begin
 lines:=jsonb_build_array(jsonb_build_object('roomId',r,'planId',plan,'adults',2,'children',0,'guestName','Guest A','email','customer1@example.test','expectedTotal',23000),jsonb_build_object('roomId',r2,'planId',plan,'adults',1,'children',0,'guestName','Guest B','phone','0123','expectedTotal',23000));
 blocker:=public.hotel_create_priced_reservation(c,p,r2,a,a+2,1,0,gen_random_uuid(),'Blocker',null,'0123','direct','confirmed',plan,null,23000);
 begin perform public.hotel_create_reservation_group(c,p,req,'Corporate group','corporate',a,a+2,lines,46000); raise exception 'overlapping group accepted'; exception when unique_violation then null; end;
 if not exists(select 1 from public.hotel_available_rooms(c,p,'40000000-0000-0000-0000-000000000251',a,a+2,2,0) where room_id=r) then raise exception 'partial allocation persisted'; end if;
 perform public.hotel_transition_reservation(c,p,blocker,'cancel','Release fixture');
 begin perform public.hotel_create_reservation_group(c,p,req,'Corporate group','corporate',a,a+2,lines,1); raise exception 'wrong group total accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.hotel_create_reservation_group(c,p,req,'Corporate group','corporate',a,a+2,jsonb_build_array(lines->0,lines->0),46000); raise exception 'duplicate room accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.hotel_create_reservation_group(c,p,req,'Corporate group','corporate',a,a+2,jsonb_set(lines,'{1,expectedTotal}','1'),23001); raise exception 'wrong room quote accepted'; exception when invalid_parameter_value then null; end;
 g:=public.hotel_create_reservation_group(c,p,req,'Corporate group','corporate',a,a+2,lines,46000);
 if public.hotel_create_reservation_group(c,p,req,'Corporate group','corporate',a,a+2,jsonb_build_array(lines->1,lines->0),46000) is distinct from g then raise exception 'canonical replay failed'; end if;
 begin perform public.hotel_create_reservation_group(c,p,req,'Other name','corporate',a,a+2,lines,46000); raise exception 'changed replay accepted'; exception when invalid_parameter_value then null; end;
 s:=public.hotel_read_reservation_group(c,p,g);
 if jsonb_array_length(s->'members')<>2 or (s->>'initialTotalMinor')::bigint<>46000 or (s->>'activeTotalMinor')::bigint<>46000 then raise exception 'group read incorrect'; end if;
 if public.hotel_read_reservation_group(c,p,gen_random_uuid()) is not null then raise exception 'unknown group found'; end if;
 begin perform public.hotel_create_reservation_group(c,p,gen_random_uuid(),'Different group','direct',a,a+2,lines,46000); raise exception 'second group overlaps'; exception when unique_violation then null; end;
 perform set_config('hotel_test.group',g::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000252',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000252"}',true);
do $$ begin
 begin perform public.hotel_read_reservation_group('10000000-0000-0000-0000-000000000251','20000000-0000-0000-0000-000000000251',current_setting('hotel_test.group')::uuid); raise exception 'unauthorized group read'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.reservation_groups where company_id='10000000-0000-0000-0000-000000000251')<>1 then raise exception 'duplicate group'; end if;
 if (select count(*) from hotel_private.reservation_group_members where company_id='10000000-0000-0000-0000-000000000251')<>2 then raise exception 'partial group'; end if;
 if (select count(*) from hotel_private.room_nights where company_id='10000000-0000-0000-0000-000000000251')<>4 then raise exception 'unexpected room nights'; end if;
 if (select count(*) from hotel_private.reservation_subledger j join hotel_private.reservation_group_members m on m.reservation_id=j.reservation_id where m.company_id='10000000-0000-0000-0000-000000000251' and j.source_kind='initial_charge')<>2 then raise exception 'group postings missing'; end if;
end $$;
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000251','00000000-0000-0000-0000-000000000252','financeDirector');
select set_config('hotel_test.billing_member',(select reservation_id::text from hotel_private.reservation_group_members where group_id=current_setting('hotel_test.group')::uuid order by reservation_id limit 1),true);
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000252',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000252"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000251'; p uuid:='20000000-0000-0000-0000-000000000251'; g uuid:=current_setting('hotel_test.group')::uuid; acct uuid:=gen_random_uuid(); b uuid:=current_setting('hotel_test.billing_member')::uuid; req uuid:=gen_random_uuid(); h uuid; s jsonb;
begin
 if (public.hotel_group_billing_statement(c,p,g)->>'reviewRequired')::boolean is distinct from true then raise exception 'unapproved corporate credit'; end if;
 perform public.hotel_create_corporate_account(c,p,acct,'BILL','Billing company',60000);
 perform public.hotel_assign_group_corporate_payer(c,p,g,acct);
 s:=public.hotel_group_billing_statement(c,p,g);
 if (s->>'dueMinor')::bigint<>46000 then raise exception 'initial due mismatch'; end if;
 begin perform public.hotel_record_group_receipt(c,p,g,req,30000,46001,'SAR','cash','GROUP-1'); raise exception 'stale balance accepted'; exception when invalid_parameter_value then null; end;
 h:=public.hotel_record_group_receipt(c,p,g,req,30000,46000,'SAR','cash','GROUP-1');
 if public.hotel_record_group_receipt(c,p,g,req,30000,46000,'SAR','cash','GROUP-1') is distinct from h then raise exception 'replay failed'; end if;
 begin perform public.hotel_record_group_receipt(c,p,g,req,1,46000,'SAR','cash','GROUP-1'); raise exception 'changed replay accepted'; exception when invalid_parameter_value then null; end;
 s:=public.hotel_group_billing_statement(c,p,g);
 if (s->>'dueMinor')::bigint<>16000 or (s->>'recordedNetMinor')::bigint<>30000 or jsonb_array_length(s->'receipts')<>1 then raise exception 'group balance mismatch'; end if;
 if (select exposure_minor from public.hotel_corporate_account_register(c,p) where account_id=acct)<>16000 then raise exception 'corporate exposure mismatch'; end if;
 begin perform public.hotel_record_group_receipt(c,p,g,gen_random_uuid(),1,16000,'SAR','cash','GROUP-1'); raise exception 'duplicate group reference'; exception when unique_violation then null; end;
 select (x->>'reservationId')::uuid into b from jsonb_array_elements(s->'members') x where (x->'summary'->>'dueMinor')::bigint>0;
 begin perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'receipt',1,'SAR','cash','GROUP-1'); raise exception 'group reference reused individually'; exception when unique_violation then null; end;
 perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'receipt',1000,'SAR','cash','SINGLE-1');
 begin perform public.hotel_record_group_receipt(c,p,g,gen_random_uuid(),1,15000,'SAR','cash','SINGLE-1'); raise exception 'single reference reused in group'; exception when unique_violation then null; end;
 perform public.hotel_record_group_receipt(c,p,g,gen_random_uuid(),15000,15000,'SAR','cash','GROUP-2');
 if (public.hotel_group_billing_statement(c,p,g)->>'dueMinor')::bigint<>0 then raise exception 'final due mismatch'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000251',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000251"}',true);
do $$ begin
 begin perform public.hotel_group_billing_statement('10000000-0000-0000-0000-000000000251','20000000-0000-0000-0000-000000000251',current_setting('hotel_test.group')::uuid); raise exception 'unauthorized billing'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.group_receipts where company_id='10000000-0000-0000-0000-000000000251')<>2 then raise exception 'receipt header count'; end if;
 if exists(select 1 from hotel_private.group_receipts h where h.company_id='10000000-0000-0000-0000-000000000251' and h.amount_minor is distinct from (select sum(e.amount_minor)::bigint from hotel_private.reservation_settlement_entries e where e.group_receipt_id=h.id)) then raise exception 'receipt allocation mismatch'; end if;
 if (select sum(j.amount_minor) from hotel_private.reservation_subledger j where j.company_id='10000000-0000-0000-0000-000000000251' and j.source_kind='receipt')<>46000 then raise exception 'ledger receipt mismatch'; end if;
end $$;
select set_config('hotel_test.refund_receipt',(select id::text from hotel_private.group_receipts where company_id='10000000-0000-0000-0000-000000000251' and external_reference='GROUP-1'),true);
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000251',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000251"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000251'; p uuid:='20000000-0000-0000-0000-000000000251'; g uuid:=current_setting('hotel_test.group')::uuid; a date:=(now() at time zone 'Asia/Riyadh')::date+1; q jsonb; begin
 q:=public.hotel_quote_group_operation(c,p,g,'amend',a,a+1,false);
 perform public.hotel_apply_group_operation(c,p,g,gen_random_uuid(),'amend',a,a+1,false,q,'Shorten');
 begin perform public.hotel_group_refund_quote(c,p,g,current_setting('hotel_test.refund_receipt')::uuid); raise exception 'unauthorized refund quote'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000252',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000252"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000251'; p uuid:='20000000-0000-0000-0000-000000000251'; g uuid:=current_setting('hotel_test.group')::uuid; h uuid:=current_setting('hotel_test.refund_receipt')::uuid; req uuid:=gen_random_uuid(); q jsonb; refund uuid; begin
 q:=public.hotel_group_refund_quote(c,p,g,h);
 if (q->>'refundableMinor')::bigint<>18500 then raise exception 'refund quote mismatch: %',q; end if;
 begin perform public.hotel_record_group_refund(c,p,g,h,req,18501,18501,'REFUND-1','Shorter stay'); raise exception 'overrefund accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.hotel_record_group_refund(c,p,g,h,req,15000,18500,'GROUP-1','Shorter stay'); raise exception 'receipt reference reused'; exception when unique_violation then null; end;
 refund:=public.hotel_record_group_refund(c,p,g,h,req,15000,18500,'REFUND-1','Shorter stay');
 if public.hotel_record_group_refund(c,p,g,h,req,15000,18500,'REFUND-1','Shorter stay') is distinct from refund then raise exception 'refund replay failed'; end if;
 q:=public.hotel_group_refund_quote(c,p,g,h);
 if (q->>'refundableMinor')::bigint<>3500 or (q->>'previousRefundsMinor')::bigint<>15000 then raise exception 'remaining refundable wrong: %',q; end if;
 if (public.hotel_group_billing_statement(c,p,g)->>'creditMinor')::bigint<>8000 then raise exception 'group excess credit mismatch'; end if;
 perform public.hotel_record_group_refund(c,p,g,h,gen_random_uuid(),3500,3500,'REFUND-2','Shorter stay');
 if (public.hotel_group_refund_quote(c,p,g,h)->>'refundableMinor')::bigint<>0 then raise exception 'receipt overrefund possible'; end if;
end $$;
reset role;
do $$ begin
 if (select sum(amount_minor) from hotel_private.group_refunds where company_id='10000000-0000-0000-0000-000000000251')<>18500 then raise exception 'refund total mismatch'; end if;
 if exists(select 1 from hotel_private.group_refunds h where h.company_id='10000000-0000-0000-0000-000000000251' and h.amount_minor is distinct from (select sum(e.amount_minor)::bigint from hotel_private.reservation_settlement_entries e where e.group_refund_id=h.id)) then raise exception 'refund allocation mismatch'; end if;
 if (select sum(amount_minor) from hotel_private.reservation_subledger where company_id='10000000-0000-0000-0000-000000000251' and source_kind='refund')<>18500 then raise exception 'refund ledger mismatch'; end if;
end $$;
rollback;

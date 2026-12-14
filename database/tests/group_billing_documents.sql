-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000271'),('00000000-0000-0000-0000-000000000272');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000271','00000000-0000-0000-0000-000000000271'),('30000000-0000-0000-0000-000000000272','00000000-0000-0000-0000-000000000272');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000271','document-alpha','Alpha'),('10000000-0000-0000-0000-000000000272','document-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000271','10000000-0000-0000-0000-000000000271','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000272','10000000-0000-0000-0000-000000000272','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000271','00000000-0000-0000-0000-000000000271'),('10000000-0000-0000-0000-000000000271','00000000-0000-0000-0000-000000000272');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000271','20000000-0000-0000-0000-000000000271','00000000-0000-0000-0000-000000000271','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000271','00000000-0000-0000-0000-000000000272','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000271','10000000-0000-0000-0000-000000000271','20000000-0000-0000-0000-000000000271','STD','Standard',2),
('40000000-0000-0000-0000-000000000272','10000000-0000-0000-0000-000000000272','20000000-0000-0000-0000-000000000272','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000271','10000000-0000-0000-0000-000000000271','20000000-0000-0000-0000-000000000271','40000000-0000-0000-0000-000000000271','101',2,'active'),
('50000000-0000-0000-0000-000000000272','10000000-0000-0000-0000-000000000271','20000000-0000-0000-0000-000000000271','40000000-0000-0000-0000-000000000271','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000273','10000000-0000-0000-0000-000000000272','20000000-0000-0000-0000-000000000272','40000000-0000-0000-0000-000000000272','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000273','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000274','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000275','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000273','00000000-0000-0000-0000-000000000273'),
('30000000-0000-0000-0000-000000000274','00000000-0000-0000-0000-000000000274'),
('30000000-0000-0000-0000-000000000275','00000000-0000-0000-0000-000000000275');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000271','10000000-0000-0000-0000-000000000271','20000000-0000-0000-0000-000000000271','40000000-0000-0000-0000-000000000271','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000271','00000000-0000-0000-0000-000000000272'),
('60000000-0000-0000-0000-000000000272','10000000-0000-0000-0000-000000000272','20000000-0000-0000-0000-000000000272','40000000-0000-0000-0000-000000000272','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000271','00000000-0000-0000-0000-000000000272');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000274','10000000-0000-0000-0000-000000000271','20000000-0000-0000-0000-000000000271','40000000-0000-0000-0000-000000000271','104',2);
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000271',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000271"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000271'; p uuid:='20000000-0000-0000-0000-000000000271'; r uuid:='50000000-0000-0000-0000-000000000271'; r2 uuid:='50000000-0000-0000-0000-000000000274'; plan uuid:='60000000-0000-0000-0000-000000000271'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; req uuid:=gen_random_uuid(); lines jsonb; g uuid; blocker uuid; s jsonb;
begin
 lines:=jsonb_build_array(jsonb_build_object('roomId',r,'planId',plan,'adults',2,'children',0,'guestName','Guest A','email','customer1@example.test','expectedTotal',23000),jsonb_build_object('roomId',r2,'planId',plan,'adults',1,'children',0,'guestName','Guest B','phone','0123','expectedTotal',23000));
 blocker:=public.hotel_create_priced_reservation(c,p,r2,a,a+2,1,0,gen_random_uuid(),'Blocker',null,'0123','direct','confirmed',plan,null,23000);
 begin perform public.hotel_create_reservation_group(c,p,req,'Corporate group','corporate',a,a+2,lines,46000); raise exception 'overlapping group accepted'; exception when unique_violation then null; end;
 if not exists(select 1 from public.hotel_available_rooms(c,p,'40000000-0000-0000-0000-000000000271',a,a+2,2,0) where room_id=r) then raise exception 'partial allocation persisted'; end if;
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
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000272',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000272"}',true);
do $$ begin
 begin perform public.hotel_read_reservation_group('10000000-0000-0000-0000-000000000271','20000000-0000-0000-0000-000000000271',current_setting('hotel_test.group')::uuid); raise exception 'unauthorized group read'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.reservation_groups where company_id='10000000-0000-0000-0000-000000000271')<>1 then raise exception 'duplicate group'; end if;
 if (select count(*) from hotel_private.reservation_group_members where company_id='10000000-0000-0000-0000-000000000271')<>2 then raise exception 'partial group'; end if;
 if (select count(*) from hotel_private.room_nights where company_id='10000000-0000-0000-0000-000000000271')<>4 then raise exception 'unexpected room nights'; end if;
 if (select count(*) from hotel_private.reservation_subledger j join hotel_private.reservation_group_members m on m.reservation_id=j.reservation_id where m.company_id='10000000-0000-0000-0000-000000000271' and j.source_kind='initial_charge')<>2 then raise exception 'group postings missing'; end if;
end $$;
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000271','00000000-0000-0000-0000-000000000272','financeDirector');
select set_config('hotel_test.billing_member',(select reservation_id::text from hotel_private.reservation_group_members where group_id=current_setting('hotel_test.group')::uuid order by reservation_id limit 1),true);
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000272',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000272"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000271'; p uuid:='20000000-0000-0000-0000-000000000271'; g uuid:=current_setting('hotel_test.group')::uuid; acct uuid:=gen_random_uuid(); b uuid:=current_setting('hotel_test.billing_member')::uuid; req uuid:=gen_random_uuid(); h uuid; s jsonb;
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
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000271',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000271"}',true);
do $$ begin
 begin perform public.hotel_group_billing_statement('10000000-0000-0000-0000-000000000271','20000000-0000-0000-0000-000000000271',current_setting('hotel_test.group')::uuid); raise exception 'unauthorized billing'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.group_receipts where company_id='10000000-0000-0000-0000-000000000271')<>2 then raise exception 'receipt header count'; end if;
 if exists(select 1 from hotel_private.group_receipts h where h.company_id='10000000-0000-0000-0000-000000000271' and h.amount_minor is distinct from (select sum(e.amount_minor)::bigint from hotel_private.reservation_settlement_entries e where e.group_receipt_id=h.id)) then raise exception 'receipt allocation mismatch'; end if;
 if (select sum(j.amount_minor) from hotel_private.reservation_subledger j where j.company_id='10000000-0000-0000-0000-000000000271' and j.source_kind='receipt')<>46000 then raise exception 'ledger receipt mismatch'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000272',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000272"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000271'; p uuid:='20000000-0000-0000-0000-000000000271'; g uuid:=current_setting('hotel_test.group')::uuid; q jsonb; k uuid:=gen_random_uuid(); d uuid; begin
 begin perform public.hotel_quote_group_document(c,p,g); raise exception 'unapproved terms accepted'; exception when invalid_parameter_value then null; end;
 perform public.hotel_approve_existing_group_terms(c,p,g,30);
 q:=public.hotel_quote_group_document(c,p,g);
 if q->>'kind'<>'initialDemand' or (q->>'totalMinor')::bigint<>46000 or jsonb_array_length(q->'lines')<>2 then raise exception 'initial quote wrong: %',q; end if;
 begin perform public.hotel_issue_group_document(c,p,g,k,jsonb_set(q,'{totalMinor}','1')); raise exception 'altered quote accepted'; exception when invalid_parameter_value then null; end;
 d:=public.hotel_issue_group_document(c,p,g,k,q);
 if public.hotel_issue_group_document(c,p,g,k,q) is distinct from d then raise exception 'document replay failed'; end if;
 if public.hotel_read_group_document(c,p,g,d)->'snapshot' is distinct from q then raise exception 'snapshot mismatch'; end if;
 if public.hotel_quote_group_document(c,p,g) is not null then raise exception 'duplicate demand available'; end if;
 perform set_config('hotel_test.initial_doc',d::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000271',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000271"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000271'; p uuid:='20000000-0000-0000-0000-000000000271'; g uuid:=current_setting('hotel_test.group')::uuid; a date:=(now() at time zone 'Asia/Riyadh')::date+1; q jsonb; begin
 q:=public.hotel_quote_group_operation(c,p,g,'amend',a,a+3,false);
 perform public.hotel_apply_group_operation(c,p,g,gen_random_uuid(),'amend',a,a+3,false,q,'Extend');
 q:=public.hotel_quote_group_operation(c,p,g,'amend',a,a+1,false);
 perform public.hotel_apply_group_operation(c,p,g,gen_random_uuid(),'amend',a,a+1,false,q,'Shorten');
 begin perform public.hotel_list_group_documents(c,p,g); raise exception 'unauthorized list'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000272',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000272"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000271'; p uuid:='20000000-0000-0000-0000-000000000271'; g uuid:=current_setting('hotel_test.group')::uuid; q jsonb; d uuid; initial uuid:=current_setting('hotel_test.initial_doc')::uuid; begin
 q:=public.hotel_quote_group_document(c,p,g);
 if q->>'kind'<>'debitAdjustment' or (q->>'totalMinor')::bigint<>23000 or (q->>'initialDocumentId')::uuid<>initial then raise exception 'debit quote wrong: %',q; end if;
 d:=public.hotel_issue_group_document(c,p,g,gen_random_uuid(),q);
 if (public.hotel_read_group_document(c,p,g,d)->>'documentNo')::bigint<>2 then raise exception 'debit number wrong'; end if;
 q:=public.hotel_quote_group_document(c,p,g);
 if q->>'kind'<>'creditAdjustment' or (q->>'totalMinor')::bigint<>46000 then raise exception 'credit quote wrong: %',q; end if;
 d:=public.hotel_issue_group_document(c,p,g,gen_random_uuid(),q);
 if (public.hotel_read_group_document(c,p,g,d)->>'documentNo')::bigint<>3 then raise exception 'credit number wrong'; end if;
 if jsonb_array_length(public.hotel_list_group_documents(c,p,g))<>3 or public.hotel_quote_group_document(c,p,g) is not null then raise exception 'duplicate issuance'; end if;
 if (public.hotel_read_group_document(c,p,g,initial)->'snapshot'->>'totalMinor')::bigint<>46000 then raise exception 'original document changed'; end if;
 if (public.hotel_group_billing_statement(c,p,g)->>'creditMinor')::bigint<>23000 then raise exception 'documents altered payment balance'; end if;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.group_document_sources where company_id='10000000-0000-0000-0000-000000000271')<>6 then raise exception 'source count mismatch'; end if;
 if (select sum(case when kind='creditAdjustment' then -total_minor else total_minor end) from hotel_private.group_billing_documents where company_id='10000000-0000-0000-0000-000000000271')<>23000 then raise exception 'document net mismatch'; end if;
end $$;
rollback;

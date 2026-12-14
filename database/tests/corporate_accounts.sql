-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000231'),('00000000-0000-0000-0000-000000000232');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000231','00000000-0000-0000-0000-000000000231'),('30000000-0000-0000-0000-000000000232','00000000-0000-0000-0000-000000000232');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000231','corporate-alpha','Alpha'),('10000000-0000-0000-0000-000000000232','corporate-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000231','10000000-0000-0000-0000-000000000231','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000232','10000000-0000-0000-0000-000000000232','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000231','00000000-0000-0000-0000-000000000231'),('10000000-0000-0000-0000-000000000231','00000000-0000-0000-0000-000000000232');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000231','20000000-0000-0000-0000-000000000231','00000000-0000-0000-0000-000000000231','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000231','00000000-0000-0000-0000-000000000232','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000231','10000000-0000-0000-0000-000000000231','20000000-0000-0000-0000-000000000231','STD','Standard',2),
('40000000-0000-0000-0000-000000000232','10000000-0000-0000-0000-000000000232','20000000-0000-0000-0000-000000000232','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000231','10000000-0000-0000-0000-000000000231','20000000-0000-0000-0000-000000000231','40000000-0000-0000-0000-000000000231','101',2,'active'),
('50000000-0000-0000-0000-000000000232','10000000-0000-0000-0000-000000000231','20000000-0000-0000-0000-000000000231','40000000-0000-0000-0000-000000000231','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000233','10000000-0000-0000-0000-000000000232','20000000-0000-0000-0000-000000000232','40000000-0000-0000-0000-000000000232','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000233','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000234','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000235','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000233','00000000-0000-0000-0000-000000000233'),
('30000000-0000-0000-0000-000000000234','00000000-0000-0000-0000-000000000234'),
('30000000-0000-0000-0000-000000000235','00000000-0000-0000-0000-000000000235');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000231','10000000-0000-0000-0000-000000000231','20000000-0000-0000-0000-000000000231','40000000-0000-0000-0000-000000000231','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000231','00000000-0000-0000-0000-000000000232'),
('60000000-0000-0000-0000-000000000232','10000000-0000-0000-0000-000000000232','20000000-0000-0000-0000-000000000232','40000000-0000-0000-0000-000000000232','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000231','00000000-0000-0000-0000-000000000232');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000234','10000000-0000-0000-0000-000000000231','20000000-0000-0000-0000-000000000231','40000000-0000-0000-0000-000000000231','104',2);
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000231',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000231"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000231'; p uuid:='20000000-0000-0000-0000-000000000231'; r uuid:='50000000-0000-0000-0000-000000000231'; r2 uuid:='50000000-0000-0000-0000-000000000234'; plan uuid:='60000000-0000-0000-0000-000000000231'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; req uuid:=gen_random_uuid(); lines jsonb; g uuid; blocker uuid; s jsonb;
begin
 lines:=jsonb_build_array(jsonb_build_object('roomId',r,'planId',plan,'adults',2,'children',0,'guestName','Guest A','email','customer1@example.test','expectedTotal',23000),jsonb_build_object('roomId',r2,'planId',plan,'adults',1,'children',0,'guestName','Guest B','phone','0123','expectedTotal',23000));
 blocker:=public.hotel_create_priced_reservation(c,p,r2,a,a+2,1,0,gen_random_uuid(),'Blocker',null,'0123','direct','confirmed',plan,null,23000);
 begin perform public.hotel_create_reservation_group(c,p,req,'Corporate group','corporate',a,a+2,lines,46000); raise exception 'overlapping group accepted'; exception when unique_violation then null; end;
 if not exists(select 1 from public.hotel_available_rooms(c,p,'40000000-0000-0000-0000-000000000231',a,a+2,2,0) where room_id=r) then raise exception 'partial allocation persisted'; end if;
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
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000232',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000232"}',true);
do $$ begin
 begin perform public.hotel_read_reservation_group('10000000-0000-0000-0000-000000000231','20000000-0000-0000-0000-000000000231',current_setting('hotel_test.group')::uuid); raise exception 'unauthorized group read'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.reservation_groups where company_id='10000000-0000-0000-0000-000000000231')<>1 then raise exception 'duplicate group'; end if;
 if (select count(*) from hotel_private.reservation_group_members where company_id='10000000-0000-0000-0000-000000000231')<>2 then raise exception 'partial group'; end if;
 if (select count(*) from hotel_private.room_nights where company_id='10000000-0000-0000-0000-000000000231')<>4 then raise exception 'unexpected room nights'; end if;
 if (select count(*) from hotel_private.reservation_subledger j join hotel_private.reservation_group_members m on m.reservation_id=j.reservation_id where m.company_id='10000000-0000-0000-0000-000000000231' and j.source_kind='initial_charge')<>2 then raise exception 'group postings missing'; end if;
end $$;
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000231','00000000-0000-0000-0000-000000000232','financeDirector');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000232',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000232"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000231'; p uuid:='20000000-0000-0000-0000-000000000231'; g uuid:=current_setting('hotel_test.group')::uuid; low uuid:=gen_random_uuid(); acct uuid:=gen_random_uuid(); begin
 perform public.hotel_create_corporate_account(c,p,low,'LOW','Low credit',45999);
 begin perform public.hotel_assign_group_corporate_payer(c,p,g,low); raise exception 'low credit accepted'; exception when invalid_parameter_value then null; end;
 if public.hotel_group_payer_summary(c,p,g)->>'payerType'<>'unassigned' then raise exception 'failed assignment persisted'; end if;
 if public.hotel_create_corporate_account(c,p,acct,'CORP','Corporate payer',60000) is distinct from acct then raise exception 'account creation failed'; end if;
 if public.hotel_create_corporate_account(c,p,acct,'CORP','Corporate payer',60000) is distinct from acct then raise exception 'account replay failed'; end if;
 if not public.hotel_assign_group_corporate_payer(c,p,g,acct) or not public.hotel_assign_group_corporate_payer(c,p,g,acct) then raise exception 'assignment failed'; end if;
 if (select exposure_minor from public.hotel_corporate_account_register(c,p) where account_id=acct)<>46000 then raise exception 'exposure wrong'; end if;
 begin perform public.hotel_assign_group_corporate_payer(c,p,g,low); raise exception 'payer reassigned'; exception when invalid_parameter_value then null; end;
 perform set_config('hotel_test.corporate_account',acct::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000231',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000231"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000231'; p uuid:='20000000-0000-0000-0000-000000000231'; g uuid:=current_setting('hotel_test.group')::uuid; a date:=(now() at time zone 'Asia/Riyadh')::date+1; q jsonb; before_state jsonb; begin
 before_state:=public.hotel_read_reservation_group(c,p,g);
 q:=public.hotel_quote_group_operation(c,p,g,'amend',a,a+3,false);
 begin perform public.hotel_apply_group_operation(c,p,g,gen_random_uuid(),'amend',a,a+3,false,q,'Extend'); raise exception 'overlimit amendment accepted'; exception when invalid_parameter_value then if sqlerrm<>'corporate_credit_exceeded' then raise; end if; end;
 if public.hotel_read_reservation_group(c,p,g) is distinct from before_state then raise exception 'partial repricing persisted'; end if;
 begin perform * from public.hotel_corporate_account_register(c,p); raise exception 'booking staff read finance register'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000232',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000232"}',true);
reset role;
do $$ begin
 perform set_config('hotel_test.corporate_member',(select reservation_id::text from hotel_private.reservation_group_members where group_id=current_setting('hotel_test.group')::uuid order by reservation_id limit 1),true);
end $$;
set local role authenticated;
do $$ declare c uuid:='10000000-0000-0000-0000-000000000231'; p uuid:='20000000-0000-0000-0000-000000000231'; acct uuid:=current_setting('hotel_test.corporate_account')::uuid; b uuid:=current_setting('hotel_test.corporate_member')::uuid; begin
 perform public.hotel_record_reservation_settlement(c,p,b,gen_random_uuid(),'receipt',11500,'SAR','cash','corporate-receipt');
 if (select exposure_minor from public.hotel_corporate_account_register(c,p) where account_id=acct)<>34500 then raise exception 'receipt not reflected'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000231',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000231"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000231'; p uuid:='20000000-0000-0000-0000-000000000231'; g uuid:=current_setting('hotel_test.group')::uuid; a date:=(now() at time zone 'Asia/Riyadh')::date+1; q jsonb; begin
 q:=public.hotel_quote_group_operation(c,p,g,'amend',a,a+3,false);
 perform public.hotel_apply_group_operation(c,p,g,gen_random_uuid(),'amend',a,a+3,false,q,'Extend after receipt');
 q:=public.hotel_quote_group_operation(c,p,g,'cancel',null,null,false);
 perform public.hotel_apply_group_operation(c,p,g,gen_random_uuid(),'cancel',null,null,false,q,'Cancel for review');
end $$;
reset role;
do $$ begin
 if hotel_private.corporate_exposure('10000000-0000-0000-0000-000000000231','20000000-0000-0000-0000-000000000231',current_setting('hotel_test.corporate_account')::uuid)<>57500 then raise exception 'cancelled exposure prematurely released'; end if;
end $$;
rollback;

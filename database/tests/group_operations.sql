-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000221'),('00000000-0000-0000-0000-000000000222');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000221','00000000-0000-0000-0000-000000000221'),('30000000-0000-0000-0000-000000000222','00000000-0000-0000-0000-000000000222');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000221','operation-alpha','Alpha'),('10000000-0000-0000-0000-000000000222','operation-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000221','10000000-0000-0000-0000-000000000221','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000222','10000000-0000-0000-0000-000000000222','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000221','00000000-0000-0000-0000-000000000221'),('10000000-0000-0000-0000-000000000221','00000000-0000-0000-0000-000000000222');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000221','20000000-0000-0000-0000-000000000221','00000000-0000-0000-0000-000000000221','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000221','00000000-0000-0000-0000-000000000222','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000221','10000000-0000-0000-0000-000000000221','20000000-0000-0000-0000-000000000221','STD','Standard',2),
('40000000-0000-0000-0000-000000000222','10000000-0000-0000-0000-000000000222','20000000-0000-0000-0000-000000000222','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000221','10000000-0000-0000-0000-000000000221','20000000-0000-0000-0000-000000000221','40000000-0000-0000-0000-000000000221','101',2,'active'),
('50000000-0000-0000-0000-000000000222','10000000-0000-0000-0000-000000000221','20000000-0000-0000-0000-000000000221','40000000-0000-0000-0000-000000000221','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000223','10000000-0000-0000-0000-000000000222','20000000-0000-0000-0000-000000000222','40000000-0000-0000-0000-000000000222','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000223','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000224','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000225','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000223','00000000-0000-0000-0000-000000000223'),
('30000000-0000-0000-0000-000000000224','00000000-0000-0000-0000-000000000224'),
('30000000-0000-0000-0000-000000000225','00000000-0000-0000-0000-000000000225');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000221','10000000-0000-0000-0000-000000000221','20000000-0000-0000-0000-000000000221','40000000-0000-0000-0000-000000000221','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000221','00000000-0000-0000-0000-000000000222'),
('60000000-0000-0000-0000-000000000222','10000000-0000-0000-0000-000000000222','20000000-0000-0000-0000-000000000222','40000000-0000-0000-0000-000000000222','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000221','00000000-0000-0000-0000-000000000222');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000224','10000000-0000-0000-0000-000000000221','20000000-0000-0000-0000-000000000221','40000000-0000-0000-0000-000000000221','104',2);
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000221',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000221"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000221'; p uuid:='20000000-0000-0000-0000-000000000221'; r uuid:='50000000-0000-0000-0000-000000000221'; r2 uuid:='50000000-0000-0000-0000-000000000224'; plan uuid:='60000000-0000-0000-0000-000000000221'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; req uuid:=gen_random_uuid(); lines jsonb; g uuid; blocker uuid; s jsonb;
begin
 lines:=jsonb_build_array(jsonb_build_object('roomId',r,'planId',plan,'adults',2,'children',0,'guestName','Guest A','email','customer1@example.test','expectedTotal',23000),jsonb_build_object('roomId',r2,'planId',plan,'adults',1,'children',0,'guestName','Guest B','phone','0123','expectedTotal',23000));
 blocker:=public.hotel_create_priced_reservation(c,p,r2,a,a+2,1,0,gen_random_uuid(),'Blocker',null,'0123','direct','confirmed',plan,null,23000);
 begin perform public.hotel_create_reservation_group(c,p,req,'Corporate group','corporate',a,a+2,lines,46000); raise exception 'overlapping group accepted'; exception when unique_violation then null; end;
 if not exists(select 1 from public.hotel_available_rooms(c,p,'40000000-0000-0000-0000-000000000221',a,a+2,2,0) where room_id=r) then raise exception 'partial allocation persisted'; end if;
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
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000222',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000222"}',true);
do $$ begin
 begin perform public.hotel_read_reservation_group('10000000-0000-0000-0000-000000000221','20000000-0000-0000-0000-000000000221',current_setting('hotel_test.group')::uuid); raise exception 'unauthorized group read'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.reservation_groups where company_id='10000000-0000-0000-0000-000000000221')<>1 then raise exception 'duplicate group'; end if;
 if (select count(*) from hotel_private.reservation_group_members where company_id='10000000-0000-0000-0000-000000000221')<>2 then raise exception 'partial group'; end if;
 if (select count(*) from hotel_private.room_nights where company_id='10000000-0000-0000-0000-000000000221')<>4 then raise exception 'unexpected room nights'; end if;
 if (select count(*) from hotel_private.reservation_subledger j join hotel_private.reservation_group_members m on m.reservation_id=j.reservation_id where m.company_id='10000000-0000-0000-0000-000000000221' and j.source_kind='initial_charge')<>2 then raise exception 'group postings missing'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000221',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000221"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000221'; p uuid:='20000000-0000-0000-0000-000000000221'; g uuid:=current_setting('hotel_test.group')::uuid; r uuid:='50000000-0000-0000-0000-000000000224'; plan uuid:='60000000-0000-0000-0000-000000000221'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; q jsonb; before_state jsonb; k uuid:=gen_random_uuid(); cancel_key uuid:=gen_random_uuid(); operation uuid; blocker uuid;
begin
 before_state:=public.hotel_read_reservation_group(c,p,g);
 q:=public.hotel_quote_group_operation(c,p,g,'amend',a,a+3,false);
 if (q->>'previousTotalMinor')::bigint<>46000 or (q->>'activeTotalMinor')::bigint<>69000 then raise exception 'group quote incorrect'; end if;
 blocker:=public.hotel_create_priced_reservation(c,p,r,a+2,a+3,1,0,gen_random_uuid(),'Blocker',null,'0123','direct','confirmed',plan,null,11500);
 begin perform public.hotel_apply_group_operation(c,p,g,k,'amend',a,a+3,false,q,'Extend'); raise exception 'blocked amendment accepted'; exception when invalid_parameter_value then null; end;
 if public.hotel_read_reservation_group(c,p,g) is distinct from before_state then raise exception 'group changed partially'; end if;
 perform public.hotel_transition_reservation(c,p,blocker,'cancel','Release');
 begin perform public.hotel_apply_group_operation(c,p,g,k,'amend',a,a+3,false,jsonb_set(q,'{activeTotalMinor}','1'),'Extend'); raise exception 'tampered quote accepted'; exception when invalid_parameter_value then null; end;
 operation:=public.hotel_apply_group_operation(c,p,g,k,'amend',a,a+3,false,q,'Extend');
 if public.hotel_apply_group_operation(c,p,g,k,'amend',a,a+3,false,q,'Extend') is distinct from operation then raise exception 'amend replay failed'; end if;
 if (public.hotel_read_reservation_group(c,p,g)->>'activeTotalMinor')::bigint<>69000 then raise exception 'amended group total incorrect'; end if;
 begin perform public.hotel_apply_group_operation(c,p,g,k,'amend',a,a+3,false,q,'Different reason'); raise exception 'changed replay accepted'; exception when invalid_parameter_value then null; end;
 q:=public.hotel_quote_group_operation(c,p,g,'cancel',null,null,false);
 if (q->>'previousTotalMinor')::bigint<>69000 or (q->>'activeTotalMinor')::bigint<>0 then raise exception 'cancel quote incorrect'; end if;
 operation:=public.hotel_apply_group_operation(c,p,g,cancel_key,'cancel',null,null,false,q,'Cancel group');
 if public.hotel_apply_group_operation(c,p,g,cancel_key,'cancel',null,null,false,q,'Cancel group') is distinct from operation then raise exception 'cancel replay failed'; end if;
 if exists(select 1 from jsonb_array_elements(public.hotel_read_reservation_group(c,p,g)->'members') m where m->>'status'<>'cancelled') then raise exception 'partial cancellation'; end if;
 if (select count(*) from public.hotel_group_room_options(c,p,a,a+3,1,0))<>2 then raise exception 'group rooms not released'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000222',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000222"}',true);
do $$ begin
 begin perform public.hotel_quote_group_operation('10000000-0000-0000-0000-000000000221','20000000-0000-0000-0000-000000000221',current_setting('hotel_test.group')::uuid,'cancel',null,null,false); raise exception 'unauthorized quote'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.reservation_group_operations where company_id='10000000-0000-0000-0000-000000000221')<>2 then raise exception 'operation journal mismatch'; end if;
 if (select count(*) from hotel_private.reservation_date_changes where company_id='10000000-0000-0000-0000-000000000221')<>2 then raise exception 'amendment journal mismatch'; end if;
 if exists(select 1 from hotel_private.room_nights where company_id='10000000-0000-0000-0000-000000000221') then raise exception 'room nights retained'; end if;
end $$;
rollback;

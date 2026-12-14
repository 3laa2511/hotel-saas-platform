-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000341'),('00000000-0000-0000-0000-000000000342');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000341','00000000-0000-0000-0000-000000000341'),('30000000-0000-0000-0000-000000000342','00000000-0000-0000-0000-000000000342');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000341','extension-alpha','Alpha'),('10000000-0000-0000-0000-000000000342','extension-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000341','10000000-0000-0000-0000-000000000341','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000342','10000000-0000-0000-0000-000000000342','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000341','00000000-0000-0000-0000-000000000341'),('10000000-0000-0000-0000-000000000341','00000000-0000-0000-0000-000000000342');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000341','20000000-0000-0000-0000-000000000341','00000000-0000-0000-0000-000000000341','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000341','00000000-0000-0000-0000-000000000342','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000341','10000000-0000-0000-0000-000000000341','20000000-0000-0000-0000-000000000341','STD','Standard',2),
('40000000-0000-0000-0000-000000000342','10000000-0000-0000-0000-000000000342','20000000-0000-0000-0000-000000000342','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000341','10000000-0000-0000-0000-000000000341','20000000-0000-0000-0000-000000000341','40000000-0000-0000-0000-000000000341','101',2,'active'),
('50000000-0000-0000-0000-000000000342','10000000-0000-0000-0000-000000000341','20000000-0000-0000-0000-000000000341','40000000-0000-0000-0000-000000000341','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000343','10000000-0000-0000-0000-000000000342','20000000-0000-0000-0000-000000000342','40000000-0000-0000-0000-000000000342','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000343','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000344','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000345','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000343','00000000-0000-0000-0000-000000000343'),
('30000000-0000-0000-0000-000000000344','00000000-0000-0000-0000-000000000344'),
('30000000-0000-0000-0000-000000000345','00000000-0000-0000-0000-000000000345');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000341','10000000-0000-0000-0000-000000000341','20000000-0000-0000-0000-000000000341','40000000-0000-0000-0000-000000000341','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000341','00000000-0000-0000-0000-000000000342'),
('60000000-0000-0000-0000-000000000342','10000000-0000-0000-0000-000000000342','20000000-0000-0000-0000-000000000342','40000000-0000-0000-0000-000000000342','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000341','00000000-0000-0000-0000-000000000342');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000344','10000000-0000-0000-0000-000000000341','20000000-0000-0000-0000-000000000341','40000000-0000-0000-0000-000000000341','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000341','00000000-0000-0000-0000-000000000342','financeDirector');

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000341',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000341"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000341';p uuid:='20000000-0000-0000-0000-000000000341';r uuid:='50000000-0000-0000-0000-000000000341';a date:=(now() at time zone 'Asia/Riyadh')::date;b uuid;al uuid;newal uuid;q jsonb;k uuid:=gen_random_uuid();d uuid;blocker uuid;begin
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),0,'cleaned','Initial cleaning');
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),1,'ready','Initial inspection');
 b:=public.hotel_create_priced_reservation(c,p,r,a,a+2,2,0,gen_random_uuid(),'Guest',null,'0123','direct','confirmed','60000000-0000-0000-0000-000000000341',null,23000);
 al:=(public.hotel_read_priced_reservation(c,p,b)->>'allocationId')::uuid;
 perform public.hotel_record_stay_action(c,p,b,al,gen_random_uuid(),'checkIn',true);
 q:=public.hotel_quote_stay_extension(c,p,b,al,a+3);
 if (q->>'totalMinor')::bigint<>34500 or (q->>'previousTotalMinor')::bigint<>23000 then raise exception 'extension price mismatch';end if;
 begin perform public.hotel_apply_stay_extension(c,p,b,al,k,jsonb_set(q,'{totalMinor}','0'),'Altered');raise exception 'altered quote accepted';exception when invalid_parameter_value then null;end;
 blocker:=public.hotel_create_priced_reservation(c,p,r,a+3,a+4,1,0,gen_random_uuid(),'Future',null,'0123','direct','confirmed','60000000-0000-0000-0000-000000000341',null,11500);
 begin perform public.hotel_quote_stay_extension(c,p,b,al,a+4);raise exception 'conflicting extension accepted';exception when unique_violation then null;end;
 d:=public.hotel_apply_stay_extension(c,p,b,al,k,q,'Approved extension');
 if public.hotel_apply_stay_extension(c,p,b,al,k,q,'Approved extension')<>d then raise exception 'extension replay failed';end if;
 newal:=(public.hotel_read_priced_reservation(c,p,b)->>'allocationId')::uuid;
 if newal=al or (public.hotel_read_priced_reservation(c,p,b)->'price'->>'totalMinor')::bigint<>34500 then raise exception 'extension not applied';end if;
 if (public.hotel_reservation_financial_statement(c,p,b)->>'reconciled')::boolean is distinct from true then raise exception 'extension ledger mismatch';end if;
 begin perform public.hotel_release_stay_inventory(c,p,b,newal,gen_random_uuid(),'earlyRelease',a,'Still occupied',true);raise exception 'occupied release accepted';exception when invalid_parameter_value then null;end;
 perform public.hotel_record_stay_action(c,p,b,newal,gen_random_uuid(),'checkOut',true);
 k:=gen_random_uuid();d:=public.hotel_release_stay_inventory(c,p,b,newal,k,'earlyRelease',a,'Verified departure and release',true);
 if public.hotel_release_stay_inventory(c,p,b,newal,k,'earlyRelease',a,'Verified departure and release',true)<>d then raise exception 'release replay failed';end if;
 if (public.hotel_read_priced_reservation(c,p,b)->'price'->>'totalMinor')::bigint<>34500 then raise exception 'early release changed charges';end if;
 perform set_config('hotel_test.ext_booking',b::text,true);
 b:=public.hotel_create_priced_reservation(c,p,r,a,a+2,1,0,gen_random_uuid(),'No arrival',null,'0123','direct','confirmed','60000000-0000-0000-0000-000000000341',null,23000);
 al:=(public.hotel_read_priced_reservation(c,p,b)->>'allocationId')::uuid;
 begin perform public.hotel_release_stay_inventory(c,p,b,al,gen_random_uuid(),'noShow',a,'Too early',true);raise exception 'same-day no-show accepted';exception when invalid_parameter_value then null;end;
 perform set_config('hotel_test.no_show',b::text,true);perform set_config('hotel_test.no_show_alloc',al::text,true);
end $$;
reset role;
update hotel_private.room_allocations set arrival=arrival-1,departure=departure-1 where id=current_setting('hotel_test.no_show_alloc')::uuid;
update hotel_private.room_nights set night=night-1 where allocation_id=current_setting('hotel_test.no_show_alloc')::uuid and night=(now() at time zone 'Asia/Riyadh')::date;
update hotel_private.room_nights set night=night-1 where allocation_id=current_setting('hotel_test.no_show_alloc')::uuid and night=(now() at time zone 'Asia/Riyadh')::date+1;
set local role authenticated;
do $$ declare c uuid:='10000000-0000-0000-0000-000000000341';p uuid:='20000000-0000-0000-0000-000000000341';a date:=(now() at time zone 'Asia/Riyadh')::date;b uuid:=current_setting('hotel_test.no_show')::uuid;al uuid:=current_setting('hotel_test.no_show_alloc')::uuid;begin
 perform public.hotel_release_stay_inventory(c,p,b,al,gen_random_uuid(),'noShow',a,'Verified no arrival',true);
 if public.hotel_read_priced_reservation(c,p,b)->>'status'<>'cancelled' then raise exception 'no-show status mismatch';end if;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.stay_release_decisions where company_id='10000000-0000-0000-0000-000000000341')<>2 then raise exception 'release audit mismatch';end if;
 if (select released_nights from hotel_private.stay_release_decisions where reservation_id=current_setting('hotel_test.ext_booking')::uuid)<>3 then raise exception 'early release night count';end if;
 if (select released_nights from hotel_private.stay_release_decisions where reservation_id=current_setting('hotel_test.no_show')::uuid)<>1 then raise exception 'no-show night count';end if;
end $$;
rollback;

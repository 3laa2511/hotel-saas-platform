-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000361'),('00000000-0000-0000-0000-000000000362');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000361','00000000-0000-0000-0000-000000000361'),('30000000-0000-0000-0000-000000000362','00000000-0000-0000-0000-000000000362');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000361','board-alpha','Alpha'),('10000000-0000-0000-0000-000000000362','board-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000361','10000000-0000-0000-0000-000000000361','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000362','10000000-0000-0000-0000-000000000362','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000361','00000000-0000-0000-0000-000000000361'),('10000000-0000-0000-0000-000000000361','00000000-0000-0000-0000-000000000362');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000361','20000000-0000-0000-0000-000000000361','00000000-0000-0000-0000-000000000361','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000361','00000000-0000-0000-0000-000000000362','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000361','10000000-0000-0000-0000-000000000361','20000000-0000-0000-0000-000000000361','STD','Standard',2),
('40000000-0000-0000-0000-000000000362','10000000-0000-0000-0000-000000000362','20000000-0000-0000-0000-000000000362','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000361','10000000-0000-0000-0000-000000000361','20000000-0000-0000-0000-000000000361','40000000-0000-0000-0000-000000000361','101',2,'active'),
('50000000-0000-0000-0000-000000000362','10000000-0000-0000-0000-000000000361','20000000-0000-0000-0000-000000000361','40000000-0000-0000-0000-000000000361','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000363','10000000-0000-0000-0000-000000000362','20000000-0000-0000-0000-000000000362','40000000-0000-0000-0000-000000000362','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000363','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000364','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000365','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000363','00000000-0000-0000-0000-000000000363'),
('30000000-0000-0000-0000-000000000364','00000000-0000-0000-0000-000000000364'),
('30000000-0000-0000-0000-000000000365','00000000-0000-0000-0000-000000000365');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000361','10000000-0000-0000-0000-000000000361','20000000-0000-0000-0000-000000000361','40000000-0000-0000-0000-000000000361','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000361','00000000-0000-0000-0000-000000000362'),
('60000000-0000-0000-0000-000000000362','10000000-0000-0000-0000-000000000362','20000000-0000-0000-0000-000000000362','40000000-0000-0000-0000-000000000362','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000361','00000000-0000-0000-0000-000000000362');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000364','10000000-0000-0000-0000-000000000361','20000000-0000-0000-0000-000000000361','40000000-0000-0000-0000-000000000361','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000361','00000000-0000-0000-0000-000000000362','financeDirector');

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000361',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000361"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000361';p uuid:='20000000-0000-0000-0000-000000000361';r uuid:='50000000-0000-0000-0000-000000000361';r2 uuid:='50000000-0000-0000-0000-000000000364';a date:=(now() at time zone 'Asia/Riyadh')::date;b uuid;al uuid;q jsonb;begin
 q:=public.hotel_daily_room_board(c,p,a,null,null);
 if (q->'totals'->>'rooms')::int<>3 or (q->'totals'->>'blocked')::int<>1 or (q->'totals'->>'notReady')::int<>2 then raise exception 'initial board mismatch: %',q;end if;
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),0,'cleaned','Clean');
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),1,'ready','Inspect');
 b:=public.hotel_create_priced_reservation(c,p,r,a,a+2,1,0,gen_random_uuid(),'Guest',null,'0123','direct','confirmed','60000000-0000-0000-0000-000000000361',null,23000);
 al:=(public.hotel_read_priced_reservation(c,p,b)->>'allocationId')::uuid;
 q:=public.hotel_daily_room_board(c,p,a,null,null);
 if (q->'totals'->>'allocated')::int<>1 or (q->'totals'->>'scheduledArrivals')::int<>1 or (q->'totals'->>'actualOccupied')::int<>0 then raise exception 'arrival board mismatch';end if;
 perform public.hotel_record_stay_action(c,p,b,al,gen_random_uuid(),'checkIn',true);
 q:=public.hotel_daily_room_board(c,p,a+2,null,null);
 if (q->'totals'->>'actualOccupied')::int<>1 or (q->'totals'->>'scheduledDepartures')::int<>1 or (q->'totals'->>'unallocated')::int<>2 then raise exception 'future board conflates current occupancy: %',q;end if;
 perform public.hotel_maintenance_action(c,p,r2,gen_random_uuid(),null,0,'report','Urgent test','urgent',null);
 q:=public.hotel_daily_room_board(c,p,a,null,null);
 if (q->'totals'->>'urgentReview')::int<>1 or (q->'totals'->>'actualOccupied')::int<>1 then raise exception 'urgent board mismatch';end if;
 perform public.hotel_record_stay_action(c,p,b,al,gen_random_uuid(),'checkOut',true);
 q:=public.hotel_daily_room_board(c,p,a,null,null);
 if not exists(select 1 from jsonb_array_elements(q->'items') x where x->>'room_id'=r::text and x->>'readiness'='dirty' and x->>'state'='allocated' and x->>'occupant_id' is null) then raise exception 'checkout booking/readiness distinction missing';end if;
 perform public.hotel_release_stay_inventory(c,p,b,al,gen_random_uuid(),'earlyRelease',a,'Release',true);
 q:=public.hotel_daily_room_board(c,p,a,null,null);
 if (q->'totals'->>'notReady')::int<>1 or (q->'totals'->>'allocated')::int<>0 then raise exception 'released inventory mismatch';end if;
 begin perform public.hotel_daily_room_board(c,p,a+15,null,null);raise exception 'unbounded day';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_daily_room_board(c,p,a,'101',null);raise exception 'invalid cursor';exception when invalid_parameter_value then null;end;
end $$;
reset role;
insert into hotel_private.rooms(company_id,property_id,room_type_id,code,capacity)
select '10000000-0000-0000-0000-000000000361','20000000-0000-0000-0000-000000000361','40000000-0000-0000-0000-000000000361','Z'||lpad(n::text,3,'0'),2 from generate_series(1,100) n;
set local role authenticated;
do $$ declare c uuid:='10000000-0000-0000-0000-000000000361';p uuid:='20000000-0000-0000-0000-000000000361';a date:=(now() at time zone 'Asia/Riyadh')::date;q jsonb;q2 jsonb;begin
 q:=public.hotel_daily_room_board(c,p,a,null,null);
 q2:=public.hotel_daily_room_board(c,p,a,q->'nextCursor'->>'code',(q->'nextCursor'->>'id')::uuid);
 if jsonb_array_length(q->'items')<>100 or jsonb_array_length(q2->'items')<>3 or q2->>'nextCursor' is not null or q->'totals' is distinct from q2->'totals' or (q->'totals'->>'rooms')::int<>103 then raise exception 'pagination mismatch';end if;
 if exists(select 1 from jsonb_array_elements(q->'items') x join jsonb_array_elements(q2->'items') y on x->>'room_id'=y->>'room_id') then raise exception 'duplicate page room';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000362',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000362"}',true);
do $$ begin
 begin perform public.hotel_daily_room_board('10000000-0000-0000-0000-000000000361','20000000-0000-0000-0000-000000000361',current_date,null,null);raise exception 'unauthorized board';exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;

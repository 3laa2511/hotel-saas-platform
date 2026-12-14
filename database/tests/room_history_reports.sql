-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000371'),('00000000-0000-0000-0000-000000000372');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000371','00000000-0000-0000-0000-000000000371'),('30000000-0000-0000-0000-000000000372','00000000-0000-0000-0000-000000000372');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000371','history-alpha','Alpha'),('10000000-0000-0000-0000-000000000372','history-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000371','10000000-0000-0000-0000-000000000371','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000372','10000000-0000-0000-0000-000000000372','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000371','00000000-0000-0000-0000-000000000371'),('10000000-0000-0000-0000-000000000371','00000000-0000-0000-0000-000000000372');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000371','20000000-0000-0000-0000-000000000371','00000000-0000-0000-0000-000000000371','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000371','00000000-0000-0000-0000-000000000372','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000371','10000000-0000-0000-0000-000000000371','20000000-0000-0000-0000-000000000371','STD','Standard',2),
('40000000-0000-0000-0000-000000000372','10000000-0000-0000-0000-000000000372','20000000-0000-0000-0000-000000000372','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000371','10000000-0000-0000-0000-000000000371','20000000-0000-0000-0000-000000000371','40000000-0000-0000-0000-000000000371','101',2,'active'),
('50000000-0000-0000-0000-000000000372','10000000-0000-0000-0000-000000000371','20000000-0000-0000-0000-000000000371','40000000-0000-0000-0000-000000000371','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000373','10000000-0000-0000-0000-000000000372','20000000-0000-0000-0000-000000000372','40000000-0000-0000-0000-000000000372','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000373','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000374','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000375','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000373','00000000-0000-0000-0000-000000000373'),
('30000000-0000-0000-0000-000000000374','00000000-0000-0000-0000-000000000374'),
('30000000-0000-0000-0000-000000000375','00000000-0000-0000-0000-000000000375');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000371','10000000-0000-0000-0000-000000000371','20000000-0000-0000-0000-000000000371','40000000-0000-0000-0000-000000000371','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000371','00000000-0000-0000-0000-000000000372'),
('60000000-0000-0000-0000-000000000372','10000000-0000-0000-0000-000000000372','20000000-0000-0000-0000-000000000372','40000000-0000-0000-0000-000000000372','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000371','00000000-0000-0000-0000-000000000372');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000374','10000000-0000-0000-0000-000000000371','20000000-0000-0000-0000-000000000371','40000000-0000-0000-0000-000000000371','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000371','00000000-0000-0000-0000-000000000372','financeDirector');

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000371',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000371"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000371';p uuid:='20000000-0000-0000-0000-000000000371';r uuid:='50000000-0000-0000-0000-000000000371';r2 uuid:='50000000-0000-0000-0000-000000000374';a date:=(now() at time zone 'Asia/Riyadh')::date;b uuid;al uuid;t uuid;q jsonb;h jsonb;k uuid;begin
 q:=public.hotel_room_history_report(c,p,null,null,null,null);
 if (q->'totals'->>'neverUsed')::int<>3 or q->>'from'<>(a-29)::text then raise exception 'empty history/default date mismatch: %',q;end if;
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),0,'cleaned','Clean');
 perform public.hotel_record_room_readiness(c,p,r,gen_random_uuid(),1,'ready','Inspect');
 perform public.hotel_record_room_readiness(c,p,r2,gen_random_uuid(),0,'cleaned','Clean');
 perform public.hotel_record_room_readiness(c,p,r2,gen_random_uuid(),1,'ready','Inspect');
 b:=public.hotel_create_priced_reservation(c,p,r,a,a+2,1,0,gen_random_uuid(),'Guest',null,'0123','direct','confirmed','60000000-0000-0000-0000-000000000371',null,23000);
 al:=(public.hotel_read_priced_reservation(c,p,b)->>'allocationId')::uuid;
 k:=gen_random_uuid();
 perform public.hotel_record_stay_action(c,p,b,al,k,'checkIn',true);
 perform public.hotel_record_stay_action(c,p,b,al,k,'checkIn',true);
 perform public.hotel_move_in_house_room(c,p,b,al,r2,a,gen_random_uuid(),'Moved',true);
 for i in 1..2 loop
  t:=public.hotel_maintenance_action(c,p,r,gen_random_uuid(),null,0,'report','Fault '||i,'routine',null);
  perform public.hotel_maintenance_action(c,p,r,gen_random_uuid(),t,1,'start','Start',null,null);
  perform public.hotel_maintenance_action(c,p,r,gen_random_uuid(),t,2,'repair','Fix '||i,null,null);
  perform public.hotel_maintenance_action(c,p,r,gen_random_uuid(),t,3,'close','Verified',null,null);
 end loop;
 t:=public.hotel_maintenance_action(c,p,r,gen_random_uuid(),null,0,'report','Current fault','urgent',null);
 t:=public.hotel_maintenance_action(c,p,r2,gen_random_uuid(),null,0,'report','Another fault','routine',null);
 perform public.hotel_maintenance_action(c,p,r2,gen_random_uuid(),t,1,'start','Start',null,null);
 perform public.hotel_maintenance_action(c,p,r2,gen_random_uuid(),t,2,'repair','Await inspection',null,null);
 q:=public.hotel_room_history_report(c,p,a,a,null,null);
 if (q->'totals'->>'neverUsed')::int<>1 or (q->'totals'->>'entriesPeriod')::int<>2 or (q->'totals'->>'faultsPeriod')::int<>4 or (q->'totals'->>'repairsPeriod')::int<>3 or (q->'totals'->>'roomsRepeatedRepair')::int<>1 or (q->'totals'->>'roomsWithUnrepaired')::int<>1 or (q->'totals'->>'roomsAwaitingApproval')::int<>1 then raise exception 'report totals mismatch: %',q;end if;
 if not exists(select 1 from jsonb_array_elements(q->'items') x where x->>'room_id'=r::text and (x->>'entries_all')::int=1 and (x->>'repairs_all')::int=2 and (x->>'unrepaired_now')::int=1) then raise exception 'original room history missing';end if;
 if not exists(select 1 from jsonb_array_elements(q->'items') x where x->>'room_id'=r2::text and (x->>'entries_all')::int=1 and (x->>'awaiting_approval_now')::int=1) then raise exception 'moved room history missing';end if;
 q:=public.hotel_room_history_report(c,p,a-1,a-1,null,null);
 if (q->'totals'->>'unusedInPeriod')::int<>3 or (q->'totals'->>'neverUsed')::int<>1 or (q->'totals'->>'repairsPeriod')::int<>0 then raise exception 'period and lifetime conflated';end if;
 h:=public.hotel_room_maintenance_history(c,p,r,null,null);
 if jsonb_array_length(h->'items')<>3 or h->'items'->0->>'description'<>'Current fault' or not exists(select 1 from jsonb_array_elements(h->'items') x cross join lateral jsonb_array_elements(x->'events') e where e->>'action'='repair' and e->>'reason'='Fix 1') then raise exception 'maintenance details mismatch: %',h;end if;
 begin perform public.hotel_room_history_report(c,p,a-366,a,null,null);raise exception 'unbounded period';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_room_maintenance_history(c,p,'50000000-0000-0000-0000-000000000373',null,null);raise exception 'foreign room exposed';exception when invalid_parameter_value then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000372',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000372"}',true);
do $$ begin
 begin perform public.hotel_room_history_report('10000000-0000-0000-0000-000000000371','20000000-0000-0000-0000-000000000371',null,null,null,null);raise exception 'unauthorized report';exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;

-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000381'),('00000000-0000-0000-0000-000000000382');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000381','00000000-0000-0000-0000-000000000381'),('30000000-0000-0000-0000-000000000382','00000000-0000-0000-0000-000000000382');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000381','analytics-alpha','Alpha'),('10000000-0000-0000-0000-000000000382','analytics-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000381','10000000-0000-0000-0000-000000000381','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000382','10000000-0000-0000-0000-000000000382','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000381','00000000-0000-0000-0000-000000000381'),('10000000-0000-0000-0000-000000000381','00000000-0000-0000-0000-000000000382');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000381','20000000-0000-0000-0000-000000000381','00000000-0000-0000-0000-000000000381','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000381','00000000-0000-0000-0000-000000000382','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000381','10000000-0000-0000-0000-000000000381','20000000-0000-0000-0000-000000000381','STD','Standard',2),
('40000000-0000-0000-0000-000000000382','10000000-0000-0000-0000-000000000382','20000000-0000-0000-0000-000000000382','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000381','10000000-0000-0000-0000-000000000381','20000000-0000-0000-0000-000000000381','40000000-0000-0000-0000-000000000381','101',2,'active'),
('50000000-0000-0000-0000-000000000382','10000000-0000-0000-0000-000000000381','20000000-0000-0000-0000-000000000381','40000000-0000-0000-0000-000000000381','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000383','10000000-0000-0000-0000-000000000382','20000000-0000-0000-0000-000000000382','40000000-0000-0000-0000-000000000382','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000383','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000384','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000385','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000383','00000000-0000-0000-0000-000000000383'),
('30000000-0000-0000-0000-000000000384','00000000-0000-0000-0000-000000000384'),
('30000000-0000-0000-0000-000000000385','00000000-0000-0000-0000-000000000385');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000381','10000000-0000-0000-0000-000000000381','20000000-0000-0000-0000-000000000381','40000000-0000-0000-0000-000000000381','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000381','00000000-0000-0000-0000-000000000382'),
('60000000-0000-0000-0000-000000000382','10000000-0000-0000-0000-000000000382','20000000-0000-0000-0000-000000000382','40000000-0000-0000-0000-000000000382','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000381','00000000-0000-0000-0000-000000000382');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000384','10000000-0000-0000-0000-000000000381','20000000-0000-0000-0000-000000000381','40000000-0000-0000-0000-000000000381','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000381','00000000-0000-0000-0000-000000000382','financeDirector');

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000381',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000381"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000381';p uuid:='20000000-0000-0000-0000-000000000381';r uuid:='50000000-0000-0000-0000-000000000381';r2 uuid:='50000000-0000-0000-0000-000000000384';t uuid;k uuid;begin
 for i in 1..2 loop
  t:=public.hotel_maintenance_action(c,p,r,gen_random_uuid(),null,0,'report','Cooling fault '||i,'routine',null);
  k:=gen_random_uuid();
  if public.hotel_classify_maintenance_fault(c,p,t,k,'hvac','Verified category')<>t or public.hotel_classify_maintenance_fault(c,p,t,k,'hvac','Verified category')<>t then raise exception 'classification replay mismatch';end if;
  begin perform public.hotel_classify_maintenance_fault(c,p,t,k,'electrical','Verified category');raise exception 'changed retry accepted';exception when invalid_parameter_value then null;end;
  begin perform public.hotel_classify_maintenance_fault(c,p,t,gen_random_uuid(),'electrical','Overwrite');raise exception 'classification overwritten';exception when invalid_parameter_value then null;end;
  perform public.hotel_maintenance_action(c,p,r,gen_random_uuid(),t,1,'start','Start',null,null);
  perform public.hotel_maintenance_action(c,p,r,gen_random_uuid(),t,2,'repair','Fix',null,null);
  perform public.hotel_maintenance_action(c,p,r,gen_random_uuid(),t,3,'close','Verified',null,null);
 end loop;
 t:=public.hotel_maintenance_action(c,p,r,gen_random_uuid(),null,0,'report','Another cooling fault','urgent',null);
 perform public.hotel_classify_maintenance_fault(c,p,t,gen_random_uuid(),'hvac','Verified');
 t:=public.hotel_maintenance_action(c,p,r2,gen_random_uuid(),null,0,'report','Unreviewed fault','routine',null);
 perform set_config('hotel_test.analytics_pending',t::text,true);
end $$;
reset role;
-- Deterministic timestamps: two repairs, 120 minutes total resolution, 90 minutes work each.
update hotel_private.maintenance_tickets t set created_at=((now() at time zone 'Asia/Riyadh')::date-1)::timestamp at time zone 'Asia/Riyadh' where t.company_id='10000000-0000-0000-0000-000000000381' and t.status='closed';
update hotel_private.maintenance_ticket_events e set occurred_at=t.created_at+case e.action when 'start' then interval '30 minutes' when 'repair' then interval '120 minutes' when 'close' then interval '150 minutes' else interval '0 minutes' end
from hotel_private.maintenance_tickets t where t.id=e.ticket_id and t.company_id='10000000-0000-0000-0000-000000000381' and t.status='closed';
set local role authenticated;
do $$ declare c uuid:='10000000-0000-0000-0000-000000000381';p uuid:='20000000-0000-0000-0000-000000000381';a date:=(now() at time zone 'Asia/Riyadh')::date;q jsonb;begin
 q:=public.hotel_maintenance_analytics(c,p,a-1,a);
 if (q->'totals'->>'reported')::int<>4 or (q->'totals'->>'repaired')::int<>2 or (q->'totals'->>'closed')::int<>2 or (q->'totals'->>'unrepairedNow')::int<>2 or (q->'totals'->>'avgResolutionMinutes')::numeric<>120 or (q->'totals'->>'avgWorkMinutes')::numeric<>90 then raise exception 'duration/count mismatch: %',q;end if;
 if (q->>'repeatCount')::int<>1 or q->'repeated'->0->>'category'<>'hvac' or (q->'repeated'->0->>'lifetime_faults')::int<>3 or (q->'repeated'->0->>'lifetime_repairs')::int<>2 or (q->>'unclassifiedCount')::int<>1 then raise exception 'category mismatch: %',q;end if;
 q:=public.hotel_maintenance_analytics(c,p,a,a);
 if (q->'totals'->>'repaired')::int<>0 or q->'totals'->>'avgResolutionMinutes' is not null or (q->'totals'->>'resolutionSamples')::int<>0 or (q->'repeated'->0->>'period_faults')::int<>1 then raise exception 'period mismatch';end if;
 begin perform public.hotel_classify_maintenance_fault(c,p,gen_random_uuid(),gen_random_uuid(),'plumbing','Missing');raise exception 'unknown ticket accepted';exception when invalid_parameter_value then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000382',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000382"}',true);
do $$ begin
 begin perform public.hotel_maintenance_analytics('10000000-0000-0000-0000-000000000381','20000000-0000-0000-0000-000000000381',null,null);raise exception 'unauthorized report';exception when insufficient_privilege then null;end;
 begin perform public.hotel_classify_maintenance_fault('10000000-0000-0000-0000-000000000381','20000000-0000-0000-0000-000000000381',current_setting('hotel_test.analytics_pending')::uuid,gen_random_uuid(),'other','No');raise exception 'unauthorized classification';exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;

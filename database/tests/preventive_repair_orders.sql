-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000471'),('00000000-0000-0000-0000-000000000472');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000471','00000000-0000-0000-0000-000000000471'),('30000000-0000-0000-0000-000000000472','00000000-0000-0000-0000-000000000472');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000471','repairorder-alpha','Alpha'),('10000000-0000-0000-0000-000000000472','repairorder-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000471','10000000-0000-0000-0000-000000000471','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000472','10000000-0000-0000-0000-000000000472','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000471','00000000-0000-0000-0000-000000000471'),('10000000-0000-0000-0000-000000000471','00000000-0000-0000-0000-000000000472');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000471','20000000-0000-0000-0000-000000000471','00000000-0000-0000-0000-000000000471','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000471','00000000-0000-0000-0000-000000000472','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000471','10000000-0000-0000-0000-000000000471','20000000-0000-0000-0000-000000000471','STD','Standard',2),
('40000000-0000-0000-0000-000000000472','10000000-0000-0000-0000-000000000472','20000000-0000-0000-0000-000000000472','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000471','10000000-0000-0000-0000-000000000471','20000000-0000-0000-0000-000000000471','40000000-0000-0000-0000-000000000471','101',2,'active'),
('50000000-0000-0000-0000-000000000472','10000000-0000-0000-0000-000000000471','20000000-0000-0000-0000-000000000471','40000000-0000-0000-0000-000000000471','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000473','10000000-0000-0000-0000-000000000472','20000000-0000-0000-0000-000000000472','40000000-0000-0000-0000-000000000472','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000473','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000474','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000475','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000473','00000000-0000-0000-0000-000000000473'),
('30000000-0000-0000-0000-000000000474','00000000-0000-0000-0000-000000000474'),
('30000000-0000-0000-0000-000000000475','00000000-0000-0000-0000-000000000475');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000471','10000000-0000-0000-0000-000000000471','20000000-0000-0000-0000-000000000471','40000000-0000-0000-0000-000000000471','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000471','00000000-0000-0000-0000-000000000472'),
('60000000-0000-0000-0000-000000000472','10000000-0000-0000-0000-000000000472','20000000-0000-0000-0000-000000000472','40000000-0000-0000-0000-000000000472','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000471','00000000-0000-0000-0000-000000000472');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000474','10000000-0000-0000-0000-000000000471','20000000-0000-0000-0000-000000000471','40000000-0000-0000-0000-000000000471','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000471','00000000-0000-0000-0000-000000000472','financeDirector');

insert into auth.users(id) values ('00000000-0000-0000-0000-000000000476'),('00000000-0000-0000-0000-000000000477');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000476','00000000-0000-0000-0000-000000000476'),('30000000-0000-0000-0000-000000000477','00000000-0000-0000-0000-000000000477');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000471','00000000-0000-0000-0000-000000000476'),('10000000-0000-0000-0000-000000000471','00000000-0000-0000-0000-000000000477');
insert into public.hotel_departments(id,company_id,property_id,code,name) values ('70000000-0000-0000-0000-000000000471','10000000-0000-0000-0000-000000000471','20000000-0000-0000-0000-000000000471','housekeeping','Housekeeping');
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values
('10000000-0000-0000-0000-000000000471','20000000-0000-0000-0000-000000000471','70000000-0000-0000-0000-000000000471','00000000-0000-0000-0000-000000000476','housekeeping'),
('10000000-0000-0000-0000-000000000471','20000000-0000-0000-0000-000000000471','70000000-0000-0000-0000-000000000471','00000000-0000-0000-0000-000000000477','housekeepingManager');

insert into public.hotel_limited_grants(company_id,property_id,user_id,role,subject_id) values ('10000000-0000-0000-0000-000000000471','20000000-0000-0000-0000-000000000471','00000000-0000-0000-0000-000000000476','maintenance','00000000-0000-0000-0000-000000000476');




set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000471',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000471"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000471';p uuid:='20000000-0000-0000-0000-000000000471';r uuid:='50000000-0000-0000-0000-000000000471';w uuid:='00000000-0000-0000-0000-000000000476';a date:=(now() at time zone 'Asia/Riyadh')::date;asset uuid;shared uuid;inspection uuid;ord uuid;next_ord uuid;recheck uuid;repair_key uuid:=gen_random_uuid();k uuid:=gen_random_uuid();q jsonb;begin
 asset:=public.hotel_register_preventive_asset(c,p,r,k,'ac-101','Room AC','hvac',30,a);
 if public.hotel_register_preventive_asset(c,p,r,k,'AC-101','Room AC','hvac',30,a)<>asset then raise exception 'asset replay failed';end if;
 begin perform public.hotel_register_preventive_asset(c,p,r,k,'AC-101','Room AC','hvac',60,a);raise exception 'changed replay accepted';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_register_preventive_asset(c,p,'50000000-0000-0000-0000-000000000473',gen_random_uuid(),'FOREIGN','Wrong scope','hvac',30,a);raise exception 'foreign room accepted';exception when invalid_parameter_value then null;end;
 shared:=public.hotel_register_preventive_asset(c,p,null,gen_random_uuid(),'LIFT-01','Lobby elevator','elevator',90,a+20);
 q:=public.hotel_preventive_worklist(c,p);
 if (q->'totals'->>'assets')::int<>2 or (q->'totals'->>'dueSoon')::int<>1 or (q->'totals'->>'scheduled')::int<>1 then raise exception 'initial schedule mismatch: %',q;end if;
 k:=gen_random_uuid();
 inspection:=public.hotel_record_preventive_inspection(c,p,asset,k,1,'needsRepair','Cooling weak','external',null,'Outside company','Tech A');
 if public.hotel_record_preventive_inspection(c,p,asset,k,1,'needsRepair','Cooling weak','external',null,'Outside company','Tech A')<>inspection then raise exception 'inspection replay failed';end if;
 begin perform public.hotel_record_preventive_inspection(c,p,asset,gen_random_uuid(),1,'passed','Stale','internal',w,null,null);raise exception 'stale inspection accepted';exception when invalid_parameter_value then null;end;
 q:=public.hotel_preventive_worklist(c,p);
 if (q->'totals'->>'needsRepair')::int<>1 or not exists(select 1 from jsonb_array_elements(q->'items') x where x->>'id'=asset::text and x->>'next_due'=(a+30)::text and x->>'last_result'='needsRepair') then raise exception 'fault follow-up missing: %',q;end if;
 begin perform public.hotel_record_preventive_inspection(c,p,asset,gen_random_uuid(),2,'passed','Invalid worker','internal','00000000-0000-0000-0000-000000000477',null,null);raise exception 'ineligible technician accepted';exception when invalid_parameter_value then null;end;
 select (x->>'order_id')::uuid into ord from jsonb_array_elements(public.hotel_preventive_worklist(c,p)->'items') x where x->>'id'=asset::text;
 if ord is null then raise exception 'automatic order missing';end if;
 begin perform public.hotel_record_preventive_inspection(c,p,asset,gen_random_uuid(),2,'passed','Premature clearance','internal',w,null,null);raise exception 'premature clearance accepted';exception when invalid_parameter_value then if sqlerrm<>'repair_required_before_recheck' then raise;end if;end;
 if public.hotel_record_preventive_repair(c,p,asset,ord,repair_key,'Replaced part','external',null,'Vendor','Tech')<>ord or public.hotel_record_preventive_repair(c,p,asset,ord,repair_key,'Replaced part','external',null,'Vendor','Tech')<>ord then raise exception 'repair retry failed';end if;
 begin perform public.hotel_record_preventive_repair(c,p,asset,ord,repair_key,'Changed evidence','external',null,'Vendor','Tech');raise exception 'modified retry accepted';exception when invalid_parameter_value then null;end;
 if not exists(select 1 from jsonb_array_elements(public.hotel_preventive_worklist(c,p)->'items') x where x->>'id'=asset::text and x->>'order_status'='repaired' and x->>'state'='needsRepair') then raise exception 'repair incorrectly cleared asset';end if;
 recheck:=public.hotel_record_preventive_inspection(c,p,asset,gen_random_uuid(),2,'needsRepair','Fault persists','internal',w,null,null);
 select (x->>'order_id')::uuid into next_ord from jsonb_array_elements(public.hotel_preventive_worklist(c,p)->'items') x where x->>'id'=asset::text;
 if next_ord is null or next_ord=ord then raise exception 'failed recheck did not create new order';end if;
 perform public.hotel_record_preventive_repair(c,p,asset,next_ord,gen_random_uuid(),'Second repair','internal',w,null,null);
 perform public.hotel_record_preventive_inspection(c,p,asset,gen_random_uuid(),3,'passed','Rechecked after repair','internal',w,null,null);
 if not exists(select 1 from jsonb_array_elements(public.hotel_preventive_asset_history(c,p,asset)->'orders') x where x->>'id'=ord::text and x->>'status'='recheckFailed' and x->>'recheck_inspection_id'=recheck::text) or not exists(select 1 from jsonb_array_elements(public.hotel_preventive_asset_history(c,p,asset)->'orders') x where x->>'id'=next_ord::text and x->>'status'='closed') then raise exception 'order history mismatch';end if;
 if public.hotel_record_preventive_repair(c,p,asset,ord,repair_key,'Replaced part','external',null,'Vendor','Tech')<>ord then raise exception 'late exact retry failed';end if;
 q:=public.hotel_preventive_asset_history(c,p,asset);
 if (q->>'inspectionCount')::int<>3 or (q->>'orderCount')::int<>2 or not exists(select 1 from jsonb_array_elements(q->'items') x where x->>'performer_kind'='external' and x->>'technician_name'='Tech A' and x->>'result'='needsRepair') or not exists(select 1 from jsonb_array_elements(q->'items') x where x->>'worker_id'=w::text and x->>'result'='passed') then raise exception 'inspection history mismatch: %',q;end if;
 if (public.hotel_preventive_worklist(c,p)->'totals'->>'needsRepair')::int<>0 then raise exception 'recheck did not clear fault flag';end if;
 perform set_config('hotel_test.repairorder_asset',asset::text,true);
end $$;
reset role;
update hotel_private.preventive_assets set next_due=current_date-2 where id=current_setting('hotel_test.repairorder_asset')::uuid;
set local role authenticated;
do $$ begin
 if (public.hotel_preventive_worklist('10000000-0000-0000-0000-000000000471','20000000-0000-0000-0000-000000000471')->'totals'->>'overdue')::int<>1 then raise exception 'overdue not visible';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000476',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000476"}',true);
do $$ begin
 begin perform public.hotel_preventive_worklist('10000000-0000-0000-0000-000000000471','20000000-0000-0000-0000-000000000471');raise exception 'worker saw manager preventive register';exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;

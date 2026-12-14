-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000151'),('00000000-0000-0000-0000-000000000152');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000151','00000000-0000-0000-0000-000000000151'),('30000000-0000-0000-0000-000000000152','00000000-0000-0000-0000-000000000152');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000151','console-alpha','Alpha'),('10000000-0000-0000-0000-000000000152','console-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000151','10000000-0000-0000-0000-000000000151','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000152','10000000-0000-0000-0000-000000000152','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000151','00000000-0000-0000-0000-000000000151'),('10000000-0000-0000-0000-000000000151','00000000-0000-0000-0000-000000000152');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000151','20000000-0000-0000-0000-000000000151','00000000-0000-0000-0000-000000000151','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000151','00000000-0000-0000-0000-000000000152','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000151','10000000-0000-0000-0000-000000000151','20000000-0000-0000-0000-000000000151','STD','Standard',2),
('40000000-0000-0000-0000-000000000152','10000000-0000-0000-0000-000000000152','20000000-0000-0000-0000-000000000152','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000151','10000000-0000-0000-0000-000000000151','20000000-0000-0000-0000-000000000151','40000000-0000-0000-0000-000000000151','101',2,'active'),
('50000000-0000-0000-0000-000000000152','10000000-0000-0000-0000-000000000151','20000000-0000-0000-0000-000000000151','40000000-0000-0000-0000-000000000151','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000153','10000000-0000-0000-0000-000000000152','20000000-0000-0000-0000-000000000152','40000000-0000-0000-0000-000000000152','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000153','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000154','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000155','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000153','00000000-0000-0000-0000-000000000153'),
('30000000-0000-0000-0000-000000000154','00000000-0000-0000-0000-000000000154'),
('30000000-0000-0000-0000-000000000155','00000000-0000-0000-0000-000000000155');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000151','10000000-0000-0000-0000-000000000151','20000000-0000-0000-0000-000000000151','40000000-0000-0000-0000-000000000151','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000151','00000000-0000-0000-0000-000000000152'),
('60000000-0000-0000-0000-000000000152','10000000-0000-0000-0000-000000000152','20000000-0000-0000-0000-000000000152','40000000-0000-0000-0000-000000000152','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000151','00000000-0000-0000-0000-000000000152');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000153',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000153"}',true);
do $$ begin
 perform public.hotel_set_offer_subscription('10000000-0000-0000-0000-000000000151','20000000-0000-0000-0000-000000000151',true);
 begin perform public.hotel_staff_offer_catalog('10000000-0000-0000-0000-000000000151','20000000-0000-0000-0000-000000000151'); raise exception 'customer catalog access'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000151',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000151"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000151'; p uuid:='20000000-0000-0000-0000-000000000151'; plan uuid:='60000000-0000-0000-0000-000000000151'; o uuid:=gen_random_uuid(); j jsonb; begin
 j:=public.hotel_staff_offer_catalog(c,p);
 if jsonb_array_length(j->'plans')<>1 or (j->>'subscribers')::int<>1 or jsonb_array_length(j->'offers')<>0 then raise exception 'catalog isolation failure'; end if;
 perform public.hotel_publish_offer(c,p,plan,o,'Special','Test discount',2000,clock_timestamp()+interval '1 day');
 j:=public.hotel_staff_offer_catalog(c,p);
 if jsonb_array_length(j->'offers')<>1 or j->'offers'->0->>'id'<>o::text then raise exception 'published offer missing'; end if;
 perform public.hotel_withdraw_offer(c,p,o);
 if public.hotel_staff_offer_catalog(c,p)->'offers'->0->>'withdrawn_at' is null then raise exception 'withdrawal missing'; end if;
 begin perform public.hotel_staff_offer_catalog('10000000-0000-0000-0000-000000000152','20000000-0000-0000-0000-000000000152'); raise exception 'cross tenant access'; exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;

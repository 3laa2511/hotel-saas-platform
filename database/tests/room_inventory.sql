-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000051'),('00000000-0000-0000-0000-000000000052');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000051','00000000-0000-0000-0000-000000000051'),('30000000-0000-0000-0000-000000000052','00000000-0000-0000-0000-000000000052');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000051','rooms-alpha','Alpha'),('10000000-0000-0000-0000-000000000052','rooms-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000051','10000000-0000-0000-0000-000000000051','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000052','10000000-0000-0000-0000-000000000052','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000051','00000000-0000-0000-0000-000000000051'),('10000000-0000-0000-0000-000000000051','00000000-0000-0000-0000-000000000052');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000051','20000000-0000-0000-0000-000000000051','00000000-0000-0000-0000-000000000051','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000051','00000000-0000-0000-0000-000000000052','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000051','10000000-0000-0000-0000-000000000051','20000000-0000-0000-0000-000000000051','STD','Standard',2),
('40000000-0000-0000-0000-000000000052','10000000-0000-0000-0000-000000000052','20000000-0000-0000-0000-000000000052','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000051','10000000-0000-0000-0000-000000000051','20000000-0000-0000-0000-000000000051','40000000-0000-0000-0000-000000000051','101',2,'active'),
('50000000-0000-0000-0000-000000000052','10000000-0000-0000-0000-000000000051','20000000-0000-0000-0000-000000000051','40000000-0000-0000-0000-000000000051','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000053','10000000-0000-0000-0000-000000000052','20000000-0000-0000-0000-000000000052','40000000-0000-0000-0000-000000000052','101',2,'active');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000051',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000051"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000051'; p uuid:='20000000-0000-0000-0000-000000000051'; t uuid:='40000000-0000-0000-0000-000000000051'; r uuid:='50000000-0000-0000-0000-000000000051'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; key uuid:=gen_random_uuid(); first_id uuid;
begin
 if (select count(*) from public.hotel_available_rooms(c,p,t,a,a+2,2,0))<>1 then raise exception 'availability incorrect'; end if;
 first_id:=public.hotel_allocate_room(c,p,r,a,a+2,2,0,key);
 if first_id is null or public.hotel_allocate_room(c,p,r,a,a+2,2,0,key) is distinct from first_id then raise exception 'idempotency failed'; end if;
 if exists(select 1 from public.hotel_available_rooms(c,p,t,a+1,a+3,1,0)) then raise exception 'overlap advertised available'; end if;
 if (select count(*) from public.hotel_available_rooms(c,p,t,a+2,a+3,1,0))<>1 then raise exception 'checkout boundary wrong'; end if;
 begin perform public.hotel_allocate_room(c,p,r,a+1,a+3,1,0,gen_random_uuid()); raise exception 'double booking'; exception when unique_violation then null; end;
 begin perform public.hotel_allocate_room(c,p,r,a,a+2,1,0,key); raise exception 'changed request accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.hotel_allocate_room(c,p,r,a+3,a+4,3,0,gen_random_uuid()); raise exception 'overcapacity accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.hotel_allocate_room(c,p,'50000000-0000-0000-0000-000000000052',a,a+1,1,0,gen_random_uuid()); raise exception 'blocked room accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.hotel_allocate_room(c,p,'50000000-0000-0000-0000-000000000053',a,a+1,1,0,gen_random_uuid()); raise exception 'foreign room accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.hotel_allocate_room(c,p,r,a,a,1,0,gen_random_uuid()); raise exception 'zero nights accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.hotel_allocate_room(c,p,r,a-2,a,1,0,gen_random_uuid()); raise exception 'past arrival accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.hotel_allocate_room(c,p,r,a,a+15,1,0,gen_random_uuid()); raise exception 'overlong stay accepted'; exception when invalid_parameter_value then null; end;
 begin perform * from public.hotel_available_rooms('10000000-0000-0000-0000-000000000052','20000000-0000-0000-0000-000000000052','40000000-0000-0000-0000-000000000052',a,a+1,1,0); raise exception 'tenant access accepted'; exception when insufficient_privilege then null; end;
 begin perform * from hotel_private.room_nights; raise exception 'direct table access'; exception when insufficient_privilege then null; end;
 perform public.hotel_allocate_room(c,p,r,a+2,a+3,1,0,gen_random_uuid());
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000052',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000052"}',true);
do $$ begin
 begin perform * from public.hotel_available_rooms('10000000-0000-0000-0000-000000000051','20000000-0000-0000-0000-000000000051','40000000-0000-0000-0000-000000000051',current_date+1,current_date+2,1,0); raise exception 'read-only auditor given booking rights'; exception when insufficient_privilege then null; end;
end $$;
reset role;
delete from auth.sessions where user_id='00000000-0000-0000-0000-000000000051';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000051',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000051"}',true);
do $$ begin
 begin perform * from public.hotel_available_rooms('10000000-0000-0000-0000-000000000051','20000000-0000-0000-0000-000000000051','40000000-0000-0000-0000-000000000051',current_date+1,current_date+2,1,0); raise exception 'revoked session accepted'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.room_allocations)<>2 or (select count(*) from hotel_private.room_nights)<>3 then raise exception 'partial allocation or duplicate rows'; end if;
 begin
 insert into hotel_private.room_nights(company_id,property_id,room_id,night,allocation_id) select company_id,property_id,room_id,night,allocation_id from hotel_private.room_nights limit 1;
 raise exception 'unique capacity invariant missing';
 exception when unique_violation then null; end;
end $$;
rollback;

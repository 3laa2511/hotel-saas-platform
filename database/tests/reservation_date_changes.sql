-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000091'),('00000000-0000-0000-0000-000000000092');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000091','00000000-0000-0000-0000-000000000091'),('30000000-0000-0000-0000-000000000092','00000000-0000-0000-0000-000000000092');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000091','dates-alpha','Alpha'),('10000000-0000-0000-0000-000000000092','dates-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000091','10000000-0000-0000-0000-000000000091','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000092','10000000-0000-0000-0000-000000000092','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000091','00000000-0000-0000-0000-000000000091'),('10000000-0000-0000-0000-000000000091','00000000-0000-0000-0000-000000000092');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000091','20000000-0000-0000-0000-000000000091','00000000-0000-0000-0000-000000000091','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000091','00000000-0000-0000-0000-000000000092','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000091','10000000-0000-0000-0000-000000000091','20000000-0000-0000-0000-000000000091','STD','Standard',2),
('40000000-0000-0000-0000-000000000092','10000000-0000-0000-0000-000000000092','20000000-0000-0000-0000-000000000092','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000091','10000000-0000-0000-0000-000000000091','20000000-0000-0000-0000-000000000091','40000000-0000-0000-0000-000000000091','101',2,'active'),
('50000000-0000-0000-0000-000000000092','10000000-0000-0000-0000-000000000091','20000000-0000-0000-0000-000000000091','40000000-0000-0000-0000-000000000091','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000093','10000000-0000-0000-0000-000000000092','20000000-0000-0000-0000-000000000092','40000000-0000-0000-0000-000000000092','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000093','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000094','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000095','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000093','00000000-0000-0000-0000-000000000093'),
('30000000-0000-0000-0000-000000000094','00000000-0000-0000-0000-000000000094'),
('30000000-0000-0000-0000-000000000095','00000000-0000-0000-0000-000000000095');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000091','10000000-0000-0000-0000-000000000091','20000000-0000-0000-0000-000000000091','40000000-0000-0000-0000-000000000091','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000091','00000000-0000-0000-0000-000000000092'),
('60000000-0000-0000-0000-000000000092','10000000-0000-0000-0000-000000000092','20000000-0000-0000-0000-000000000092','40000000-0000-0000-0000-000000000092','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000091','00000000-0000-0000-0000-000000000092');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000094','10000000-0000-0000-0000-000000000091','20000000-0000-0000-0000-000000000091','40000000-0000-0000-0000-000000000091','104',2);
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000091',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000091"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000091'; p uuid:='20000000-0000-0000-0000-000000000091'; r uuid:='50000000-0000-0000-0000-000000000091'; t uuid:='40000000-0000-0000-0000-000000000091'; plan uuid:='60000000-0000-0000-0000-000000000091'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; k uuid:=gen_random_uuid(); change_key uuid:=gen_random_uuid(); booking uuid; other uuid; alloc uuid; change_id uuid; before_state jsonb; after_state jsonb;
begin
 booking:=public.hotel_create_priced_reservation(c,p,r,a,a+2,2,0,k,'Synthetic Guest',null,'0123','direct','confirmed',plan,null,23000);
 before_state:=public.hotel_read_priced_reservation(c,p,booking);
 alloc:=(before_state->>'allocationId')::uuid;
 other:=public.hotel_create_priced_reservation(c,p,r,a+2,a+4,2,0,gen_random_uuid(),'Other Guest',null,'0123','direct','confirmed',plan,null,23000);
 begin perform public.hotel_change_reservation_dates(c,p,booking,alloc,a,a+3,plan,null,34500,change_key,'Extend stay'); raise exception 'conflicting dates accepted'; exception when unique_violation then null; end;
 if public.hotel_read_priced_reservation(c,p,booking) is distinct from before_state then raise exception 'failed change altered original'; end if;
 perform public.hotel_transition_reservation(c,p,other,'cancel','Test release');
 begin perform public.hotel_change_reservation_dates(c,p,booking,alloc,a,a+3,plan,null,1,change_key,'Extend stay'); raise exception 'wrong quote accepted'; exception when invalid_parameter_value then null; end;
 if public.hotel_read_priced_reservation(c,p,booking) is distinct from before_state then raise exception 'wrong quote altered original'; end if;
 change_id:=public.hotel_change_reservation_dates(c,p,booking,alloc,a,a+3,plan,null,34500,change_key,'Extend stay');
 after_state:=public.hotel_read_priced_reservation(c,p,booking);
 if after_state->>'departure'<>(a+3)::text or (after_state->'price'->>'totalMinor')::bigint<>34500 or after_state->>'allocationId'=alloc::text then raise exception 'amendment snapshot incorrect'; end if;
 if public.hotel_change_reservation_dates(c,p,booking,alloc,a,a+3,plan,null,34500,change_key,'Extend stay') is distinct from change_id then raise exception 'change replay failed'; end if;
 begin perform public.hotel_change_reservation_dates(c,p,booking,alloc,a,a+4,plan,null,46000,change_key,'Extend stay'); raise exception 'changed replay accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.hotel_change_reservation_dates(c,p,booking,alloc,a,a+4,plan,null,46000,gen_random_uuid(),'Stale change'); raise exception 'stale allocation accepted'; exception when invalid_parameter_value then null; end;
 if public.hotel_create_priced_reservation(c,p,r,a,a+2,2,0,k,'Synthetic Guest',null,'0123','direct','confirmed',plan,null,23000) is distinct from booking then raise exception 'original booking replay failed'; end if;
 if public.hotel_read_priced_reservation(c,p,booking) is distinct from after_state then raise exception 'original replay reset new price'; end if;
 begin perform public.hotel_create_priced_reservation(c,p,r,a,a+2,2,0,k,'Synthetic Guest',null,'0123','direct','confirmed',plan,null,34500); raise exception 'changed original price accepted'; exception when invalid_parameter_value then null; end;
 if exists(select 1 from public.hotel_available_rooms(c,p,t,a+2,a+3,2,0) x where x.room_id=r) then raise exception 'extended night missing'; end if;
 perform public.hotel_transition_reservation(c,p,booking,'cancel','Final release');
 if not exists(select 1 from public.hotel_available_rooms(c,p,t,a,a+3,2,0) x where x.room_id=r) then raise exception 'amended inventory not released'; end if;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.reservation_date_changes where company_id='10000000-0000-0000-0000-000000000091')<>1 or exists(select 1 from hotel_private.room_nights where company_id='10000000-0000-0000-0000-000000000091') then raise exception 'amendment history or capacity failed'; end if;
 if not exists(select 1 from hotel_private.reservation_date_changes x where x.company_id='10000000-0000-0000-0000-000000000091' and (x.previous_price->>'total_minor')::bigint=23000 and (x.next_price->>'total_minor')::bigint=34500) then raise exception 'price history lost'; end if;
end $$;
rollback;

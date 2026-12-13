-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000081'),('00000000-0000-0000-0000-000000000082');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000081','00000000-0000-0000-0000-000000000081'),('30000000-0000-0000-0000-000000000082','00000000-0000-0000-0000-000000000082');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000081','move-alpha','Alpha'),('10000000-0000-0000-0000-000000000082','move-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000081','10000000-0000-0000-0000-000000000081','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000082','10000000-0000-0000-0000-000000000082','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000081','00000000-0000-0000-0000-000000000081'),('10000000-0000-0000-0000-000000000081','00000000-0000-0000-0000-000000000082');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000081','20000000-0000-0000-0000-000000000081','00000000-0000-0000-0000-000000000081','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000081','00000000-0000-0000-0000-000000000082','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000081','10000000-0000-0000-0000-000000000081','20000000-0000-0000-0000-000000000081','STD','Standard',2),
('40000000-0000-0000-0000-000000000082','10000000-0000-0000-0000-000000000082','20000000-0000-0000-0000-000000000082','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000081','10000000-0000-0000-0000-000000000081','20000000-0000-0000-0000-000000000081','40000000-0000-0000-0000-000000000081','101',2,'active'),
('50000000-0000-0000-0000-000000000082','10000000-0000-0000-0000-000000000081','20000000-0000-0000-0000-000000000081','40000000-0000-0000-0000-000000000081','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000083','10000000-0000-0000-0000-000000000082','20000000-0000-0000-0000-000000000082','40000000-0000-0000-0000-000000000082','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000083','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000084','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000085','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000083','00000000-0000-0000-0000-000000000083'),
('30000000-0000-0000-0000-000000000084','00000000-0000-0000-0000-000000000084'),
('30000000-0000-0000-0000-000000000085','00000000-0000-0000-0000-000000000085');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000081','10000000-0000-0000-0000-000000000081','20000000-0000-0000-0000-000000000081','40000000-0000-0000-0000-000000000081','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000081','00000000-0000-0000-0000-000000000082'),
('60000000-0000-0000-0000-000000000082','10000000-0000-0000-0000-000000000082','20000000-0000-0000-0000-000000000082','40000000-0000-0000-0000-000000000082','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000081','00000000-0000-0000-0000-000000000082');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000084','10000000-0000-0000-0000-000000000081','20000000-0000-0000-0000-000000000081','40000000-0000-0000-0000-000000000081','104',2);
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000081',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000081"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000081'; p uuid:='20000000-0000-0000-0000-000000000081'; r uuid:='50000000-0000-0000-0000-000000000081'; target uuid:='50000000-0000-0000-0000-000000000084'; t uuid:='40000000-0000-0000-0000-000000000081'; plan uuid:='60000000-0000-0000-0000-000000000081'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; k uuid:=gen_random_uuid(); move_key uuid:=gen_random_uuid(); b uuid; other uuid; change_id uuid; before_price jsonb;
begin
 b:=public.hotel_create_priced_reservation(c,p,r,a,a+2,2,0,k,'Synthetic Guest',null,'0123','direct','confirmed',plan,null,23000);
 before_price:=public.hotel_read_priced_reservation(c,p,b)->'price';
 other:=public.hotel_create_priced_reservation(c,p,target,a,a+2,2,0,gen_random_uuid(),'Other Guest',null,'0123','direct','confirmed',plan,null,23000);
 begin perform public.hotel_change_reservation_room(c,p,b,r,target,move_key,'Guest request'); raise exception 'occupied target allowed'; exception when unique_violation then null; end;
 if public.hotel_read_priced_reservation(c,p,b)->>'roomId'<>r::text then raise exception 'failed move changed original'; end if;
 perform public.hotel_transition_reservation(c,p,other,'cancel','Test cancellation');
 begin perform public.hotel_change_reservation_room(c,p,b,r,'50000000-0000-0000-0000-000000000082',move_key,'Guest request'); raise exception 'blocked target allowed'; exception when invalid_parameter_value then null; end;
 begin perform public.hotel_change_reservation_room(c,p,b,r,'50000000-0000-0000-0000-000000000083',move_key,'Guest request'); raise exception 'foreign room allowed'; exception when invalid_parameter_value then null; end;
 change_id:=public.hotel_change_reservation_room(c,p,b,r,target,move_key,'Guest request');
 if public.hotel_change_reservation_room(c,p,b,r,target,move_key,'Guest request') is distinct from change_id then raise exception 'move replay mismatch'; end if;
 if public.hotel_read_priced_reservation(c,p,b)->>'roomId'<>target::text or public.hotel_read_priced_reservation(c,p,b)->'price' is distinct from before_price then raise exception 'move corrupted booking price'; end if;
 if not exists(select 1 from public.hotel_available_rooms(c,p,t,a,a+2,2,0) f where f.room_id=r) or exists(select 1 from public.hotel_available_rooms(c,p,t,a,a+2,2,0) f where f.room_id=target) then raise exception 'capacity move mismatch'; end if;
 if public.hotel_create_priced_reservation(c,p,r,a,a+2,2,0,k,'Synthetic Guest',null,'0123','direct','confirmed',plan,null,23000) is distinct from b then raise exception 'original creation replay broken'; end if;
 begin perform public.hotel_change_reservation_room(c,p,b,r,target,gen_random_uuid(),'Stale request'); raise exception 'stale move accepted'; exception when invalid_parameter_value then null; end;
 perform public.hotel_transition_reservation(c,p,b,'cancel','Test release');
 if (select count(*) from public.hotel_available_rooms(c,p,t,a,a+2,2,0))<>2 then raise exception 'cancel after move failed'; end if;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.reservation_room_changes where company_id='10000000-0000-0000-0000-000000000081')<>1 or exists(select 1 from hotel_private.room_nights where company_id='10000000-0000-0000-0000-000000000081') then raise exception 'history or capacity invariant failed'; end if;
end $$;
rollback;

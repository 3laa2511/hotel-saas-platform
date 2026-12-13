-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000061'),('00000000-0000-0000-0000-000000000062');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000061','00000000-0000-0000-0000-000000000061'),('30000000-0000-0000-0000-000000000062','00000000-0000-0000-0000-000000000062');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000061','booking-alpha','Alpha'),('10000000-0000-0000-0000-000000000062','booking-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000061','10000000-0000-0000-0000-000000000061','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000062','10000000-0000-0000-0000-000000000062','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000061','00000000-0000-0000-0000-000000000061'),('10000000-0000-0000-0000-000000000061','00000000-0000-0000-0000-000000000062');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000061','20000000-0000-0000-0000-000000000061','00000000-0000-0000-0000-000000000061','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000061','00000000-0000-0000-0000-000000000062','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000061','10000000-0000-0000-0000-000000000061','20000000-0000-0000-0000-000000000061','STD','Standard',2),
('40000000-0000-0000-0000-000000000062','10000000-0000-0000-0000-000000000062','20000000-0000-0000-0000-000000000062','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000061','10000000-0000-0000-0000-000000000061','20000000-0000-0000-0000-000000000061','40000000-0000-0000-0000-000000000061','101',2,'active'),
('50000000-0000-0000-0000-000000000062','10000000-0000-0000-0000-000000000061','20000000-0000-0000-0000-000000000061','40000000-0000-0000-0000-000000000061','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000063','10000000-0000-0000-0000-000000000062','20000000-0000-0000-0000-000000000062','40000000-0000-0000-0000-000000000062','101',2,'active');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000061',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000061"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000061'; p uuid:='20000000-0000-0000-0000-000000000061'; t uuid:='40000000-0000-0000-0000-000000000061'; r uuid:='50000000-0000-0000-0000-000000000061'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; k uuid:=gen_random_uuid(); h uuid; h2 uuid; direct_id uuid; data jsonb;
begin
 h:=public.hotel_create_reservation(c,p,r,a,a+2,2,0,k,' Test Guest ',' GUEST@example.test ',null,'direct','hold');
 data:=public.hotel_read_reservation(c,p,h);
 if data->>'status' is distinct from 'hold' or data->>'guestEmail' is distinct from 'guest@example.test' or (data->>'holdExpiresAt')::timestamptz<=clock_timestamp() then raise exception 'hold snapshot incorrect'; end if;
 if public.hotel_create_reservation(c,p,r,a,a+2,2,0,k,'Test Guest','guest@example.test',null,'direct','hold') is distinct from h then raise exception 'duplicate reservation'; end if;
 begin perform public.hotel_create_reservation(c,p,r,a,a+2,2,0,k,'Changed Guest','guest@example.test',null,'direct','hold'); raise exception 'changed request accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.hotel_create_reservation(c,p,r,a,a+2,2,0,gen_random_uuid(),'Other Guest','guest@example.test',null,'direct','confirmed'); raise exception 'hold did not block inventory'; exception when unique_violation then null; end;
 if exists(select 1 from public.hotel_available_rooms(c,p,t,a,a+2,1,0)) then raise exception 'held room available'; end if;
 if public.hotel_expire_reservation_holds(c,p)<>0 then raise exception 'live hold expired early'; end if;
 if public.hotel_transition_reservation(c,p,h,'confirm',null)<>'confirmed' or public.hotel_transition_reservation(c,p,h,'confirm',null)<>'confirmed' then raise exception 'confirm failed'; end if;
 begin perform public.hotel_transition_reservation(c,p,h,'cancel',' '); raise exception 'empty reason accepted'; exception when invalid_parameter_value then null; end;
 if public.hotel_transition_reservation(c,p,h,'cancel','Guest requested')<>'cancelled' or public.hotel_transition_reservation(c,p,h,'cancel','Guest requested')<>'cancelled' then raise exception 'cancel failed'; end if;
 if (select count(*) from public.hotel_available_rooms(c,p,t,a,a+2,1,0))<>1 then raise exception 'cancellation did not release inventory'; end if;
 if public.hotel_create_reservation(c,p,r,a,a+2,2,0,k,'Test Guest','guest@example.test',null,'direct','hold') is distinct from h or public.hotel_read_reservation(c,p,h)->>'status'<>'cancelled' then raise exception 'retry resurrected cancelled booking'; end if;
 begin perform public.hotel_transition_reservation(c,p,h,'confirm',null); raise exception 'cancelled booking resurrected'; exception when invalid_parameter_value then null; end;
 direct_id:=public.hotel_create_reservation(c,p,r,a,a+2,1,0,gen_random_uuid(),'Direct Guest',null,'0123','phone','confirmed');
 if public.hotel_read_reservation(c,p,direct_id)->>'status'<>'confirmed' then raise exception 'direct confirmation failed'; end if;
 h2:=public.hotel_create_reservation(c,p,r,a+3,a+4,1,0,gen_random_uuid(),'Expiry Guest',null,'0123','direct','hold');
 perform set_config('hotel_test.expiry_id',h2::text,true);
 perform set_config('hotel_test.confirmed_id',direct_id::text,true);
 begin perform public.hotel_create_reservation(c,p,r,a+5,a+6,1,0,gen_random_uuid(),'No Contact',null,null,'direct','hold'); raise exception 'contactless booking allowed'; exception when invalid_parameter_value then null; end;
 begin perform public.hotel_allocate_room(c,p,r,a+5,a+6,1,0,gen_random_uuid()); raise exception 'raw allocation bypass'; exception when insufficient_privilege then null; end;
 begin perform public.hotel_read_reservation('10000000-0000-0000-0000-000000000062','20000000-0000-0000-0000-000000000062',h); raise exception 'cross-tenant read'; exception when insufficient_privilege then null; end;
 begin perform * from hotel_private.reservations; raise exception 'private data exposed'; exception when insufficient_privilege then null; end;
end $$;
reset role;
update hotel_private.reservations set hold_expires_at=clock_timestamp()-interval '1 minute' where id=current_setting('hotel_test.expiry_id')::uuid;
set local role authenticated;
do $$
declare c uuid:='10000000-0000-0000-0000-000000000061'; p uuid:='20000000-0000-0000-0000-000000000061'; t uuid:='40000000-0000-0000-0000-000000000061'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; h uuid:=current_setting('hotel_test.expiry_id')::uuid;
begin
 begin perform public.hotel_transition_reservation(c,p,h,'confirm',null); raise exception 'expired hold confirmed'; exception when invalid_parameter_value then null; end;
 if public.hotel_expire_reservation_holds(c,p)<>1 or public.hotel_expire_reservation_holds(c,p)<>0 then raise exception 'expiry sweep incorrect'; end if;
 if public.hotel_read_reservation(c,p,h)->>'status'<>'expired' then raise exception 'expiry status missing'; end if;
 if (select count(*) from public.hotel_available_rooms(c,p,t,a+3,a+4,1,0))<>1 then raise exception 'expired nights not released'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000062',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000062"}',true);
do $$ begin
 begin perform public.hotel_read_reservation('10000000-0000-0000-0000-000000000061','20000000-0000-0000-0000-000000000061',current_setting('hotel_test.confirmed_id')::uuid); raise exception 'auditor PII access'; exception when insufficient_privilege then null; end;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.reservations where company_id='10000000-0000-0000-0000-000000000061')<>3 then raise exception 'reservation history lost'; end if;
 if (select count(*) from hotel_private.reservation_events where company_id='10000000-0000-0000-0000-000000000061')<>6 then raise exception 'duplicate or missing audit events'; end if;
 if (select count(*) from hotel_private.room_nights where company_id='10000000-0000-0000-0000-000000000061')<>2 then raise exception 'night release integrity'; end if;
end $$;
rollback;

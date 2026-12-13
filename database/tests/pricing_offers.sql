-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000071'),('00000000-0000-0000-0000-000000000072');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000071','00000000-0000-0000-0000-000000000071'),('30000000-0000-0000-0000-000000000072','00000000-0000-0000-0000-000000000072');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000071','offers-alpha','Alpha'),('10000000-0000-0000-0000-000000000072','offers-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000071','10000000-0000-0000-0000-000000000071','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000072','10000000-0000-0000-0000-000000000072','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000071','00000000-0000-0000-0000-000000000071'),('10000000-0000-0000-0000-000000000071','00000000-0000-0000-0000-000000000072');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000071','20000000-0000-0000-0000-000000000071','00000000-0000-0000-0000-000000000071','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000071','00000000-0000-0000-0000-000000000072','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000071','10000000-0000-0000-0000-000000000071','20000000-0000-0000-0000-000000000071','STD','Standard',2),
('40000000-0000-0000-0000-000000000072','10000000-0000-0000-0000-000000000072','20000000-0000-0000-0000-000000000072','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000071','10000000-0000-0000-0000-000000000071','20000000-0000-0000-0000-000000000071','40000000-0000-0000-0000-000000000071','101',2,'active'),
('50000000-0000-0000-0000-000000000072','10000000-0000-0000-0000-000000000071','20000000-0000-0000-0000-000000000071','40000000-0000-0000-0000-000000000071','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000073','10000000-0000-0000-0000-000000000072','20000000-0000-0000-0000-000000000072','40000000-0000-0000-0000-000000000072','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000073','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000074','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000075','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000073','00000000-0000-0000-0000-000000000073'),
('30000000-0000-0000-0000-000000000074','00000000-0000-0000-0000-000000000074'),
('30000000-0000-0000-0000-000000000075','00000000-0000-0000-0000-000000000075');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000071','10000000-0000-0000-0000-000000000071','20000000-0000-0000-0000-000000000071','40000000-0000-0000-0000-000000000071','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000071','00000000-0000-0000-0000-000000000072'),
('60000000-0000-0000-0000-000000000072','10000000-0000-0000-0000-000000000072','20000000-0000-0000-0000-000000000072','40000000-0000-0000-0000-000000000072','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000071','00000000-0000-0000-0000-000000000072');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000073',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000073"}',true);
do $$ begin
 if not public.hotel_set_offer_subscription('10000000-0000-0000-0000-000000000071','20000000-0000-0000-0000-000000000071',true) then raise exception 'subscription failed'; end if;
 if exists(select 1 from public.hotel_offer_feed('10000000-0000-0000-0000-000000000071','20000000-0000-0000-0000-000000000071')) then raise exception 'unexpected offer'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000074',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000074"}',true);
do $$ begin
 if not public.hotel_set_offer_subscription('10000000-0000-0000-0000-000000000071','20000000-0000-0000-0000-000000000071',true) then raise exception 'second subscription failed'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000071',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000071"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000071'; p uuid:='20000000-0000-0000-0000-000000000071'; r uuid:='50000000-0000-0000-0000-000000000071'; plan uuid:='60000000-0000-0000-0000-000000000071'; offer uuid:='70000000-0000-0000-0000-000000000071'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; expiry timestamptz:=now()+interval '2 days'; key uuid:=gen_random_uuid(); q jsonb; booking uuid;
begin
 if public.hotel_publish_offer(c,p,plan,offer,'Weekend','20 percent off',2000,expiry) is distinct from offer or public.hotel_publish_offer(c,p,plan,offer,'Weekend','20 percent off',2000,expiry) is distinct from offer then raise exception 'offer publish replay'; end if;
 begin perform public.hotel_publish_offer(c,p,plan,offer,'Changed','20 percent off',2000,expiry); raise exception 'changed offer replay allowed'; exception when invalid_parameter_value then null; end;
 begin perform public.hotel_publish_offer(c,p,'60000000-0000-0000-0000-000000000072',gen_random_uuid(),'Foreign','Foreign',2000,expiry); raise exception 'cross-tenant rate plan allowed'; exception when invalid_parameter_value then null; end;
 q:=public.hotel_calculate_price(c,p,r,a,a+2,2,0,plan,offer);
 if (q->>'subtotalMinor')::bigint<>20000 or (q->>'discountMinor')::bigint<>4000 or (q->>'taxMinor')::bigint<>2400 or (q->>'totalMinor')::bigint<>18400 then raise exception 'price calculation incorrect'; end if;
 begin perform public.hotel_create_priced_reservation(c,p,r,a,a+2,2,0,key,'Synthetic Guest',null,'0123','direct','confirmed',plan,offer,1); raise exception 'client price accepted'; exception when invalid_parameter_value then null; end;
 booking:=public.hotel_create_priced_reservation(c,p,r,a,a+2,2,0,key,'Synthetic Guest',null,'0123','direct','confirmed',plan,offer,18400);
 if (public.hotel_read_priced_reservation(c,p,booking)->'price'->>'totalMinor')::bigint<>18400 then raise exception 'price snapshot missing'; end if;
 if exists(select 1 from public.hotel_offer_feed(c,p)) then raise exception 'non-subscriber received offer'; end if;
 perform set_config('hotel_test.booking',booking::text,true);
 perform set_config('hotel_test.price_key',key::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000073',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000073"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000071'; p uuid:='20000000-0000-0000-0000-000000000071'; o uuid:='70000000-0000-0000-0000-000000000071'; begin
 if (select count(*) from public.hotel_offer_feed(c,p) f where f.offer_id=o and not f.is_read)<>1 then raise exception 'first subscriber did not receive unread offer'; end if;
 if not public.hotel_mark_offer_read(c,p,o) or not public.hotel_mark_offer_read(c,p,o) then raise exception 'mark read failed'; end if;
 if (select count(*) from public.hotel_offer_feed(c,p) f where f.is_read)<>1 then raise exception 'read state failed'; end if;
 if exists(select 1 from public.hotel_offer_feed('10000000-0000-0000-0000-000000000072','20000000-0000-0000-0000-000000000072')) then raise exception 'foreign offer access'; end if;
 begin perform public.hotel_publish_offer(c,p,'60000000-0000-0000-0000-000000000071',gen_random_uuid(),'Forbidden','Forbidden',1000,now()+interval '1 day'); raise exception 'customer published offer'; exception when insufficient_privilege then null; end;
 begin perform * from hotel_private.offer_subscriptions; raise exception 'customer list exposed'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000074',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000074"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000071'; p uuid:='20000000-0000-0000-0000-000000000071'; begin
 if (select count(*) from public.hotel_offer_feed(c,p) f where not f.is_read)<>1 then raise exception 'second subscriber unread state incorrect'; end if;
 perform public.hotel_set_offer_subscription(c,p,false);
 if exists(select 1 from public.hotel_offer_feed(c,p)) then raise exception 'unsubscribed customer receives offers'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000075',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000075"}',true);
do $$ begin
 begin perform public.hotel_set_offer_subscription('10000000-0000-0000-0000-000000000071','20000000-0000-0000-0000-000000000071',true); raise exception 'unverified subscription'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000071',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000071"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000071'; p uuid:='20000000-0000-0000-0000-000000000071'; r uuid:='50000000-0000-0000-0000-000000000071'; plan uuid:='60000000-0000-0000-0000-000000000071'; o uuid:='70000000-0000-0000-0000-000000000071'; a date:=(now() at time zone 'Asia/Riyadh')::date+1; booking uuid:=current_setting('hotel_test.booking')::uuid; begin
 if not public.hotel_withdraw_offer(c,p,o) then raise exception 'withdraw failed'; end if;
 begin perform public.hotel_calculate_price(c,p,r,a,a+2,2,0,plan,o); raise exception 'withdrawn offer accepted'; exception when invalid_parameter_value then null; end;
 if public.hotel_create_priced_reservation(c,p,r,a,a+2,2,0,current_setting('hotel_test.price_key')::uuid,'Synthetic Guest',null,'0123','direct','confirmed',plan,o,18400) is distinct from booking then raise exception 'historical quote retry failed'; end if;
 if (public.hotel_read_priced_reservation(c,p,booking)->'price'->>'totalMinor')::bigint<>18400 then raise exception 'historical price changed'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000073',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000073"}',true);
do $$ begin
 if exists(select 1 from public.hotel_offer_feed('10000000-0000-0000-0000-000000000071','20000000-0000-0000-0000-000000000071')) then raise exception 'withdrawn offer visible'; end if;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.reservation_prices where company_id='10000000-0000-0000-0000-000000000071')<>1 or (select count(*) from hotel_private.reservations where company_id='10000000-0000-0000-0000-000000000071')<>1 or (select count(*) from hotel_private.room_nights where company_id='10000000-0000-0000-0000-000000000071')<>2 then raise exception 'pricing rollback or replay invariant'; end if;
 if (select count(*) from hotel_private.special_offers where company_id='10000000-0000-0000-0000-000000000071')<>1 or (select count(*) from hotel_private.offer_reads where company_id='10000000-0000-0000-0000-000000000071')<>1 then raise exception 'duplicate offer or read receipt'; end if;
end $$;
rollback;

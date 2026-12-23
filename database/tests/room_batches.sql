begin;
insert into auth.users(id,email,email_confirmed_at) values ('00000000-0000-4000-8000-000000000125','setup@example.invalid',now());
insert into auth.sessions(id,user_id) values('00000000-0000-4000-8000-000000000126','00000000-0000-4000-8000-000000000125');
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000125';
set local request.jwt.claims='{"session_id":"00000000-0000-4000-8000-000000000126","role":"authenticated","is_anonymous":false}';
set local role authenticated;
do $$begin
 begin perform public.hotel_platform_setup('{"action":"setupOptions"}'); raise exception 'unprivileged read';
 exception when insufficient_privilege then null; end;
end$$;
reset role;
insert into public.hotel_platform_grants(user_id) values('00000000-0000-4000-8000-000000000125');
set local role authenticated;
do $$
declare c uuid;p uuid;h jsonb; b uuid; t uuid; d jsonb; cat jsonb; r uuid;
begin
 h:=public.hotel_platform_setup('{"action":"setupStandalone","name":"Isolated","code":"isolate","currency":"SAR","zone":"Asia/Riyadh"}');
 c:=(h->>'companyId')::uuid;p:=(h->>'propertyId')::uuid;
 b:=(public.hotel_room_desk(c,p,'{"op":"building","name":"Main","floors":["1","2"]}')->>'id')::uuid;
 t:=(public.hotel_room_desk(c,p,'{"op":"type","name":"Suite","code":"ST","capacity":3}')->>'id')::uuid;
 d:=jsonb_build_object('op','roomsBatch','buildingId',b,'typeId',t,'floor','1','capacity',3,
 'codes',jsonb_build_array('101','102'),'kind','suite','beds',2,'requestId',gen_random_uuid());
 perform public.hotel_room_desk(c,p,d);
 perform public.hotel_room_desk(c,p,d);
 begin perform public.hotel_room_desk(c,p,d||'{"codes":["103"]}');raise exception 'request reuse';exception when unique_violation then null;end;
 begin perform public.hotel_room_desk(c,p,d||jsonb_build_object('codes',jsonb_build_array('100','101'),'requestId',gen_random_uuid()));raise exception 'duplicate';exception when unique_violation then null;end;
 begin perform public.hotel_room_desk(c,gen_random_uuid(),d);raise exception 'property bypass';exception when insufficient_privilege then null;end;
 begin perform public.hotel_room_desk(gen_random_uuid(),p,d);raise exception 'company bypass';exception when insufficient_privilege then null;end;
 cat:=public.hotel_room_desk(c,p,'{"op":"catalog"}');
 if jsonb_array_length(cat->'rooms')<>2 or cat#>>'{rooms,0,beds}' is distinct from '2' then raise exception 'atomicity or missing details';end if;
 r:=(public.hotel_room_desk(c,p,jsonb_build_object('op','rate','typeId',t,'name','Daily','amount',10000,'tax',0,'start',current_date,'end',current_date+10))->>'id')::uuid;
 begin perform public.hotel_room_desk(c,p,jsonb_build_object('op','approve','id',r));raise exception 'self approval';exception when no_data_found or insufficient_privilege then null;end;
end $$;
rollback;

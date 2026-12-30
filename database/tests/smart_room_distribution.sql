begin;
insert into auth.users(id,email,email_confirmed_at) values ('00000000-0000-4000-8000-000000000154','builder@example.invalid',now());
insert into auth.sessions(id,user_id) values('00000000-0000-4000-8000-000000000155','00000000-0000-4000-8000-000000000154');
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000154';
set local request.jwt.claims='{"session_id":"00000000-0000-4000-8000-000000000155","role":"authenticated","is_anonymous":false}';
insert into public.hotel_platform_grants(user_id) values('00000000-0000-4000-8000-000000000154');
set local role authenticated;
do $$
declare h jsonb;c uuid;p uuid;b uuid;t uuid;u uuid;d jsonb;cat jsonb;groups jsonb;other jsonb;
begin
 h:=public.hotel_platform_setup('{"action":"setupStandalone","name":"Isolated","code":"builder-154","currency":"SAR","zone":"Asia/Riyadh"}');
 c:=(h->>'companyId')::uuid;p:=(h->>'propertyId')::uuid;
 if public.hotel_portal_session('platform') is distinct from 'platform' then raise exception 'binding';end if;
 b:=(public.hotel_room_desk(c,p,'{"op":"building","name":"Main","floors":["G","1","2"]}')->>'id')::uuid;
 t:=(public.hotel_room_desk(c,p,'{"op":"type","name":"Single","code":"S","capacity":1}')->>'id')::uuid;
 u:=(public.hotel_room_desk(c,p,'{"op":"type","name":"Suite","code":"SU","capacity":4}')->>'id')::uuid;
 groups:=jsonb_build_array(
 jsonb_build_object('typeId',t,'codes',jsonb_build_array('001','106'),'capacity',1,'beds',1,'kind','room','wing','','amenities',''),
 jsonb_build_object('typeId',u,'codes',jsonb_build_array('VIP-01','103'),'capacity',4,'beds',2,'kind','suite','wing','','amenities',''));
 d:=jsonb_build_object('op','distributeRooms','requestId',gen_random_uuid(),'buildingId',b,'floor','1','groups',groups);
 if (public.hotel_room_desk(c,p,d)->>'created')::int<>4 then raise exception 'receipt';end if;
 perform public.hotel_room_desk(c,p,d);
 begin perform public.hotel_room_desk(c,p,d||'{"floor":"2"}');raise exception 'changed retry accepted';exception when unique_violation then null;end;
 begin perform public.hotel_room_desk(c,p,d||jsonb_build_object('requestId',gen_random_uuid(),'floor','3'));raise exception 'bad floor accepted';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_room_desk(gen_random_uuid(),p,d);raise exception 'cross tenant accepted';exception when insufficient_privilege then null;end;
 begin perform public.hotel_room_desk(c,gen_random_uuid(),d);raise exception 'cross property accepted';exception when insufficient_privilege then null;end;
 other:=jsonb_set(groups,'{0,codes}','["000","106"]');
 begin perform public.hotel_room_desk(c,p,d||jsonb_build_object('requestId',gen_random_uuid(),'groups',other));raise exception 'duplicate accepted';exception when unique_violation then null;end;
 other:=jsonb_set(groups,'{1,codes}','["106"]');
 begin perform public.hotel_room_desk(c,p,d||jsonb_build_object('requestId',gen_random_uuid(),'groups',other));raise exception 'cross group duplicate accepted';exception when invalid_parameter_value then null;end;
 cat:=public.hotel_room_desk(c,p,'{"op":"catalog"}');
 if cat->>'smartDistribution' is distinct from 'true' or jsonb_array_length(cat->'rooms')<>4 then raise exception 'catalog or atomic rollback';end if;
 if not exists(select from jsonb_array_elements(cat->'rooms') x where x->>'code'='001' and x->>'typeId'=t::text and x->>'floor'='1')
 or not exists(select from jsonb_array_elements(cat->'rooms') x where x->>'code'='VIP-01' and x->>'typeId'=u::text and x->>'beds'='2')
 then raise exception 'distribution details';end if;
 if has_function_privilege('authenticated','hotel_private.room_desk_v153(uuid,uuid,jsonb)','execute') then raise exception 'old wrapper exposed';end if;
end $$;
rollback;

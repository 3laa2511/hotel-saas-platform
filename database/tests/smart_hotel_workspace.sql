begin;
insert into auth.users(id,email,email_confirmed_at) values ('00000000-0000-4000-8000-000000000156','workspace@example.invalid',now());
insert into auth.sessions(id,user_id) values('00000000-0000-4000-8000-000000000157','00000000-0000-4000-8000-000000000156');
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000156';
set local request.jwt.claims='{"session_id":"00000000-0000-4000-8000-000000000157","role":"authenticated","is_anonymous":false}';
insert into public.hotel_platform_grants(user_id) values('00000000-0000-4000-8000-000000000156');
set local role authenticated;
do $$
declare h jsonb;c uuid;p uuid;b uuid;b2 uuid;t uuid;d jsonb;items jsonb;cat jsonb;r jsonb;r2 jsonb;edit jsonb;
begin
 h:=public.hotel_platform_setup('{"action":"setupStandalone","name":"Workspace","code":"builder-155","currency":"SAR","zone":"Asia/Riyadh"}');
 c:=(h->>'companyId')::uuid;p:=(h->>'propertyId')::uuid;
 if public.hotel_portal_session('platform') is distinct from 'platform' then raise exception 'binding';end if;
 b:=(public.hotel_room_desk(c,p,'{"op":"building","name":"Main","floors":["G","1"]}')->>'id')::uuid;
 b2:=(public.hotel_room_desk(c,p,'{"op":"building","name":"Annex","floors":["2"]}')->>'id')::uuid;
 t:=(public.hotel_room_desk(c,p,'{"op":"type","name":"Double","code":"D","capacity":3}')->>'id')::uuid;
 items:=jsonb_build_array(
 jsonb_build_object('buildingId',b,'floor','G','typeId',t,'code','001','capacity',2,'beds',2,'kind','room','wing','','amenities',''),
 jsonb_build_object('buildingId',b2,'floor','2','typeId',t,'code','VIP-01','capacity',3,'beds',2,'kind','suite','wing','','amenities',''));
 d:=jsonb_build_object('op','distributeHotel','requestId',gen_random_uuid(),'items',items);
 if (public.hotel_room_desk(c,p,d)->>'created')::int<>2 then raise exception 'receipt';end if;
 perform public.hotel_room_desk(c,p,d);
 begin perform public.hotel_room_desk(c,p,d||jsonb_build_object('items',jsonb_set(items,'{1,code}','"VIP-02"')));raise exception 'changed replay';exception when unique_violation then null;end;
 begin perform public.hotel_room_desk(gen_random_uuid(),p,d);raise exception 'cross tenant';exception when insufficient_privilege then null;end;
 begin perform public.hotel_room_desk(c,p,d||jsonb_build_object('requestId',gen_random_uuid(),'items',jsonb_set(jsonb_set(items,'{0,code}','"002"'),'{1,floor}','"bad"')));raise exception 'invalid floor';exception when invalid_parameter_value then null;end;
 cat:=public.hotel_room_desk(c,p,'{"op":"catalog"}');
 if cat->>'smartWorkspace' is distinct from 'true' or jsonb_array_length(cat->'rooms')<>2 then raise exception 'atomic rollback';end if;
 select j into strict r from jsonb_array_elements(cat->'rooms') j where j->>'code'='001';
 select j into strict r2 from jsonb_array_elements(cat->'rooms') j where j->>'code'='VIP-01';
 edit:=jsonb_build_object('op','bulkRooms','requestId',gen_random_uuid(),'items',jsonb_build_array(
 jsonb_build_object('op','editRoom','id',r->'id','revision',r->'revision','code','001','capacity',1),
 jsonb_build_object('op','editRoom','id',r2->'id','revision',r2->'revision','code','VIP-01','capacity',30)));
 begin perform public.hotel_room_desk(c,p,edit);raise exception 'invalid bulk';exception when invalid_parameter_value then null;end;
 cat:=public.hotel_room_desk(c,p,'{"op":"catalog"}');
 if not exists(select from jsonb_array_elements(cat->'rooms') j where j->>'code'='001' and j->>'capacity'='2') then raise exception 'bulk rollback';end if;
 edit:=jsonb_set(edit,'{items,1,capacity}','2');
 if (public.hotel_room_desk(c,p,edit)->>'created')::int<>2 then raise exception 'bulk receipt';end if;
 perform public.hotel_room_desk(c,p,edit);
 select j into strict r from jsonb_array_elements(cat->'buildings') j where j->>'id'=b::text;
 edit:=jsonb_build_object('op','editBuilding','requestId',gen_random_uuid(),'buildingId',b,'beforeName',r->'name','beforeFloors',r->'floors','name','Renamed','floors',jsonb_build_array('1','G','3'));
 perform public.hotel_room_desk(c,p,edit);
 perform public.hotel_room_desk(c,p,edit);
 cat:=public.hotel_room_desk(c,p,'{"op":"catalog"}');
 if not exists(select from jsonb_array_elements(cat->'buildings') j where j->>'id'=b::text and j->>'name'='Renamed' and j->'floors'='["1","G","3"]'::jsonb) then raise exception 'building update';end if;
 if has_function_privilege('authenticated','hotel_private.room_desk_v154(uuid,uuid,jsonb)','execute') then raise exception 'old wrapper exposed';end if;
end $$;
rollback;

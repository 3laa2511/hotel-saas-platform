begin;
insert into auth.users(id,email,email_confirmed_at) values ('00000000-0000-4000-8000-000000000160','drafts@example.invalid',now());
insert into auth.sessions(id,user_id) values('00000000-0000-4000-8000-000000000161','00000000-0000-4000-8000-000000000160');
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000160';
set local request.jwt.claims='{"session_id":"00000000-0000-4000-8000-000000000161","role":"authenticated","is_anonymous":false}';
insert into public.hotel_platform_grants(user_id) values('00000000-0000-4000-8000-000000000160');
set local role authenticated;
do $$
declare h jsonb;c uuid;p uuid;b uuid;t uuid;d jsonb;cat jsonb;r uuid;today date;plan uuid;booking jsonb;book_id uuid;draft jsonb;draft2 jsonb;save jsonb;load jsonb;response jsonb;dist jsonb;
begin
 h:=public.hotel_platform_setup('{"action":"setupStandalone","name":"Drafts","code":"builder-157","currency":"SAR","zone":"Asia/Riyadh"}');
 c:=(h->>'companyId')::uuid;p:=(h->>'propertyId')::uuid;
 if public.hotel_portal_session('platform') is distinct from 'platform' then raise exception 'binding';end if;
 today:=(public.hotel_room_desk(c,p,'{"op":"catalog"}')->>'today')::date;
 b:=(public.hotel_room_desk(c,p,'{"op":"building","name":"Main","floors":["G","1"]}')->>'id')::uuid;
 t:=(public.hotel_room_desk(c,p,'{"op":"type","name":"Double","code":"D","capacity":2}')->>'id')::uuid;
 perform public.hotel_room_desk(c,p,jsonb_build_object('op','publishRate','typeId',t,'name','Standard','amount',20000,'tax',0,'start',today,'end',today+30));
 perform public.hotel_room_desk(c,p,jsonb_build_object('op','roomsBatch','requestId',gen_random_uuid(),'typeId',t,'buildingId',b,'floor','G','capacity',2,'codes',jsonb_build_array('001'),'beds',1,'kind','room','wing','','amenities',''));
 cat:=public.hotel_room_desk(c,p,'{"op":"catalog"}');
 if cat->>'floorDraftSync'<>'true' then raise exception 'feature';end if;
 select (j->>'id')::uuid into strict r from jsonb_array_elements(cat->'rooms') j where j->>'code'='001';
 select (j->>'id')::uuid into strict plan from jsonb_array_elements(cat->'plans') j where j->>'typeId'=t::text;
 booking:=jsonb_build_object('op','book','requestId',gen_random_uuid(),'roomId',r,'planId',plan,'arrival',today,'departure',today+1,'adults',2,'children',0,'guest','Test guest','phone','123456','source','direct','initial','confirmed','total',20000);
 book_id:=(public.hotel_room_desk(c,p,booking)->>'id')::uuid;
 draft:=jsonb_build_object(t::text,jsonb_build_object('typeId',t,'raw','002,VIP-01','capacity',2,'beds',1,'kind','room','wing','','amenities','WiFi'));
 draft2:=jsonb_set(draft,array[t::text,'raw'],'"003"');
 load:=jsonb_build_object('op','loadFloorDraft','buildingId',b,'floor','G');
 save:=load||jsonb_build_object('op','saveFloorDraft','revision',0,'draft',draft);
 if public.hotel_room_desk(c,p,load)<> '{"revision":0,"draft":{}}'::jsonb then raise exception 'initial load';end if;
 response:=public.hotel_room_desk(c,p,save);
 if response->>'revision'<>'1' or response->'draft'<>draft then raise exception 'save';end if;
 if response<>public.hotel_room_desk(c,p,save) then raise exception 'save replay';end if;
 response:=public.hotel_room_desk(c,p,save||jsonb_build_object('draft',draft2));
 if response->>'conflict'<>'true' or response->'draft'<>draft then raise exception 'conflict';end if;
 begin perform public.hotel_room_desk(gen_random_uuid(),p,load);raise exception 'cross tenant';exception when insufficient_privilege then null;end;
 begin perform public.hotel_room_desk(c,p,save||jsonb_build_object('revision',1,'draft',jsonb_build_object(gen_random_uuid(),draft->t::text)));raise exception 'foreign type';exception when invalid_parameter_value then null;end;
 d:=jsonb_build_object('op','renameFloor','requestId',gen_random_uuid(),'buildingId',b,'floor','G','newFloor','Ground','beforeFloors',(select j->'floors' from jsonb_array_elements(cat->'buildings') j where j->>'id'=b::text));
 begin perform public.hotel_room_desk(c,p,d||jsonb_build_object('newFloor','1'));raise exception 'duplicate label';exception when invalid_parameter_value then null;end;
 perform public.hotel_room_desk(c,p,d);
 perform public.hotel_room_desk(c,p,d);
 cat:=public.hotel_room_desk(c,p,'{"op":"catalog"}');
 if not exists(select from jsonb_array_elements(cat->'rooms') j where j->>'id'=r::text and j->>'code'='001' and j->>'floor'='Ground')
 or not exists(select from jsonb_array_elements(cat->'reservations') j where j->>'id'=book_id::text)
 or not exists(select from jsonb_array_elements(cat->'buildings') j where j->>'id'=b::text and j->'floors' @> '["Ground","1"]'::jsonb and not j->'floors' ? 'G') then raise exception 'rename integrity';end if;
 begin perform public.hotel_room_desk(c,p,load);raise exception 'old floor';exception when invalid_parameter_value then null;end;
 load:=load||jsonb_build_object('floor','Ground');
 response:=public.hotel_room_desk(c,p,load);
 if response->>'revision'<>'2' or response->'draft'<>draft then raise exception 'draft moved';end if;
 save:=load||jsonb_build_object('op','saveFloorDraft','revision',2,'draft',draft2);
 if public.hotel_room_desk(c,p,save)->>'revision'<>'3' then raise exception 'updated';end if;
 dist:=jsonb_build_object('op','distributeRooms','requestId',gen_random_uuid(),'buildingId',b,'floor','Ground','draftRevision',3,'groups',jsonb_build_array(jsonb_build_object('typeId',t,'codes',jsonb_build_array('003'),'capacity',2,'beds',1,'kind','room','wing','','amenities','')));
 perform public.hotel_room_desk(c,p,dist);
 if public.hotel_room_desk(c,p,load)<>'{"revision":4,"draft":{}}'::jsonb then raise exception 'clear committed draft';end if;
 perform public.hotel_room_desk(c,p,save||jsonb_build_object('revision',4,'draft',draft));
 perform public.hotel_room_desk(c,p,dist);
 if public.hotel_room_desk(c,p,load)->'draft'<>draft then raise exception 'replay erased newer draft';end if;
 perform set_config('hotel.test_draft_company',c::text,true);perform set_config('hotel.test_draft_property',p::text,true);perform set_config('hotel.test_draft_building',b::text,true);
 if has_table_privilege('authenticated','hotel_private.builder_floor_drafts','select') or has_function_privilege('authenticated','hotel_private.room_desk_v156(uuid,uuid,jsonb)','execute') then raise exception 'private bypass';end if;
end $$;
-- Same account on a different session sees the saved version; another authorized manager does not.
reset role;
insert into auth.sessions(id,user_id) values('00000000-0000-4000-8000-000000000162','00000000-0000-4000-8000-000000000160');
insert into auth.users(id,email,email_confirmed_at) values('00000000-0000-4000-8000-000000000163','other-manager@example.invalid',now());
insert into auth.sessions(id,user_id) values('00000000-0000-4000-8000-000000000164','00000000-0000-4000-8000-000000000163');
insert into public.hotel_memberships(company_id,user_id) values(current_setting('hotel.test_draft_company')::uuid,'00000000-0000-4000-8000-000000000163');
insert into public.hotel_company_grants(company_id,user_id,role) values(current_setting('hotel.test_draft_company')::uuid,'00000000-0000-4000-8000-000000000163','headOfficeAdmin');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values(current_setting('hotel.test_draft_company')::uuid,current_setting('hotel.test_draft_property')::uuid,'00000000-0000-4000-8000-000000000163','propertyManager');
set local role authenticated;
set local request.jwt.claims='{"session_id":"00000000-0000-4000-8000-000000000162","role":"authenticated","is_anonymous":false}';
do $$
begin
 if public.hotel_portal_session('platform') is distinct from 'platform' or public.hotel_room_desk(current_setting('hotel.test_draft_company')::uuid,current_setting('hotel.test_draft_property')::uuid,jsonb_build_object('op','loadFloorDraft','buildingId',current_setting('hotel.test_draft_building'),'floor','Ground'))->>'revision'<>'5' then raise exception 'cross-device restore';end if;
end $$;
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000163';
set local request.jwt.claims='{"session_id":"00000000-0000-4000-8000-000000000164","role":"authenticated","is_anonymous":false}';
do $$
begin
 if public.hotel_portal_session('management') is distinct from 'management' or public.hotel_room_desk(current_setting('hotel.test_draft_company')::uuid,current_setting('hotel.test_draft_property')::uuid,jsonb_build_object('op','loadFloorDraft','buildingId',current_setting('hotel.test_draft_building'),'floor','Ground'))<>'{"revision":0,"draft":{}}'::jsonb then raise exception 'manager draft isolation';end if;
end $$;
rollback;

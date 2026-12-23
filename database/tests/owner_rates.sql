begin;
insert into auth.users(id,email,email_confirmed_at) values ('00000000-0000-4000-8000-000000000125','setup@example.invalid',now());
insert into auth.sessions(id,user_id) values('00000000-0000-4000-8000-000000000126','00000000-0000-4000-8000-000000000125');
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000125';
set local request.jwt.claims='{"session_id":"00000000-0000-4000-8000-000000000126","role":"authenticated","is_anonymous":false}';
set local role authenticated;
reset role;
insert into public.hotel_platform_grants(user_id) values('00000000-0000-4000-8000-000000000125');
set local role authenticated;
do $$
declare h jsonb; c uuid; p uuid; typ uuid; cmd jsonb; old_id uuid; plan uuid; cat jsonb;
begin
 h:=public.hotel_platform_setup('{"action":"setupStandalone","name":"Isolated","code":"isolated-131","currency":"SAR","zone":"Asia/Riyadh"}');
 c:=(h->>'companyId')::uuid;p:=(h->>'propertyId')::uuid;
 typ:=(public.hotel_room_desk(c,p,'{"op":"type","name":"Suite","code":"SU","capacity":2}')->>'id')::uuid;
 cmd:=jsonb_build_object('op','publishRate','name','Direct','typeId',typ,'start',current_date,'end',current_date+3,'amount',15000,'tax',0);
 begin perform public.hotel_room_desk(c,p,cmd);raise exception 'unbound session published';
 exception when insufficient_privilege then null;end;
 if public.hotel_portal_session('platform') is distinct from 'platform' then raise exception 'binding';end if;
 begin perform public.hotel_room_desk(c,gen_random_uuid(),cmd);raise exception 'scope ignored';
 exception when insufficient_privilege then null;end;
 plan:=(public.hotel_room_desk(c,p,cmd)->>'id')::uuid;
 old_id:=(public.hotel_room_desk(c,p,cmd||'{"op":"rate","name":"Earlier"}')->>'id')::uuid;
 cat:=public.hotel_room_desk(c,p,'{"op":"catalog"}');
 if cat->>'directPricing' is distinct from 'true' or not exists(select from jsonb_array_elements(cat->'rates') r where r->>'id'=old_id::text and (r->>'canApprove')::boolean) then raise exception 'catalog';end if;
 perform public.hotel_room_desk(c,p,jsonb_build_object('op','approve','id',old_id));
 begin perform public.hotel_room_desk(c,p,jsonb_build_object('op','approve','id',old_id));raise exception 'double approval';
 exception when no_data_found then null;end;
 if has_function_privilege('authenticated','hotel_private.room_desk_v130(uuid,uuid,jsonb)','execute') then raise exception 'grant leak';end if;
 perform set_config('test.owner_command', (h||jsonb_build_object('cmd',cmd))::text,true);
end $$;
reset role;
do $$begin
 if (select count(*) from hotel_private.rate_plans r join hotel_private.room_setup_log l on l.object_id=r.id and l.actor=r.created_by and l.operation='ownerPublish'
 where r.created_by=r.approved_by and r.created_by=auth.uid())<>2 then raise exception 'audit';end if;
end$$;
update public.hotel_platform_grants set revoked_at=now() where user_id=auth.uid();
set local role authenticated;
do $$
declare h jsonb:=current_setting('test.owner_command')::jsonb;
begin
 begin perform public.hotel_room_desk((h->>'companyId')::uuid,(h->>'propertyId')::uuid,(h->'cmd')||'{"name":"Revoked"}');raise exception 'revocation ignored';
 exception when insufficient_privilege then null;end;
end $$;
rollback;

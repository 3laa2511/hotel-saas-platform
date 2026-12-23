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
begin
 if public.hotel_portal_session(null) is not null or public.hotel_portal_session('guest') is not null then raise exception 'wrong portal';end if;
 if public.hotel_portal_session('platform') is distinct from 'platform' then raise exception 'login';end if;
 perform public.hotel_platform_setup('{"action":"setupStandalone","name":"Isolated","code":"isolated-130","currency":"SAR","zone":"Asia/Riyadh"}');
 if public.hotel_portal_session('management') is not null then raise exception 'rebinding';end if;
 if public.hotel_portal_session(null) is distinct from 'platform' then raise exception 'renewal';end if;
 if has_function_privilege('anon','public.hotel_portal_session(text)','execute') or has_table_privilege('authenticated','hotel_private.portal_bindings','select') then raise exception 'grant leak';end if;
end $$;
reset role;
update public.hotel_platform_grants set revoked_at=now() where user_id='00000000-0000-4000-8000-000000000125';
set local role authenticated;
do $$begin
 if public.hotel_portal_session(null) is not null then raise exception 'revoked';end if;
end $$;
rollback;

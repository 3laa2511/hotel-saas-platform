begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000031'),('00000000-0000-0000-0000-000000000032');
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000031','00000000-0000-0000-0000-000000000031'),
('30000000-0000-0000-0000-000000000032','00000000-0000-0000-0000-000000000032');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000031',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000031"}',true);
do $$ begin
 if not public.hotel_current_session_exists() then raise exception 'own session rejected'; end if;
 begin
  perform * from auth.sessions;
  raise exception 'session table exposed';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000032"}',true);
do $$ begin if public.hotel_current_session_exists() then raise exception 'other user session accepted'; end if; end $$;
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"not-a-uuid"}',true);
do $$ begin if public.hotel_current_session_exists() then raise exception 'malformed claim accepted'; end if; end $$;
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false}',true);
do $$ begin if public.hotel_current_session_exists() then raise exception 'missing claim accepted'; end if; end $$;
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":true,"session_id":"30000000-0000-0000-0000-000000000031"}',true);
do $$ begin if public.hotel_current_session_exists() then raise exception 'anonymous session accepted'; end if; end $$;
select set_config('request.jwt.claims','{"role":"service_role","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000031"}',true);
do $$ begin if public.hotel_current_session_exists() then raise exception 'unexpected JWT role accepted'; end if; end $$;
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000031"}',true);
select set_config('request.jwt.claim.sub','',true);
do $$ begin if public.hotel_current_session_exists() then raise exception 'missing identity accepted'; end if; end $$;
reset role;
delete from auth.sessions where id='30000000-0000-0000-0000-000000000031';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000031',true);
do $$ begin if public.hotel_current_session_exists() then raise exception 'deleted session accepted'; end if; end $$;
reset role;
set local role anon;
do $$ begin
 begin
  perform public.hotel_current_session_exists();
  raise exception 'anon function execution allowed';
 exception when insufficient_privilege then null; end;
 begin
  perform hotel_private.current_session_exists();
  raise exception 'anon private helper execution allowed';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;

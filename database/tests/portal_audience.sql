begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('00000000-0000-4000-8000-000000000130','platform@example.invalid',now()),
 ('00000000-0000-4000-8000-000000000131','manager@example.invalid',now()),
 ('00000000-0000-4000-8000-000000000132','guest@example.invalid',now()),
 ('00000000-0000-4000-8000-000000000133','staff@example.invalid',now());
insert into auth.sessions(id,user_id) values
 ('10000000-0000-4000-8000-000000000130','00000000-0000-4000-8000-000000000130'),
 ('10000000-0000-4000-8000-000000000131','00000000-0000-4000-8000-000000000131'),
 ('10000000-0000-4000-8000-000000000132','00000000-0000-4000-8000-000000000132'),
 ('10000000-0000-4000-8000-000000000133','00000000-0000-4000-8000-000000000133');
insert into public.hotel_platform_grants(user_id) values('00000000-0000-4000-8000-000000000130');
insert into public.hotel_companies(id,slug,name) values
 ('20000000-0000-4000-8000-000000000131','portal-company','Portal Company');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
 ('30000000-0000-4000-8000-000000000131','20000000-0000-4000-8000-000000000131','PORTAL-01','Portal Hotel','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values
 ('20000000-0000-4000-8000-000000000131','00000000-0000-4000-8000-000000000131');
insert into public.hotel_company_grants(company_id,user_id,role) values
 ('20000000-0000-4000-8000-000000000131','00000000-0000-4000-8000-000000000131','companyOwner');
insert into public.hotel_memberships(company_id,user_id) values
 ('20000000-0000-4000-8000-000000000131','00000000-0000-4000-8000-000000000133');
insert into public.hotel_limited_grants(company_id,property_id,user_id,role,subject_id) values
 ('20000000-0000-4000-8000-000000000131','30000000-0000-4000-8000-000000000131','00000000-0000-4000-8000-000000000133','employee','00000000-0000-4000-8000-000000000133');

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000130',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"10000000-0000-4000-8000-000000000130"}',true);
do $$begin
 if not hotel_private.auth_session_exists() then raise exception 'platform test Auth session is not live'; end if;
 if public.hotel_current_session_exists() then raise exception 'unbound platform session was accepted'; end if;
 if not public.hotel_has_platform_role() then raise exception 'platform test grant is not recognized'; end if;
 if not hotel_private.portal_allowed('platform') then raise exception 'platform policy rejected the verified operator'; end if;
 if not public.hotel_bind_portal('platform') then raise exception 'platform audience binding failed'; end if;
 if public.hotel_bind_portal('management') then raise exception 'session audience switch allowed'; end if;
 begin perform * from hotel_private.login_portals; raise exception 'private portal table exposed';
 exception when insufficient_privilege then null; end;
end$$;
do $$begin
 if not public.hotel_current_session_exists() then raise exception 'bound platform session is not live'; end if;
 if public.hotel_current_portal() is distinct from 'platform' then raise exception 'platform portal was not persisted'; end if;
end$$;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000131',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"10000000-0000-4000-8000-000000000131"}',true);
do $$begin
 if not public.hotel_bind_login('PORTAL-01',false) then raise exception 'management property selection failed'; end if;
end$$;
do $$begin
 if not public.hotel_bind_portal('management') then raise exception 'management audience binding failed'; end if;
 if public.hotel_bind_portal('platform') or public.hotel_bind_portal('guest')
  then raise exception 'management account escalated portal'; end if;
end$$;
do $$begin
 if not public.hotel_current_session_exists() then raise exception 'bound management session is not live'; end if;
 if public.hotel_current_portal() is distinct from 'management' then raise exception 'management portal was not persisted'; end if;
end$$;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000132',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"10000000-0000-4000-8000-000000000132"}',true);
do $$begin
 if not public.hotel_bind_portal('guest') then raise exception 'guest audience binding failed'; end if;
 if public.hotel_bind_portal('platform') or public.hotel_bind_portal('management')
  then raise exception 'guest account escalated portal'; end if;
end$$;
do $$begin
 if not public.hotel_current_session_exists() then raise exception 'bound guest session is not live'; end if;
 if public.hotel_current_portal() is distinct from 'guest' then raise exception 'guest portal was not persisted'; end if;
end$$;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000133',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"10000000-0000-4000-8000-000000000133"}',true);
do $$begin
 if not public.hotel_bind_login('PORTAL-01',false) then raise exception 'staff property selection failed'; end if;
end$$;
reset role;
do $$begin
 if not exists(select 1 from hotel_private.login_branches where sid='10000000-0000-4000-8000-000000000133' and actor='00000000-0000-4000-8000-000000000133') then raise exception 'staff branch binding row missing'; end if;
 if not hotel_private.auth_session_exists() then raise exception 'staff raw Auth session missing'; end if;
 if not hotel_private.workforce_eligible('20000000-0000-4000-8000-000000000131','30000000-0000-4000-8000-000000000131','00000000-0000-4000-8000-000000000133') then
  raise exception 'staff eligibility false: membership %, company %, property %, limited grant %, grant active %, uid %, exact grant %, function %',
   exists(select 1 from public.hotel_memberships where company_id='20000000-0000-4000-8000-000000000131' and user_id='00000000-0000-4000-8000-000000000133' and active),
   exists(select 1 from public.hotel_companies where id='20000000-0000-4000-8000-000000000131' and active),
   exists(select 1 from public.hotel_properties where id='30000000-0000-4000-8000-000000000131' and company_id='20000000-0000-4000-8000-000000000131' and active),
   exists(select 1 from public.hotel_limited_grants where company_id='20000000-0000-4000-8000-000000000131' and property_id='30000000-0000-4000-8000-000000000131' and user_id='00000000-0000-4000-8000-000000000133' and subject_id='00000000-0000-4000-8000-000000000133' and role='employee'),
   exists(select 1 from public.hotel_limited_grants where user_id='00000000-0000-4000-8000-000000000133' and revoked_at is null and starts_at<=now() and (ends_at is null or ends_at>now())),
   auth.uid(),
   exists(select 1 from public.hotel_limited_grants where company_id='20000000-0000-4000-8000-000000000131' and property_id='30000000-0000-4000-8000-000000000131' and user_id='00000000-0000-4000-8000-000000000133' and subject_id='00000000-0000-4000-8000-000000000133' and role in ('maintenance','employee') and revoked_at is null and starts_at<=now() and (ends_at is null or ends_at>now())),
   pg_get_functiondef('hotel_private.workforce_eligible(uuid,uuid,uuid)'::regprocedure);
  
 end if;
 if not hotel_private.portal_allowed('staff') then raise exception 'staff portal policy rejected under owner role'; end if;
end$$;
set local role authenticated;
do $$begin
 if not hotel_private.portal_allowed('staff') then raise exception 'staff portal policy rejected eligible employee'; end if;
 if not public.hotel_bind_portal('staff') then raise exception 'staff audience binding failed'; end if;
 if public.hotel_bind_portal('management') or public.hotel_bind_portal('platform')
  then raise exception 'staff account escalated portal'; end if;
end$$;
do $$begin
 if not public.hotel_current_session_exists() then raise exception 'bound staff session is not live'; end if;
 if public.hotel_current_portal() is distinct from 'staff' then raise exception 'staff portal was not persisted'; end if;
end$$;

reset role;
update public.hotel_company_grants set revoked_at=now()
 where user_id='00000000-0000-4000-8000-000000000131';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000131',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"10000000-0000-4000-8000-000000000131"}',true);
do $$begin
 if public.hotel_current_session_exists() then raise exception 'revoked portal session remained active'; end if;
 if public.hotel_current_portal() is not null then raise exception 'revoked portal grant remained active'; end if;
end$$;
reset role;
rollback;

-- Isolated PostgreSQL only. Tests roll back all fixtures.
begin;
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000041','manager@example.test',now()),
('00000000-0000-0000-0000-000000000042','staff@example.test',now()),
('00000000-0000-0000-0000-000000000043','other@example.test',now()),
('00000000-0000-0000-0000-000000000044','pending@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000041'),
('30000000-0000-0000-0000-000000000042','00000000-0000-0000-0000-000000000042'),
('30000000-0000-0000-0000-000000000043','00000000-0000-0000-0000-000000000043'),
('30000000-0000-0000-0000-000000000044','00000000-0000-0000-0000-000000000044');
insert into public.hotel_companies(id,slug,name) values
('10000000-0000-0000-0000-000000000041','alpha','Alpha'),('10000000-0000-0000-0000-000000000042','beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000041','10000000-0000-0000-0000-000000000041','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000042','10000000-0000-0000-0000-000000000042','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_departments(id,company_id,property_id,code,name) values
('40000000-0000-0000-0000-000000000041','10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','frontOffice','Front Office'),
('40000000-0000-0000-0000-000000000042','10000000-0000-0000-0000-000000000042','20000000-0000-0000-0000-000000000042','frontOffice','Front Office');
insert into public.hotel_memberships(company_id,user_id) values
('10000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000041');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values
('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000041','propertyManager');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000041',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000041"}',true);
do $$ declare q jsonb;begin
 q:=public.hotel_workforce_access_catalog('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041');
 if jsonb_array_length(q->'departments')<>1 then raise exception 'catalog missing department';end if;
 q:=public.hotel_issue_staff_invite('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','40000000-0000-0000-0000-000000000041','frontDesk','staff@example.test');
 perform set_config('hotel_test.access_invite',q::text,true);
 begin perform public.hotel_revoke_scoped_workforce_invite('10000000-0000-0000-0000-000000000042','20000000-0000-0000-0000-000000000042',(q->>'invitationId')::uuid);raise exception 'foreign scope revocation';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000042"}',true);
do $$ declare q jsonb:=current_setting('hotel_test.access_invite')::jsonb;begin
 if not public.hotel_accept_staff_invite((q->>'invitationId')::uuid,q->>'token') then raise exception 'accept failed';end if;
 begin perform public.hotel_workforce_access_catalog('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041');raise exception 'employee catalog exposed';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000041',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000041"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';d uuid:='40000000-0000-0000-0000-000000000041';w uuid:='00000000-0000-0000-0000-000000000042';k uuid:=gen_random_uuid();s uuid;begin
 s:=public.hotel_publish_workforce_shift(c,p,w,gen_random_uuid(),now()+interval '1 day',now()+interval '1 day 4 hours','Coverage');
 begin perform public.hotel_revoke_workforce_department_grant(c,p,d,w,'frontDesk',k,'Departure');raise exception 'active work ignored';exception when invalid_parameter_value then null;end;
 perform public.hotel_change_workforce_shift(c,p,s,gen_random_uuid(),1,'cancel',null,null,'Coverage moved');
 if public.hotel_revoke_workforce_department_grant(c,p,d,w,'frontDesk',k,'Departure')<>w or public.hotel_revoke_workforce_department_grant(c,p,d,w,'frontDesk',k,'Departure')<>w then raise exception 'revocation replay';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000042"}',true);
do $$ begin
 if (public.hotel_workforce_scopes()->>'count')::int<>0 then raise exception 'revoked role still eligible';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000041',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000041"}',true);
do $$ declare q jsonb;begin
 q:=public.hotel_issue_staff_invite('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','40000000-0000-0000-0000-000000000041','frontDesk','staff@example.test');
 perform set_config('hotel_test.rehire',q::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000042"}',true);
do $$ declare q jsonb:=current_setting('hotel_test.rehire')::jsonb;begin
 if not public.hotel_accept_staff_invite((q->>'invitationId')::uuid,q->>'token') then raise exception 'rehire failed';end if;
 if (public.hotel_workforce_scopes()->>'count')::int<>1 then raise exception 'restored access missing';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000041',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000041"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';w uuid:='00000000-0000-0000-0000-000000000042';k uuid:=gen_random_uuid();begin
 if public.hotel_depart_workforce_staff(c,p,w,k,'Departure')<>w or public.hotel_depart_workforce_staff(c,p,w,k,'Departure')<>w then raise exception 'departure replay failed';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000042"}',true);
do $$ begin
 if (public.hotel_workforce_scopes()->>'count')::int<>0 then raise exception 'departure still has access';end if;
end $$;
reset role;
rollback;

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
-- Keep generated test tokens in transaction-local settings, not test output.
do $$ declare v jsonb; begin
 v:=public.hotel_issue_staff_invite('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','40000000-0000-0000-0000-000000000041','frontDesk',' STAFF@example.test ');
 perform set_config('hotel_test.invite',v::text,true);
 v:=public.hotel_issue_staff_invite('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','40000000-0000-0000-0000-000000000041','frontDesk','pending@example.test');
 perform set_config('hotel_test.pending',v::text,true);
 v:=public.hotel_issue_staff_invite('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','40000000-0000-0000-0000-000000000041','frontDesk','other@example.test');
 perform set_config('hotel_test.revoked',v::text,true);
 if not public.hotel_revoke_staff_invite((v->>'invitationId')::uuid) then raise exception 'revoke failed'; end if;
 if public.hotel_revoke_staff_invite((v->>'invitationId')::uuid) then raise exception 'repeated revocation allowed'; end if;
 v:=public.hotel_issue_staff_invite('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','40000000-0000-0000-0000-000000000041','frontDesk','other@example.test');
 perform set_config('hotel_test.expired',v::text,true);
 v:=public.hotel_issue_staff_invite('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','40000000-0000-0000-0000-000000000041','frontDesk','other@example.test');
 perform set_config('hotel_test.issuer_revoked',v::text,true);
 begin
  perform public.hotel_issue_staff_invite('10000000-0000-0000-0000-000000000042','20000000-0000-0000-0000-000000000042','40000000-0000-0000-0000-000000000042','frontDesk','staff@example.test');
  raise exception 'cross-company invite allowed';
 exception when insufficient_privilege then null; end;
 begin
  perform public.hotel_issue_staff_invite('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','40000000-0000-0000-0000-000000000041','frontDeskManager','staff@example.test');
  raise exception 'manager grant allowed';
 exception when insufficient_privilege then null; end;
 begin
  perform public.hotel_issue_staff_invite('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','40000000-0000-0000-0000-000000000041','housekeeping','staff@example.test');
  raise exception 'wrong department role allowed';
 exception when insufficient_privilege then null; end;
 begin
  perform * from hotel_private.employee_invitations;
  raise exception 'private invite table exposed';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000043',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000043"}',true);
do $$ declare v jsonb:=current_setting('hotel_test.invite')::jsonb; r jsonb:=current_setting('hotel_test.revoked')::jsonb; begin
 if public.hotel_accept_staff_invite((v->>'invitationId')::uuid,v->>'token') then raise exception 'wrong email accepted'; end if;
 if public.hotel_accept_staff_invite((r->>'invitationId')::uuid,r->>'token') then raise exception 'revoked invite accepted'; end if;
 if public.hotel_revoke_staff_invite((v->>'invitationId')::uuid) then raise exception 'unprivileged revoke allowed'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000044',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000044"}',true);
do $$ declare v jsonb:=current_setting('hotel_test.pending')::jsonb; begin
 if public.hotel_accept_staff_invite((v->>'invitationId')::uuid,v->>'token') then raise exception 'unverified email accepted'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000042"}',true);
do $$ declare v jsonb:=current_setting('hotel_test.invite')::jsonb; begin
 if public.hotel_accept_staff_invite((v->>'invitationId')::uuid,repeat('0',64)) then raise exception 'wrong token accepted'; end if;
 if not public.hotel_accept_staff_invite((v->>'invitationId')::uuid,v->>'token') then raise exception 'valid invite rejected'; end if;
 if public.hotel_accept_staff_invite((v->>'invitationId')::uuid,v->>'token') then raise exception 'invite reused'; end if;
 if (select count(*) from public.hotel_effective_property_roles('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041') r where r.role='frontDesk' and r.scope_kind='department')<>1 then raise exception 'role missing'; end if;
 begin
  perform * from hotel_private.security_events;
  raise exception 'audit table exposed';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
update hotel_private.employee_invitations set issued_at=now()-interval '2 days',expires_at=now()-interval '1 day' where id=(current_setting('hotel_test.expired')::jsonb->>'invitationId')::uuid;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000043',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000043"}',true);
do $$ declare e jsonb:=current_setting('hotel_test.expired')::jsonb; begin
 if public.hotel_accept_staff_invite((e->>'invitationId')::uuid,e->>'token') then raise exception 'expired invite accepted'; end if;
end $$;
reset role;
update public.hotel_property_grants set revoked_at=now() where user_id='00000000-0000-0000-0000-000000000041';
set local role authenticated;
do $$ declare r jsonb:=current_setting('hotel_test.issuer_revoked')::jsonb; begin
 if public.hotel_accept_staff_invite((r->>'invitationId')::uuid,r->>'token') then raise exception 'revoked issuer accepted'; end if;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.security_events where event_type='invitation_issued')<>5 or (select count(*) from hotel_private.security_events where event_type='invitation_accepted')<>1 or (select count(*) from hotel_private.security_events where event_type='invitation_revoked')<>1 then raise exception 'audit event count mismatch'; end if;
 if exists(select 1 from hotel_private.employee_invitations where octet_length(token_hash)<>32) then raise exception 'unexpected token hash'; end if;
end $$;
set local role anon;
do $$ begin
 begin
  perform public.hotel_accept_staff_invite('00000000-0000-0000-0000-000000000041',repeat('0',64));
  raise exception 'anonymous acceptance allowed';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;

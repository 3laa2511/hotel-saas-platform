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
insert into public.hotel_departments(id,company_id,property_id,code,name) values
('40000000-0000-0000-0000-000000000043','10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','housekeeping','Housekeeping');
insert into public.hotel_memberships(company_id,user_id) values('10000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000042');
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role,starts_at,ends_at) values('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','40000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000042','frontDesk',now()-interval '1 day',now()+interval '30 days');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values('20000000-0000-0000-0000-000000000043','10000000-0000-0000-0000-000000000041','A2','Sibling','SAR','Asia/Riyadh');
insert into public.hotel_departments(id,company_id,property_id,code,name) values('40000000-0000-0000-0000-000000000044','10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000043','housekeeping','Housekeeping');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000041',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000041"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';q uuid:='20000000-0000-0000-0000-000000000043';w uuid:='00000000-0000-0000-0000-000000000042';begin
 if jsonb_array_length(public.hotel_workforce_property_transfer_catalog(c,p)->'destinations')<>0 then raise exception 'unauthorized destination listed';end if;
 begin perform public.hotel_transfer_workforce_property(c,p,w,'40000000-0000-0000-0000-000000000041','frontDesk',now()-interval '1 day',q,'40000000-0000-0000-0000-000000000044','housekeeping',gen_random_uuid(),'No destination authority');raise exception 'one-sided manager moved worker';exception when insufficient_privilege then null;end;
end $$;
reset role;
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000043','00000000-0000-0000-0000-000000000041','propertyManager');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000042"}',true);
do $$ declare i uuid;begin
 i:=public.hotel_submit_workforce_time_off('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041',gen_random_uuid(),'leave',now()+interval '3 days',now()+interval '4 days','Synthetic leave');
 perform set_config('hotel_test.property_leave',i::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000041',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000041"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';q uuid:='20000000-0000-0000-0000-000000000043';src uuid:='40000000-0000-0000-0000-000000000041';dst uuid:='40000000-0000-0000-0000-000000000044';w uuid:='00000000-0000-0000-0000-000000000042';k uuid:=gen_random_uuid();a timestamptz:=now()-interval '1 day';s uuid;begin
 if jsonb_array_length(public.hotel_workforce_property_transfer_catalog(c,p)->'destinations')<>1 then raise exception 'authorized destination missing';end if;
 begin perform public.hotel_transfer_workforce_property(c,p,w,src,'frontDesk',a,'20000000-0000-0000-0000-000000000042','40000000-0000-0000-0000-000000000042','frontDesk',k,'Foreign');raise exception 'foreign transfer';exception when insufficient_privilege then null;end;
 begin perform public.hotel_transfer_workforce_property(c,p,w,src,'frontDesk',a,q,dst,'housekeepingManager',k,'Elevated');raise exception 'elevated transfer';exception when insufficient_privilege then null;end;
 begin perform public.hotel_transfer_workforce_property(c,p,w,src,'frontDesk',a,q,dst,'housekeeping',k,'Move');raise exception 'pending leave ignored';exception when invalid_parameter_value then null;end;
 perform public.hotel_decide_workforce_time_off(c,p,current_setting('hotel_test.property_leave')::uuid,gen_random_uuid(),'rejected','Resolve before moving');
 s:=public.hotel_publish_workforce_shift(c,p,w,gen_random_uuid(),now()+interval '1 day',now()+interval '1 day 4 hours','Coverage');
 begin perform public.hotel_transfer_workforce_property(c,p,w,src,'frontDesk',a,q,dst,'housekeeping',k,'Move');raise exception 'active shift ignored';exception when invalid_parameter_value then null;end;
 perform public.hotel_change_workforce_shift(c,p,s,gen_random_uuid(),1,'cancel',null,null,'Coverage moved');
 perform public.hotel_issue_staff_invite(c,p,src,'frontDesk','staff@example.test');
 perform public.hotel_issue_staff_invite(c,q,dst,'housekeeping','staff@example.test');
 if public.hotel_transfer_workforce_property(c,p,w,src,'frontDesk',a,q,dst,'housekeeping',k,'Move')<>w or public.hotel_transfer_workforce_property(c,p,w,src,'frontDesk',a,q,dst,'housekeeping',k,'Move')<>w then raise exception 'transfer replay';end if;
 begin perform public.hotel_transfer_workforce_property(c,p,w,src,'frontDesk',a,q,dst,'housekeeping',k,'Different');raise exception 'changed replay';exception when invalid_parameter_value then null;end;
 if jsonb_array_length(public.hotel_workforce_property_transfer_catalog(c,p)->'history')<>1 or jsonb_array_length(public.hotel_workforce_property_transfer_catalog(c,q)->'history')<>1 then raise exception 'history missing';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000042"}',true);
do $$ declare x jsonb:=public.hotel_workforce_scopes();begin
 if (x->>'count')::int<>1 or x->'items'->0->>'property_id'<>'20000000-0000-0000-0000-000000000043' then raise exception 'old property still accessible or destination missing';end if;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.workforce_property_transfers)<>1 then raise exception 'duplicate audit';end if;
 if (select count(*) from public.hotel_department_grants where user_id='00000000-0000-0000-0000-000000000042' and revoked_at is null and property_id='20000000-0000-0000-0000-000000000043' and ends_at=now()+interval '30 days')<>1 or (select count(*) from public.hotel_department_grants where user_id='00000000-0000-0000-0000-000000000042' and revoked_at is null)<>1 then raise exception 'grant expiry or role';end if;
 if (select count(*) from hotel_private.employee_invitations where recipient_email='staff@example.test' and accepted_at is null and revoked_at is null)<>0 then raise exception 'old invitations survived';end if;
end $$;
rollback;

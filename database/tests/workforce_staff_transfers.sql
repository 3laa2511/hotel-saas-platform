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
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000041',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000041"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';src uuid:='40000000-0000-0000-0000-000000000041';dst uuid:='40000000-0000-0000-0000-000000000043';w uuid:='00000000-0000-0000-0000-000000000042';k uuid:=gen_random_uuid();a timestamptz:=now()-interval '1 day';s uuid;q jsonb;begin
 begin perform public.hotel_transfer_workforce_staff(c,p,w,src,'frontDesk',a,dst,'housekeepingManager',k,'Elevate');raise exception 'elevated transfer';exception when insufficient_privilege then null;end;
 begin perform public.hotel_transfer_workforce_staff(c,p,w,src,'frontDesk',a,'40000000-0000-0000-0000-000000000042','frontDesk',k,'Foreign');raise exception 'cross tenant transfer';exception when insufficient_privilege then null;end;
 begin perform public.hotel_transfer_workforce_staff(c,p,w,src,'frontDesk',a-interval '1 second',dst,'housekeeping',k,'Stale');raise exception 'stale transfer';exception when invalid_parameter_value then null;end;
 perform public.hotel_issue_staff_invite(c,p,src,'frontDesk','staff@example.test');
 perform public.hotel_issue_staff_invite(c,p,dst,'housekeeping','staff@example.test');
 s:=public.hotel_publish_workforce_shift(c,p,w,gen_random_uuid(),now()+interval '1 day',now()+interval '1 day 4 hours','Coverage');
 begin perform public.hotel_transfer_workforce_staff(c,p,w,src,'frontDesk',a,dst,'housekeeping',k,'Move');raise exception 'active shift ignored';exception when invalid_parameter_value then null;end;
 q:=public.hotel_workforce_access_catalog(c,p);
 if jsonb_array_length(q->'transfers')<>0 or (select count(*) from jsonb_array_elements(q->'invites') i where i->>'status'='pending')<>2
 or not exists(select from jsonb_array_elements(q->'grants') g where g->>'role'='frontDesk' and g->>'revoked_at' is null) then raise exception 'failed move had side effects';end if;
 perform public.hotel_change_workforce_shift(c,p,s,gen_random_uuid(),1,'cancel',null,null,'Coverage moved');
 if public.hotel_transfer_workforce_staff(c,p,w,src,'frontDesk',a,dst,'housekeeping',k,'Move')<>w or public.hotel_transfer_workforce_staff(c,p,w,src,'frontDesk',a,dst,'housekeeping',k,'Move')<>w then raise exception 'transfer replay';end if;
 begin perform public.hotel_transfer_workforce_staff(c,p,w,src,'frontDesk',a,dst,'housekeeping',k,'Changed');raise exception 'changed replay';exception when invalid_parameter_value then null;end;
 q:=public.hotel_workforce_access_catalog(c,p);
 if not exists(select 1 from jsonb_array_elements(q->'transfers') x where x->>'request_id'=k::text and x->>'target_role'='housekeeping' and (x->>'access_ends_at')::timestamptz=now()+interval '30 days' and (x->>'occurred_at')::timestamptz>=now()) then raise exception 'missing transfer history';end if;
 if q->>'timeZone' is distinct from 'Asia/Riyadh'
 or (select count(*) from jsonb_array_elements(q->'invites') i where i->>'status'='revoked')<>2
 or not exists(select from jsonb_array_elements(q->'grants') g where g->>'role'='housekeeping' and g->>'revoked_at' is null and (g->>'ends_at')::timestamptz=now()+interval '30 days')
 then raise exception 'catalog missing new grant, expiry or invitation cleanup';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000042"}',true);
do $$ declare
 c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';
 q jsonb:=public.hotel_workforce_scopes();
begin
 if (q->>'count')::int is distinct from 1 or q#>>'{items,0,property_id}' is distinct from p::text
 or q#>>'{items,0,can_self}' is distinct from 'true' or q#>>'{items,0,can_manage}' is distinct from 'false'
 then raise exception 'worker lost scope';end if;
 if (select count(*) from public.hotel_effective_property_roles(c,p))<>1
 or not exists(select from public.hotel_effective_property_roles(c,p) r where r.role='housekeeping' and r.scope_kind='department' and r.scope_id='40000000-0000-0000-0000-000000000043')
 then raise exception 'only the destination department should be effective';end if;
 begin perform public.hotel_workforce_access_catalog(c,p);raise exception 'worker read manager transfer history';exception when insufficient_privilege then null;end;
 begin perform public.hotel_transfer_workforce_staff('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000042','40000000-0000-0000-0000-000000000043','housekeeping',now(),'40000000-0000-0000-0000-000000000041','frontDesk',gen_random_uuid(),'Self');raise exception 'self transfer';exception when insufficient_privilege then null;end;
end $$;
reset role;
do $$ begin
 if (select count(*) from public.hotel_department_grants where user_id='00000000-0000-0000-0000-000000000042' and revoked_at is null and role='housekeeping' and ends_at=now()+interval '30 days')<>1 or (select count(*) from public.hotel_department_grants where user_id='00000000-0000-0000-0000-000000000042' and revoked_at is not null and role='frontDesk')<>1 then raise exception 'grant history or expiry lost';end if;
 if not hotel_private.eligible_cleaner('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000042') then raise exception 'worker unavailable for cleaning';end if;
 if (select count(*) from hotel_private.workforce_grant_revocations)<>1 or (select count(*) from hotel_private.workforce_staff_transfers)<>1 then raise exception 'transfer audit count';end if;
end $$;
rollback;

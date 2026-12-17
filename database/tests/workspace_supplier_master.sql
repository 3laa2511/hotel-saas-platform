-- Isolated PostgreSQL only. Tests roll back all fixtures.
begin;
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000041','manager@example.test',now()),
('00000000-0000-0000-0000-000000000042','staff@example.test',now()),
('00000000-0000-0000-0000-000000000043','other@example.test',now()),
('00000000-0000-0000-0000-000000000044','admin@example.test',now());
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
insert into public.hotel_memberships(company_id,user_id) values
('10000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000041');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values
('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000041','propertyManager');
insert into public.hotel_memberships(company_id,user_id) values('10000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000042');
insert into public.hotel_memberships(company_id,user_id) values('10000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000043');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000043','propertyManager');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000043','10000000-0000-0000-0000-000000000041','A2','Sibling','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values('10000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000044');
insert into public.hotel_company_grants(company_id,user_id,role) values('10000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000044','headOfficeAdmin');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values
('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000043','00000000-0000-0000-0000-000000000042','inventoryManager');
insert into hotel_private.supplier_intake(id,company_id,property_id,request_id,submitted_by,business_name,category,contact,status,review_id,reviewed_by,reviewed_at,review_reason)
values ('50000000-0000-0000-0000-000000000041','10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041',gen_random_uuid(),'00000000-0000-0000-0000-000000000041','QA Linen','Textiles','contact@example.test','verified',gen_random_uuid(),'00000000-0000-0000-0000-000000000043',now(),'OK');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000041',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000041"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';i uuid:='50000000-0000-0000-0000-000000000041';q jsonb;
begin
 if has_function_privilege('anon','public.hotel_workspace_directory()','execute') or has_table_privilege('authenticated','hotel_private.supplier_master','select,update') then raise exception 'direct access';end if;
 q:=public.hotel_workspace_directory();
 if q->>'count' is distinct from '1' or q#>>'{items,0,can_master}' is distinct from 'false' or q#>>'{items,0,can_intake}' is distinct from 'true' then raise exception 'scope evidence';end if;
 begin perform public.hotel_supplier_decision(c,p,'qualify',i,gen_random_uuid(),0,'reason',array[p],'ref',current_date+1);raise exception 'property qualification';exception when insufficient_privilege then null;end;
end $$;
reset role;
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000041','companyOwner');
set local role authenticated;
do $$ declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';
begin
 begin perform public.hotel_supplier_decision(c,p,'qualify','50000000-0000-0000-0000-000000000041',gen_random_uuid(),0,'reason',array[p],'ref',current_date+1);raise exception 'creator qualification';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000044',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000044"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';b uuid:='20000000-0000-0000-0000-000000000042';
i uuid:='50000000-0000-0000-0000-000000000041';k uuid:=gen_random_uuid();s uuid;
begin
 if public.hotel_workspace_directory()->>'count' is distinct from '2' or jsonb_array_length(public.hotel_supplier_catalog(c,p)->'pending')<>1 then raise exception 'directory';end if;
 begin perform public.hotel_supplier_catalog(c,b);raise exception 'foreign read';exception when insufficient_privilege then null;end;
 begin perform public.hotel_supplier_decision(c,p,'qualify',i,k,0,'reason',array[p,b],'ref',current_date+1);raise exception 'foreign target';exception when insufficient_privilege then null;end;
 begin perform public.hotel_supplier_decision(c,p,'qualify',i,k,0,'reason',array[p],null,current_date+1);raise exception 'no evidence';exception when invalid_parameter_value then null;end;
 s:=public.hotel_supplier_decision(c,p,'qualify',i,k,0,'reason',array[p],'ref',current_date+1);
 if s is null or public.hotel_supplier_decision(c,p,'qualify',i,k,0,'reason',array[p],'ref',current_date+1)<>s then raise exception 'idempotency';end if;
 begin perform public.hotel_supplier_decision(c,p,'qualify',i,k,0,'edited',array[p],'ref',current_date+1);raise exception 'conflicting replay';exception when invalid_parameter_value then null;end;
 perform set_config('qa.master',s::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000042"}',true);
do $$ begin
 if jsonb_array_length(public.hotel_supplier_catalog('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000043')->'items')<>0 then raise exception 'sibling leaked';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000044',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000044"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';a uuid:='20000000-0000-0000-0000-000000000043';s uuid:=current_setting('qa.master')::uuid;
begin
 perform public.hotel_supplier_decision(c,p,'rescope',s,gen_random_uuid(),1,'add A2',array[p,a]);
 begin perform public.hotel_supplier_decision(c,p,'suspend',s,gen_random_uuid(),1,'stale');raise exception 'stale';exception when invalid_parameter_value then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000042"}',true);
do $$ declare q jsonb:=public.hotel_supplier_catalog('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000043');
begin
 if q#>>'{items,0,status}' is distinct from 'qualified' or q#>'{items,0,history}'<>'[]'::jsonb or jsonb_array_length(q#>'{items,0,properties}')<>1 then raise exception 'property visibility';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000044',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000044"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';s uuid:=current_setting('qa.master')::uuid;
begin
 perform public.hotel_supplier_decision(c,p,'suspend',s,gen_random_uuid(),2,'review');
 if public.hotel_supplier_catalog(c,p)#>>'{items,0,status}' is distinct from 'suspended' then raise exception 'suspension';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000042"}',true);
do $$ begin
 if jsonb_array_length(public.hotel_supplier_catalog('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000043')->'items')<>0 then raise exception 'suspended visible';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000044',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000044"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';s uuid:=current_setting('qa.master')::uuid;
begin
 begin perform public.hotel_supplier_decision(c,p,'renew',s,gen_random_uuid(),3,'renew',null,'ref',current_date-1);raise exception 'expired';exception when invalid_parameter_value then null;end;
 perform public.hotel_supplier_decision(c,p,'renew',s,gen_random_uuid(),3,'renew',null,'ref',current_date+10);
 if jsonb_array_length(public.hotel_supplier_catalog(c,p)#>'{items,0,history}')<>4 then raise exception 'audit';end if;
end $$;
reset role;
update hotel_private.supplier_master set valid_until=current_date-1 where id=current_setting('qa.master')::uuid;
update public.hotel_company_grants set revoked_at=now() where user_id='00000000-0000-0000-0000-000000000044';
set local role authenticated;
do $$ begin
 if public.hotel_workspace_directory()->>'count' is distinct from '0' then raise exception 'stale access';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000042"}',true);
do $$ begin
 if jsonb_array_length(public.hotel_supplier_catalog('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000043')->'items')<>0 then raise exception 'expired visible';end if;
end $$;
reset role;
rollback;

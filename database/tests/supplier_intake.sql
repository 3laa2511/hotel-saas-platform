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
insert into public.hotel_memberships(company_id,user_id) values
('10000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000041');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values
('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000041','propertyManager');
insert into public.hotel_memberships(company_id,user_id) values('10000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000042');
insert into public.hotel_memberships(company_id,user_id) values('10000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000043');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000043','propertyManager');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000041',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000041"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';k uuid:=gen_random_uuid(); i uuid;
begin
 if has_function_privilege('anon','public.hotel_supplier_intake(uuid,uuid,text,uuid,uuid,text,text,text,text)','EXECUTE')
 or has_table_privilege('authenticated','hotel_private.supplier_intake','SELECT,INSERT,UPDATE,DELETE') then raise exception 'excess privileges';end if;
 begin perform public.hotel_supplier_intake('10000000-0000-0000-0000-000000000042','20000000-0000-0000-0000-000000000042','list');
 raise exception 'foreign hotel visible';exception when insufficient_privilege then null;end;
 i:=(public.hotel_supplier_intake(c,p,'submit',k,null,'  Test   Co  ','Textiles','ops@example.test')->>'id')::uuid;
 if i is null or (public.hotel_supplier_intake(c,p,'submit',k,null,'Test Co','Textiles','ops@example.test')->>'id')::uuid<>i then raise exception 'replay';end if;
 begin perform public.hotel_supplier_intake(c,p,'submit',k,null,'Other Co','Textiles','ops@example.test');raise exception 'changed replay';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_supplier_intake(c,p,'submit',gen_random_uuid(),null,'TEST CO','Office','a');raise exception 'duplicate';exception when unique_violation then null;end;
 begin perform public.hotel_supplier_intake(c,p,'verified',gen_random_uuid(),i,why=>'self');raise exception 'self review';exception when insufficient_privilege then null;end;
 if public.hotel_supplier_intake(c,p,'list')#>>'{items,0,can_review}' is distinct from 'false' then raise exception 'creator review enabled';end if;
 perform set_config('qa.intake',i::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000042"}',true);
do $$
begin
 begin perform public.hotel_supplier_intake('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','list');raise exception 'membership granted access';exception when insufficient_privilege then null;end;
end $$;
reset role;
insert into public.hotel_property_grants(company_id,property_id,user_id,role)
values('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000042','inventoryManager');
set local role authenticated;
do $$
declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';
begin
 if public.hotel_supplier_intake(c,p,'list')#>>'{items,0,can_review}' is distinct from 'false' then raise exception 'inventory review enabled';end if;
 begin perform public.hotel_supplier_intake(c,p,'verified',gen_random_uuid(),current_setting('qa.intake')::uuid,why=>'testing');raise exception 'inventory review';exception when insufficient_privilege then null;end;
 perform public.hotel_supplier_intake(c,p,'submit',gen_random_uuid(),null,'B','Laundry','x');
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000043',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000043"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';
 k uuid:=gen_random_uuid();i uuid:=current_setting('qa.intake')::uuid;j uuid;
begin
 perform public.hotel_supplier_intake(c,p,'verified',k,i,why=>'Independent');
 perform public.hotel_supplier_intake(c,p,'verified',k,i,why=>'Independent');
 begin perform public.hotel_supplier_intake(c,p,'returned',gen_random_uuid(),i,why=>'Stale');raise exception 'overwrite';exception when invalid_parameter_value then null;end;
 select (v->>'id')::uuid into strict j from jsonb_array_elements(public.hotel_supplier_intake(c,p,'list')->'items') v where v->>'business_name'='B' and (v->>'can_review')::boolean;
 perform public.hotel_supplier_intake(c,p,'returned',gen_random_uuid(),j,why=>'Incomplete');
 perform public.hotel_supplier_intake(c,p,'submit',gen_random_uuid(),null,'B','Laundry','New contact');
 if public.hotel_supplier_intake(c,p,'list')->>'count' is distinct from '3' then raise exception 'lost history';end if;
end $$;
reset role;
update public.hotel_property_grants set revoked_at=now() where user_id='00000000-0000-0000-0000-000000000043';
set local role authenticated;
do $$ begin
 begin perform public.hotel_supplier_intake('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','list');raise exception 'revoked scope';exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;

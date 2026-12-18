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

insert into hotel_private.supplier_intake(id,company_id,property_id,request_id,submitted_by,business_name,category,contact,status,review_id,reviewed_by,reviewed_at,review_reason)
values ('50000000-0000-0000-0000-000000000045','10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000043',gen_random_uuid(),'00000000-0000-0000-0000-000000000041','QA Linen','Textiles','contact@example.test','verified',gen_random_uuid(),'00000000-0000-0000-0000-000000000043',now(),'OK');
-- A second independent central governor for commercial approval.
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000043','companyOwner');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000044',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000044"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000041'; p uuid:='20000000-0000-0000-0000-000000000041'; s uuid; req uuid:=gen_random_uuid(); b jsonb;
begin
 if has_function_privilege('anon','public.hotel_supplier_commercial(uuid,uuid,uuid,text,uuid,int,text,jsonb)','execute') or has_table_privilege('authenticated','hotel_private.supplier_commercial_profile','select') or has_function_privilege('authenticated','hotel_private.require_eligible_supplier(uuid,uuid,uuid)','execute') then raise exception 'privilege leak';end if;
 s:=public.hotel_supplier_decision(c,p,'qualify','50000000-0000-0000-0000-000000000041',gen_random_uuid(),0,'qualify',array[p],'ref',current_date+10);
 perform set_config('qa.master',s::text,true);
 if public.hotel_supplier_link_duplicate(c,p,'50000000-0000-0000-0000-000000000045',gen_random_uuid(),'same business after independent check')<>s then raise exception 'link result';end if;
 if jsonb_array_length(public.hotel_supplier_page(c,p,'',0,0)->'pending')<>0 then raise exception 'linked duplicate still pending';end if;
 if jsonb_array_length(public.hotel_supplier_page(c,p,'',0,0)#>'{items,0,properties}')<>1 then raise exception 'link expanded scope';end if;
 if public.hotel_supplier_commercial(c,p,s,'read')->>'eligible'<>'false' then raise exception 'missing profile eligible';end if;
 if public.hotel_supplier_filtered_page(c,p,'',0,0,'unqualified')#>>'{items,0,status}' is distinct from 'unqualified' then raise exception 'missing commercial status';end if;
 if jsonb_array_length(public.hotel_supplier_filtered_page(c,p,'',0,0,'qualified')->'items')<>0 then raise exception 'unqualified in filtered page';end if;

 if has_table_privilege('authenticated','hotel_private.supplier_requirements','select,insert,update,delete') or
 has_function_privilege('anon','public.hotel_supplier_requirements(uuid,uuid,text,uuid,uuid,text,jsonb)','execute') then raise exception 'policy privilege leak';end if;
 b:='{"country":"SA","taxRequired":true,"documents":["contract"]}';
 begin perform public.hotel_supplier_requirements(c,p,'propose',req,null,'invalid',b||'{"documents":["contract","contract"]}');raise exception 'duplicate requirement';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_supplier_requirements(c,'20000000-0000-0000-0000-000000000042','list');raise exception 'foreign scope';exception when insufficient_privilege then null;end;
 perform set_config('qa.rule',public.hotel_supplier_requirements(c,p,'propose',req,null,'company rule',b)->>'id',true);
 if public.hotel_supplier_requirements(c,p,'propose',req,null,'company rule',b)->>'id'<>current_setting('qa.rule') then raise exception 'retry';end if;
 begin perform public.hotel_supplier_requirements(c,p,'propose',req,null,'changed',b);raise exception 'replay mismatch';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_supplier_requirements(c,p,'approve',gen_random_uuid(),current_setting('qa.rule')::uuid,'self');raise exception 'self approval';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000043',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000043"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000041'; p uuid:='20000000-0000-0000-0000-000000000041'; s uuid:=current_setting('qa.master')::uuid;
 k uuid:=gen_random_uuid(); b jsonb; r uuid; x jsonb;
begin

 r:=current_setting('qa.rule')::uuid;
 if public.hotel_supplier_requirements(c,p,'list')#>>'{items,0,can_review}' is distinct from 'true' then raise exception 'reviewer';end if;
 perform public.hotel_supplier_requirements(c,p,'approve',k,r,'verified');
 perform public.hotel_supplier_requirements(c,p,'approve',k,r,'verified');
 begin perform public.hotel_supplier_requirements(c,p,'reject',gen_random_uuid(),r,'stale');raise exception 'stale decision';exception when invalid_parameter_value then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000044',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000044"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000041'; p uuid:='20000000-0000-0000-0000-000000000041'; s uuid:=current_setting('qa.master')::uuid;
 k uuid:=gen_random_uuid(); b jsonb; r uuid; x jsonb;
begin
 b:=jsonb_build_object('registration','CR-001','tax','','address','Test','email','qa@example.test','phone','123','terms','Net 30','currency','SAR','documents',jsonb_build_array(jsonb_build_object('kind','contract','reference','C-1','expires',(current_date+10)::text)));

 r:=current_setting('qa.rule')::uuid;
 b:=b||jsonb_build_object('country','SA','policyId',r,'tax','TAX-TEST');
 for x in select unnest(array[b-'country',b-'policyId',b||'{"tax":""}',b||'{"country":"EG"}',b||jsonb_build_object('policyId',gen_random_uuid()),jsonb_set(b,'{documents,0,kind}','"other"'),jsonb_set(b,'{documents,0,expires}',to_jsonb(current_date-1))])
 loop
  begin perform public.hotel_supplier_commercial(c,p,s,'submit',k,0,'invalid profile',x);raise exception 'bypassed policy';exception when invalid_parameter_value then null;end;
 end loop;
 perform public.hotel_supplier_commercial(c,p,s,'submit',k,0,'commercial submission',b);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000043',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000043"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000041'; p uuid:='20000000-0000-0000-0000-000000000041'; s uuid:=current_setting('qa.master')::uuid;
begin
 if public.hotel_supplier_commercial(c,p,s,'approve',gen_random_uuid(),1,'verified')->>'eligible'<>'true' then raise exception 'approved not eligible';end if;
 begin perform public.hotel_supplier_commercial(c,p,s,'return',gen_random_uuid(),1,'stale');raise exception 'stale decision';exception when invalid_parameter_value then null;end;
 if public.hotel_supplier_commercial(c,'20000000-0000-0000-0000-000000000043',s,'read')->>'eligible'<>'false' then raise exception 'unassigned eligible';end if;
end $$;
reset role;
do $$ begin
 perform hotel_private.require_eligible_supplier('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041',current_setting('qa.master')::uuid);
end $$;
set local role authenticated;
-- End of approved supplier fixture
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000044',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000044"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000041'; p uuid:='20000000-0000-0000-0000-000000000041'; s uuid:=current_setting('qa.master')::uuid;
 k uuid:=gen_random_uuid(); b jsonb; r uuid; x jsonb;
begin

 r:=current_setting('qa.rule')::uuid;
 b:='{"country":"SA","taxRequired":true,"documents":["contract","licence"]}';
 begin perform public.hotel_supplier_requirements(c,p,'propose',k,null,'wrong base',b);raise exception 'blind overwrite';exception when invalid_parameter_value then null;end;
 perform set_config('qa.next',public.hotel_supplier_requirements(c,p,'propose',k,r,'more evidence',b)->>'id',true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000043',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000043"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000041'; p uuid:='20000000-0000-0000-0000-000000000041'; s uuid:=current_setting('qa.master')::uuid;
 k uuid:=gen_random_uuid(); b jsonb; r uuid; x jsonb;
begin

 perform public.hotel_supplier_requirements(c,p,'reject',k,current_setting('qa.next')::uuid,'review again');
 if public.hotel_supplier_commercial(c,p,s,'read')->>'eligible' is distinct from 'true' then raise exception 'rejected policy invalidated approval';end if;
 perform set_config('qa.next',public.hotel_supplier_requirements(c,p,'propose',gen_random_uuid(),current_setting('qa.rule')::uuid,'change approved rule',
 '{"country":"SA","taxRequired":true,"documents":["contract","licence"]}')->>'id',true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000044',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000044"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000041'; p uuid:='20000000-0000-0000-0000-000000000041'; s uuid:=current_setting('qa.master')::uuid;
 k uuid:=gen_random_uuid(); b jsonb; r uuid; x jsonb;
begin

 perform public.hotel_supplier_requirements(c,p,'approve',k,current_setting('qa.next')::uuid,'independent signoff');
 if public.hotel_supplier_commercial(c,p,s,'read')->>'eligible' is distinct from 'false'
 or public.hotel_supplier_filtered_page(c,p,'',0,0,'unqualified')#>>'{items,0,status}' is distinct from 'unqualified' then raise exception 'superseded version eligible';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000041',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000041"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000041'; p uuid:='20000000-0000-0000-0000-000000000041'; s uuid:=current_setting('qa.master')::uuid;
 k uuid:=gen_random_uuid(); b jsonb; r uuid; x jsonb;
begin

 begin perform public.hotel_supplier_requirements(c,p,'list');raise exception 'operator granted policy access';exception when insufficient_privilege then null;end;
 if jsonb_array_length(public.hotel_supplier_page(c,p,'',0,0)->'items')<>0 then raise exception 'stale supplier';end if;
end $$;
reset role;
rollback;

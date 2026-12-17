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

-- Enough records to exercise both queues beyond the former 100-row cutoff.
insert into hotel_private.supplier_intake(id,company_id,property_id,request_id,submitted_by,business_name,category,contact,status,review_id,reviewed_by,reviewed_at,review_reason)
select gen_random_uuid(),company_id,property_id,gen_random_uuid(),submitted_by,'Vendor '||lpad(n::text,3,'0'),
 case when n=1 then 'سجاد 100%' else 'Textiles' end,contact,status,gen_random_uuid(),reviewed_by,now()+n*interval '1 second','OK'
from hotel_private.supplier_intake cross join generate_series(1,202) n where business_name='QA Linen';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000044',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000044"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';
 q jsonb; s uuid; i uuid; first_id uuid;
begin
 if has_function_privilege('anon','public.hotel_supplier_history(uuid,uuid,uuid,int)','execute') or has_function_privilege('anon','public.hotel_supplier_page(uuid,uuid,text,int,int)','execute') then raise exception 'public access';end if;
 for n in 1..101 loop
  q:=public.hotel_supplier_page(c,p,'vendor',0,0);
  i:=(q#>>'{pending,0,id}')::uuid;
  s:=public.hotel_supplier_decision(c,p,'qualify',i,gen_random_uuid(),0,'checked',array[p],'ref',current_date+30);
  if n=1 then first_id:=s;end if;
 end loop;
 q:=public.hotel_supplier_page(c,p,'vendor',0,0);
 if jsonb_array_length(q->'items')<>20 or jsonb_array_length(q->'pending')<>20 or not (q->>'moreItems')::boolean or not (q->>'morePending')::boolean then raise exception 'first page';end if;
 q:=public.hotel_supplier_page(c,p,' VENDOR ',5,5);
 if jsonb_array_length(q->'items')<>1 or jsonb_array_length(q->'pending')<>1 or (q->>'moreItems')::boolean or (q->>'morePending')::boolean
 or q#>>'{items,0,business_name}' is distinct from 'Vendor 001' or q#>>'{pending,0,business_name}' is distinct from 'Vendor 202' then raise exception 'last page';end if;
 q:=public.hotel_supplier_page(c,p,'سجاد 100%',0,0);
 if jsonb_array_length(q->'items')<>1 or jsonb_array_length(q->'pending')<>0 then raise exception 'search';end if;
 if jsonb_array_length(public.hotel_supplier_page(c,p,'%',0,0)->'items')<>1 then raise exception 'wildcard';end if;
 begin perform public.hotel_supplier_page(c,p,'',-1,0);raise exception 'page';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_supplier_page(c,'20000000-0000-0000-0000-000000000042','',0,0);raise exception 'foreign hotel';exception when insufficient_privilege then null;end;
 for n in 1..41 loop
  perform public.hotel_supplier_decision(c,p,'renew',first_id,gen_random_uuid(),n,'checked',null,'ref',current_date+40);
 end loop;
 q:=public.hotel_supplier_history(c,p,first_id,23);
 if q#>>'{history,0,version}' is distinct from '22' or q#>>'{history,19,version}' is distinct from '3' then raise exception 'history cursor';end if;
 q:=public.hotel_supplier_history(c,p,first_id,3);
 if jsonb_array_length(q->'history')<>2 or q#>>'{history,1,operation}' is distinct from 'qualify' then raise exception 'history tail';end if;
 perform set_config('qa.first',first_id::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000042"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000043';q jsonb;
begin
 q:=public.hotel_supplier_page(c,p,'vendor',0,0);
 if q->'items'<>'[]'::jsonb or q->'pending'<>'[]'::jsonb or (q->>'moreItems')::boolean or (q->>'morePending')::boolean then raise exception 'sibling leak';end if;
 begin perform public.hotel_supplier_history(c,p,current_setting('qa.first')::uuid,3);raise exception 'history leak';exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;

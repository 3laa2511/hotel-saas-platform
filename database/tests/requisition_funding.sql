-- Run after requisition_drafts.sql on disposable CI PostgreSQL only.
begin;
insert into auth.users(id,email,email_confirmed_at)
select ('00000000-0000-4000-8000-00000000320'||n)::uuid,'pi03-fund-'||n||'@example.test',now() from generate_series(1,4) n;
insert into auth.sessions(id,user_id)
select ('30000000-0000-4000-8000-00000000320'||n)::uuid,('00000000-0000-4000-8000-00000000320'||n)::uuid from generate_series(1,4) n;
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-4000-8000-000000003201','pi03-fund-a','PI03 A'),('10000000-0000-4000-8000-000000003202','pi03-fund-b','PI03 B');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-4000-8000-000000003201','10000000-0000-4000-8000-000000003201','A','A','SAR','Asia/Riyadh'),
('20000000-0000-4000-8000-000000003202','10000000-0000-4000-8000-000000003202','B','B','SAR','Asia/Riyadh');
insert into public.hotel_departments(id,company_id,property_id,code,name) values
('40000000-0000-4000-8000-000000003201','10000000-0000-4000-8000-000000003201','20000000-0000-4000-8000-000000003201','housekeeping','HK'),
('40000000-0000-4000-8000-000000003202','10000000-0000-4000-8000-000000003201','20000000-0000-4000-8000-000000003201','maintenance','Maintenance'),
('40000000-0000-4000-8000-000000003203','10000000-0000-4000-8000-000000003202','20000000-0000-4000-8000-000000003202','housekeeping','HK B');
insert into public.hotel_memberships(company_id,user_id)
select '10000000-0000-4000-8000-000000003201',('00000000-0000-4000-8000-00000000320'||n)::uuid from generate_series(1,4) n;
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role)
select '10000000-0000-4000-8000-000000003201','20000000-0000-4000-8000-000000003201','40000000-0000-4000-8000-000000003201',('00000000-0000-4000-8000-00000000320'||n)::uuid,'housekeeping' from generate_series(1,2) n;

insert into hotel_private.stock_categories values ('10000000-0000-4000-8000-000000003201','60000000-0000-4000-8000-000000003204','SOAP','صابون','Soap');
insert into hotel_private.stock_units values ('10000000-0000-4000-8000-000000003201','60000000-0000-4000-8000-000000003203','PC','قطعة','Piece','count');
insert into hotel_private.stock_items(company_id,id,sku,name_ar,name_en,category_id,base_unit_id,dimension,tracking) values
('10000000-0000-4000-8000-000000003201','60000000-0000-4000-8000-000000003202','S-100','صابون يد','Hand soap','60000000-0000-4000-8000-000000003204','60000000-0000-4000-8000-000000003203','count','none');
insert into hotel_private.stock_item_units values ('10000000-0000-4000-8000-000000003201','60000000-0000-4000-8000-000000003202','60000000-0000-4000-8000-000000003203','count',1);

insert into public.hotel_company_grants(company_id,user_id,role)
select '10000000-0000-4000-8000-000000003201',('00000000-0000-4000-8000-00000000320'||n)::uuid,'companyOwner' from generate_series(3,4) n;
insert into public.hotel_company_grants(company_id,user_id,role) values('10000000-0000-4000-8000-000000003201','00000000-0000-4000-8000-000000003203','financeDirector');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003201',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003201"}',true);
do $$
declare c uuid:='10000000-0000-4000-8000-000000003201'; p uuid:='20000000-0000-4000-8000-000000003201'; d uuid:='40000000-0000-4000-8000-000000003201';
 k uuid:=gen_random_uuid(); proposal uuid; center uuid; r jsonb; b jsonb; x jsonb;
begin

 if has_function_privilege('anon','public.hotel_requisition_funding(text,uuid,uuid,uuid,uuid,uuid,int,text,jsonb)','execute')
 or has_table_privilege('authenticated','hotel_private.requisition_funding_events','select,insert,update,delete') then raise exception 'excess privilege';end if;
 if public.hotel_requisition_funding('scopes')->'scopes'<>'[]'::jsonb then raise exception 'staff finance access';end if;
 begin perform public.hotel_requisition_funding('register',c,p,d);raise exception 'staff read';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003203',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003203"}',true);
do $$
declare c uuid:='10000000-0000-4000-8000-000000003201'; p uuid:='20000000-0000-4000-8000-000000003201'; d uuid:='40000000-0000-4000-8000-000000003201';
 k uuid:=gen_random_uuid(); proposal uuid; center uuid; r jsonb; b jsonb; x jsonb;
begin

 if jsonb_array_length(public.hotel_requisition_funding('scopes')->'scopes')<>2 then raise exception 'finance discovery';end if;
 r:=public.hotel_requisition_funding('register',c,p,d);
 if jsonb_array_length(r->'reviewers')<>2 then raise exception 'reviewers';end if;
 begin perform public.hotel_requisition_funding('register',c,'20000000-0000-4000-8000-000000003202',d);raise exception 'mixed scope';exception when insufficient_privilege then null;end;
 b:=jsonb_build_object('name','Linen','currency','SAR','validFrom',current_date-1,'validUntil',current_date+30,'ceilingMinor',900,'perRequestMinor',400,'reviewerId','00000000-0000-4000-8000-000000003202');
 perform set_config('qa.funding',b::text,true);
 for x in select unnest(array[b||'{"currency":"USD"}',b||'{"reviewerId":"00000000-0000-4000-8000-000000003203"}',
  b||'{"committedMinor":1}',b||'{"perRequestMinor":901}',b||'{"ceilingMinor":25.1}',b||jsonb_build_object('validUntil',current_date-1)])
 loop
  begin perform public.hotel_requisition_funding('propose',c,p,d,k,null,0,'test',x);raise exception 'invalid funding';exception when invalid_parameter_value then null;end;
 end loop;
 proposal:=(public.hotel_requisition_funding('propose',c,p,d,k,null,0,'requested',b)->>'id')::uuid;
 perform set_config('qa.proposal',proposal::text,true);
 if (public.hotel_requisition_funding('propose',c,p,d,k,null,0,'requested',b)->>'id')::uuid<>proposal then raise exception 'replay';end if;
 begin perform public.hotel_requisition_funding('propose',c,p,d,k,null,0,'changed',b);raise exception 'changed replay';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_requisition_funding('approve',c,p,d,gen_random_uuid(),proposal,null,'self');raise exception 'self approval';exception when insufficient_privilege then null;end;
 if public.hotel_requisition_funding('register',c,p,d)->'centers'<>'[]'::jsonb then raise exception 'funds before approval';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003204',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003204"}',true);
do $$
declare c uuid:='10000000-0000-4000-8000-000000003201'; p uuid:='20000000-0000-4000-8000-000000003201'; d uuid:='40000000-0000-4000-8000-000000003201';
 k uuid:=gen_random_uuid(); proposal uuid; center uuid; r jsonb; b jsonb; x jsonb;
begin

 proposal:=current_setting('qa.proposal')::uuid;
 if public.hotel_requisition_funding('register',c,p,d)#>>'{proposals,0,can_review}' is distinct from 'true' then raise exception 'no owner';end if;
 perform public.hotel_requisition_funding('approve',c,p,d,k,proposal,null,'authorized');
 perform public.hotel_requisition_funding('approve',c,p,d,k,proposal,null,'authorized');
 begin perform public.hotel_requisition_funding('reject',c,p,d,gen_random_uuid(),proposal,null,'changed');raise exception 'second decision';exception when invalid_parameter_value then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003201',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003201"}',true);
do $$
declare c uuid:='10000000-0000-4000-8000-000000003201'; p uuid:='20000000-0000-4000-8000-000000003201'; d uuid:='40000000-0000-4000-8000-000000003201';
 k uuid:=gen_random_uuid(); proposal uuid; center uuid; r jsonb; b jsonb; x jsonb;
begin

 center:=(public.hotel_requisition_review('options',c,p,d)#>>'{centers,0,id}')::uuid;
 perform set_config('qa.center',center::text,true);
 b:='{"priority":"normal","deliveryLocation":"Store","justification":"Restock","lines":[{"itemId":"60000000-0000-4000-8000-000000003202","unitId":"60000000-0000-4000-8000-000000003203","quantity":2,"estimatedUnitCostMinor":100}]}';
 b:=b||jsonb_build_object('requiredBy',current_date+5,'costCenterId',center);
 proposal:=(public.hotel_requisition_draft('create',c,p,d,k,null,null,b)->>'id')::uuid;
 perform public.hotel_requisition_review('submit',c,p,d,gen_random_uuid(),proposal,1);
 perform set_config('qa.request',proposal::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003202',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003202"}',true);
do $$
declare c uuid:='10000000-0000-4000-8000-000000003201'; p uuid:='20000000-0000-4000-8000-000000003201'; d uuid:='40000000-0000-4000-8000-000000003201';
 k uuid:=gen_random_uuid(); proposal uuid; center uuid; r jsonb; b jsonb; x jsonb;
begin

 perform public.hotel_requisition_review('approve',c,p,d,k,current_setting('qa.request')::uuid,2,'reviewed');
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003203',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003203"}',true);
do $$
declare c uuid:='10000000-0000-4000-8000-000000003201'; p uuid:='20000000-0000-4000-8000-000000003201'; d uuid:='40000000-0000-4000-8000-000000003201';
 k uuid:=gen_random_uuid(); proposal uuid; center uuid; r jsonb; b jsonb; x jsonb;
begin

 center:=current_setting('qa.center')::uuid;b:=current_setting('qa.funding')::jsonb;
 begin perform public.hotel_requisition_funding('propose',c,p,d,k,null,0,'duplicate',b||'{"name":" linen "}');raise exception 'duplicate';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_requisition_funding('propose',c,p,d,k,center,1,'lower',b||'{"ceilingMinor":180,"perRequestMinor":150}');raise exception 'lost reservation';exception when invalid_parameter_value then null;end;
 perform set_config('qa.edit',public.hotel_requisition_funding('propose',c,p,d,k,center,1,'expand',b||'{"ceilingMinor":1200}')->>'id',true);
 begin perform public.hotel_requisition_funding('suspend',c,p,d,gen_random_uuid(),center,1,'concurrent');raise exception 'competing proposal';exception when invalid_parameter_value then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003204',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003204"}',true);
do $$
declare c uuid:='10000000-0000-4000-8000-000000003201'; p uuid:='20000000-0000-4000-8000-000000003201'; d uuid:='40000000-0000-4000-8000-000000003201';
 k uuid:=gen_random_uuid(); proposal uuid; center uuid; r jsonb; b jsonb; x jsonb;
begin

 perform public.hotel_requisition_funding('approve',c,p,d,k,current_setting('qa.edit')::uuid,null,'expanded');
 r:=public.hotel_requisition_funding('register',c,p,d);
 if r#>>'{centers,0,committed_minor}' is distinct from '200' or r#>>'{centers,0,policy_version}' is distinct from '2'
 or r#>>'{centers,0,ceiling_minor}' is distinct from '1200' then raise exception 'lost commitment';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003203',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003203"}',true);
do $$
declare c uuid:='10000000-0000-4000-8000-000000003201'; p uuid:='20000000-0000-4000-8000-000000003201'; d uuid:='40000000-0000-4000-8000-000000003201';
 k uuid:=gen_random_uuid(); proposal uuid; center uuid; r jsonb; b jsonb; x jsonb;
begin

 center:=current_setting('qa.center')::uuid;
 begin perform public.hotel_requisition_funding('suspend',c,p,d,k,center,1,'stale');raise exception 'stale suspension';exception when invalid_parameter_value then null;end;
 perform set_config('qa.pause',public.hotel_requisition_funding('suspend',c,p,d,k,center,2,'review status')->>'id',true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003204',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003204"}',true);
do $$
declare c uuid:='10000000-0000-4000-8000-000000003201'; p uuid:='20000000-0000-4000-8000-000000003201'; d uuid:='40000000-0000-4000-8000-000000003201';
 k uuid:=gen_random_uuid(); proposal uuid; center uuid; r jsonb; b jsonb; x jsonb;
begin

 perform public.hotel_requisition_funding('reject',c,p,d,k,current_setting('qa.pause')::uuid,null,'needs context');
 if public.hotel_requisition_funding('register',c,p,d)#>>'{centers,0,suspended}'<>'false' then raise exception 'rejected suspension';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003203',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003203"}',true);
do $$
declare c uuid:='10000000-0000-4000-8000-000000003201'; p uuid:='20000000-0000-4000-8000-000000003201'; d uuid:='40000000-0000-4000-8000-000000003201';
 k uuid:=gen_random_uuid(); proposal uuid; center uuid; r jsonb; b jsonb; x jsonb;
begin

 perform set_config('qa.pause',public.hotel_requisition_funding('suspend',c,p,d,k,current_setting('qa.center')::uuid,2,'confirmed hold')->>'id',true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003204',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003204"}',true);
do $$
declare c uuid:='10000000-0000-4000-8000-000000003201'; p uuid:='20000000-0000-4000-8000-000000003201'; d uuid:='40000000-0000-4000-8000-000000003201';
 k uuid:=gen_random_uuid(); proposal uuid; center uuid; r jsonb; b jsonb; x jsonb;
begin

 perform public.hotel_requisition_funding('approve',c,p,d,k,current_setting('qa.pause')::uuid,null,'apply hold');
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003201',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003201"}',true);
do $$
declare c uuid:='10000000-0000-4000-8000-000000003201'; p uuid:='20000000-0000-4000-8000-000000003201'; d uuid:='40000000-0000-4000-8000-000000003201';
 k uuid:=gen_random_uuid(); proposal uuid; center uuid; r jsonb; b jsonb; x jsonb;
begin

 if public.hotel_requisition_review('options',c,p,d)->'centers'<>'[]'::jsonb then raise exception 'suspended available';end if;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.requisition_funding_events where company_id='10000000-0000-4000-8000-000000003201')<>8
 or (select committed_minor from hotel_private.requisition_allocations where cost_center_id=current_setting('qa.center')::uuid) is distinct from 200
 then raise exception 'audit or balance mismatch'; end if;
end $$;
rollback;

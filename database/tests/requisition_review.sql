-- Run after requisition_drafts.sql on disposable CI PostgreSQL only.
begin;
insert into auth.users(id,email,email_confirmed_at)
select ('00000000-0000-4000-8000-00000000310'||n)::uuid,'pi03-review-'||n||'@example.test',now() from generate_series(1,2) n;
insert into auth.sessions(id,user_id)
select ('30000000-0000-4000-8000-00000000310'||n)::uuid,('00000000-0000-4000-8000-00000000310'||n)::uuid from generate_series(1,2) n;
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-4000-8000-000000003101','pi03-review-a','PI03 A'),('10000000-0000-4000-8000-000000003102','pi03-review-b','PI03 B');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-4000-8000-000000003101','10000000-0000-4000-8000-000000003101','A','A','SAR','Asia/Riyadh'),
('20000000-0000-4000-8000-000000003102','10000000-0000-4000-8000-000000003102','B','B','SAR','Asia/Riyadh');
insert into public.hotel_departments(id,company_id,property_id,code,name) values
('40000000-0000-4000-8000-000000003101','10000000-0000-4000-8000-000000003101','20000000-0000-4000-8000-000000003101','housekeeping','HK'),
('40000000-0000-4000-8000-000000003102','10000000-0000-4000-8000-000000003101','20000000-0000-4000-8000-000000003101','maintenance','Maintenance'),
('40000000-0000-4000-8000-000000003103','10000000-0000-4000-8000-000000003102','20000000-0000-4000-8000-000000003102','housekeeping','HK B');
insert into public.hotel_memberships(company_id,user_id)
select '10000000-0000-4000-8000-000000003101',('00000000-0000-4000-8000-00000000310'||n)::uuid from generate_series(1,2) n;
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role)
select '10000000-0000-4000-8000-000000003101','20000000-0000-4000-8000-000000003101','40000000-0000-4000-8000-000000003101',('00000000-0000-4000-8000-00000000310'||n)::uuid,'housekeeping' from generate_series(1,2) n;

insert into hotel_private.stock_categories values ('10000000-0000-4000-8000-000000003101','60000000-0000-4000-8000-000000003104','SOAP','صابون','Soap');
insert into hotel_private.stock_units values ('10000000-0000-4000-8000-000000003101','60000000-0000-4000-8000-000000003103','PC','قطعة','Piece','count');
insert into hotel_private.stock_items(company_id,id,sku,name_ar,name_en,category_id,base_unit_id,dimension,tracking) values
('10000000-0000-4000-8000-000000003101','60000000-0000-4000-8000-000000003102','S-100','صابون يد','Hand soap','60000000-0000-4000-8000-000000003104','60000000-0000-4000-8000-000000003103','count','none');
insert into hotel_private.stock_item_units values ('10000000-0000-4000-8000-000000003101','60000000-0000-4000-8000-000000003102','60000000-0000-4000-8000-000000003103','count',1);
insert into hotel_private.requisition_allocations values ('10000000-0000-4000-8000-000000003101','20000000-0000-4000-8000-000000003101','40000000-0000-4000-8000-000000003101','60000000-0000-4000-8000-000000003101','Housekeeping supplies','SAR',current_date-1,current_date+90,1,
 '00000000-0000-4000-8000-000000003102','00000000-0000-4000-8000-000000003101','00000000-0000-4000-8000-000000003102',now(),null,300,250,0);
set local role authenticated;
do $$
declare c uuid:='10000000-0000-4000-8000-000000003101'; p uuid:='20000000-0000-4000-8000-000000003101'; d uuid:='40000000-0000-4000-8000-000000003101'; k uuid:=gen_random_uuid(); i uuid; v jsonb:='{"costCenterId":"60000000-0000-4000-8000-000000003101","requiredBy":"2099-01-01","priority":"normal","deliveryLocation":"Store","justification":"Test supplies","lines":[{"itemId":"60000000-0000-4000-8000-000000003102","unitId":"60000000-0000-4000-8000-000000003103","quantity":2,"estimatedUnitCostMinor":100}]}'; result jsonb;
 j uuid; bad jsonb; opt jsonb;
begin

perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003101',true);
perform set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003101"}',true);

 if has_function_privilege('anon','public.hotel_requisition_review(text,uuid,uuid,uuid,uuid,uuid,int,text)','EXECUTE')
 or has_table_privilege('authenticated','hotel_private.requisition_allocations','SELECT,INSERT,UPDATE,DELETE') then raise exception 'excess privileges';end if;
 v:=v||jsonb_build_object('requiredBy',current_date+10);
 opt:=public.hotel_requisition_review('options',c,p,d);
 if opt#>>'{catalog,0,sku}' is distinct from 'S-100' or jsonb_array_length(opt->'centers')<>1 then raise exception 'catalog mismatch';end if;
 begin perform public.hotel_requisition_review('options',c,p,'40000000-0000-4000-8000-000000003102');raise exception 'foreign scope';exception when insufficient_privilege then null;end;
 for bad in select unnest(array[v||jsonb_build_object('costCenterId',gen_random_uuid()), v||jsonb_build_object('requiredBy',current_date+91),
  jsonb_set(v,'{lines,0,unitId}',to_jsonb(gen_random_uuid())),jsonb_set(v,'{lines,0,estimatedUnitCostMinor}','0'),jsonb_set(v,'{lines,0,estimatedUnitCostMinor}','126')])
 loop
  i:=(public.hotel_requisition_draft('create',c,p,d,gen_random_uuid(),null,null,bad)->>'id')::uuid;
  begin perform public.hotel_requisition_review('submit',c,p,d,gen_random_uuid(),i,1);raise exception 'invalid submission';exception when invalid_parameter_value then null;end;
 end loop;
 i:=(public.hotel_requisition_draft('create',c,p,d,gen_random_uuid(),null,null,v)->>'id')::uuid;
 j:=(public.hotel_requisition_draft('create',c,p,d,gen_random_uuid(),null,null,v)->>'id')::uuid;
 perform public.hotel_requisition_review('submit',c,p,d,k,i,1);
 perform public.hotel_requisition_review('submit',c,p,d,k,i,1);
 perform public.hotel_requisition_review('submit',c,p,d,gen_random_uuid(),j,1);
 begin perform public.hotel_requisition_review('approve',c,p,d,gen_random_uuid(),i,2,'self');raise exception 'self review';exception when insufficient_privilege then null;end;
 begin perform public.hotel_requisition_draft('edit',c,p,d,gen_random_uuid(),i,2,v);raise exception 'edit pending';exception when invalid_parameter_value then null;end;
 if jsonb_array_length(public.hotel_requisition_review('options',c,p,d)->'queue')<>0 then raise exception 'queue leak';end if;
 perform public.hotel_requisition_review('withdraw',c,p,d,gen_random_uuid(),j,2,'revise');
 perform public.hotel_requisition_review('submit',c,p,d,gen_random_uuid(),j,3);

perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003102',true);
perform set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003102"}',true);

 if jsonb_array_length(public.hotel_requisition_review('options',c,p,d)->'queue')<>2 then raise exception 'missing work';end if;
 begin perform public.hotel_requisition_review('approve',c,p,d,gen_random_uuid(),i,1,'stale');raise exception 'stale approval';exception when invalid_parameter_value then null;end;
 perform public.hotel_requisition_review('return',c,p,d,gen_random_uuid(),j,4,'check quantity');

perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003101',true);
perform set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003101"}',true);

 perform public.hotel_requisition_review('submit',c,p,d,gen_random_uuid(),j,5);
 if public.hotel_requisition_draft('history',c,p,d,null,j)#>>'{history,1,snapshot,reason}' is distinct from 'check quantity' then raise exception 'missing reason';end if;

perform set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003102',true);
perform set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003102"}',true);

end $$;
reset role;
update public.hotel_department_grants set revoked_at=clock_timestamp() where user_id='00000000-0000-4000-8000-000000003101';
set local role authenticated;
do $$
declare c uuid:='10000000-0000-4000-8000-000000003101';p uuid:='20000000-0000-4000-8000-000000003101';d uuid:='40000000-0000-4000-8000-000000003101'; i uuid;
begin
 select (l->>'id')::uuid into strict i from jsonb_array_elements(public.hotel_requisition_review('options',c,p,d)->'queue') l where l->>'version'='2';
 begin perform public.hotel_requisition_review('approve',c,p,d,gen_random_uuid(),i,2,'requester revoked');raise exception 'revoked user approved';exception when insufficient_privilege then null;end;
end $$;
reset role;
update public.hotel_department_grants set revoked_at=null where user_id='00000000-0000-4000-8000-000000003101';
set local role authenticated;
do $$
declare c uuid:='10000000-0000-4000-8000-000000003101';p uuid:='20000000-0000-4000-8000-000000003101';d uuid:='40000000-0000-4000-8000-000000003101';
 q jsonb; i uuid; j uuid; k uuid; result jsonb;
begin
 q:=public.hotel_requisition_review('options',c,p,d)->'queue';
 select (l->>'id')::uuid into strict i from jsonb_array_elements(q) l where l->>'version'='2';
 select (l->>'id')::uuid into strict j from jsonb_array_elements(q) l where l->>'version'='6';
 k:=gen_random_uuid();
 result:=public.hotel_requisition_review('approve',c,p,d,k,i,2,'within policy');
 if result<>public.hotel_requisition_review('approve',c,p,d,k,i,2,'within policy') then raise exception 'retry';end if;
 begin perform public.hotel_requisition_review('approve',c,p,d,k,i,2,'changed');raise exception 'changed replay';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_requisition_review('approve',c,p,d,gen_random_uuid(),j,6,'over budget');raise exception 'overspent';exception when invalid_parameter_value then null;end;
 perform public.hotel_requisition_review('reject',c,p,d,gen_random_uuid(),j,6,'budget insufficient');
end $$;
reset role;
do $$ begin
 if has_table_privilege('authenticated','hotel_private.requisition_commitment_lines','SELECT,INSERT,UPDATE,DELETE')
 or (select sum(quantity*estimated_unit_minor) from hotel_private.requisition_commitment_lines where company_id='10000000-0000-4000-8000-000000003101') is distinct from 200
 or (select committed_minor from hotel_private.requisition_allocations where company_id='10000000-0000-4000-8000-000000003101') is distinct from 200
 or (select sum(reserved_minor) from hotel_private.purchase_requisitions where company_id='10000000-0000-4000-8000-000000003101')<>200
 then raise exception 'wrong budget reservation';end if;
end $$;
rollback;

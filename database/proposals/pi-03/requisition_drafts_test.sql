-- Run after requisition_drafts.sql on disposable CI PostgreSQL only.
begin;
insert into auth.users(id,email,email_confirmed_at)
select ('00000000-0000-4000-8000-00000000300'||n)::uuid,'pi03-'||n||'@example.test',now() from generate_series(1,2) n;
insert into auth.sessions(id,user_id)
select ('30000000-0000-4000-8000-00000000300'||n)::uuid,('00000000-0000-4000-8000-00000000300'||n)::uuid from generate_series(1,2) n;
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-4000-8000-000000003001','pi03-a','PI03 A'),('10000000-0000-4000-8000-000000003002','pi03-b','PI03 B');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-4000-8000-000000003001','10000000-0000-4000-8000-000000003001','A','A','SAR','Asia/Riyadh'),
('20000000-0000-4000-8000-000000003002','10000000-0000-4000-8000-000000003002','B','B','SAR','Asia/Riyadh');
insert into public.hotel_departments(id,company_id,property_id,code,name) values
('40000000-0000-4000-8000-000000003001','10000000-0000-4000-8000-000000003001','20000000-0000-4000-8000-000000003001','housekeeping','HK'),
('40000000-0000-4000-8000-000000003002','10000000-0000-4000-8000-000000003001','20000000-0000-4000-8000-000000003001','maintenance','Maintenance'),
('40000000-0000-4000-8000-000000003003','10000000-0000-4000-8000-000000003002','20000000-0000-4000-8000-000000003002','housekeeping','HK B');
insert into public.hotel_memberships(company_id,user_id)
select '10000000-0000-4000-8000-000000003001',('00000000-0000-4000-8000-00000000300'||n)::uuid from generate_series(1,2) n;
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role)
select '10000000-0000-4000-8000-000000003001','20000000-0000-4000-8000-000000003001','40000000-0000-4000-8000-000000003001',('00000000-0000-4000-8000-00000000300'||n)::uuid,'housekeeping' from generate_series(1,2) n;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003001',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003001"}',true);
do $$
declare c uuid:='10000000-0000-4000-8000-000000003001'; p uuid:='20000000-0000-4000-8000-000000003001'; d uuid:='40000000-0000-4000-8000-000000003001'; k uuid:=gen_random_uuid(); i uuid; v jsonb:='{"costCenterId":"60000000-0000-4000-8000-000000003001","requiredBy":"2099-01-01","priority":"normal","deliveryLocation":"Store","justification":"Test supplies","lines":[{"itemId":"60000000-0000-4000-8000-000000003002","unitId":"60000000-0000-4000-8000-000000003003","quantity":2,"estimatedUnitCostMinor":100}]}'; result jsonb;
begin
 if has_function_privilege('anon','public.hotel_requisition_draft(text,uuid,uuid,uuid,uuid,uuid,int,jsonb)','EXECUTE') or has_table_privilege('authenticated','hotel_private.purchase_requisitions','SELECT,INSERT,UPDATE,DELETE') then raise exception 'excess privileges';end if;
 if jsonb_array_length(public.hotel_requisition_draft('scopes')->'scopes')<>1 then raise exception 'scope discovery';end if;
 begin perform public.hotel_requisition_draft('list',c,p,'40000000-0000-4000-8000-000000003002');raise exception 'foreign department';exception when insufficient_privilege then null;end;
 begin perform public.hotel_requisition_draft('list','10000000-0000-4000-8000-000000003002','20000000-0000-4000-8000-000000003002','40000000-0000-4000-8000-000000003003');raise exception 'foreign company';exception when insufficient_privilege then null;end;
 result:=public.hotel_requisition_draft('create',c,p,d,k,body=>v);
 i:=(result->>'id')::uuid;
 if i is null or public.hotel_requisition_draft('create',c,p,d,k,body=>v) is distinct from result then raise exception 'replay failed';end if;
 begin perform public.hotel_requisition_draft('create',c,p,d,k,body=>jsonb_set(v,'{priority}','"urgent"'));raise exception 'changed replay accepted';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_requisition_draft('create',c,p,d,gen_random_uuid(),body=>jsonb_set(v,'{lines,0,quantity}','0'));raise exception 'invalid quantity accepted';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_requisition_draft('approve',c,p,d,gen_random_uuid(),i,1);raise exception 'approval bypass';exception when invalid_parameter_value then null;end;
 perform public.hotel_requisition_draft('edit',c,p,d,gen_random_uuid(),i,1,jsonb_set(v,'{priority}','"high"'));
 begin perform public.hotel_requisition_draft('cancel',c,p,d,gen_random_uuid(),i,1,'"stale"');raise exception 'stale write';exception when invalid_parameter_value then null;end;
 perform set_config('qa.requisition',i::text,true);
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003002',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003002"}',true);
do $$
declare c uuid:='10000000-0000-4000-8000-000000003001'; p uuid:='20000000-0000-4000-8000-000000003001'; d uuid:='40000000-0000-4000-8000-000000003001'; i uuid:=current_setting('qa.requisition')::uuid;
begin
 if jsonb_array_length(public.hotel_requisition_draft('list',c,p,d)->'items')<>0 then raise exception 'other requester visible';end if;
 begin perform public.hotel_requisition_draft('history',c,p,d,item=>i);raise exception 'other requester history';exception when insufficient_privilege then null;end;
 begin perform public.hotel_requisition_draft('cancel',c,p,d,gen_random_uuid(),i,2,'"other"');raise exception 'other requester update';exception when insufficient_privilege then null;end;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003001',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003001"}',true);
do $$
declare c uuid:='10000000-0000-4000-8000-000000003001'; p uuid:='20000000-0000-4000-8000-000000003001'; d uuid:='40000000-0000-4000-8000-000000003001'; i uuid:=current_setting('qa.requisition')::uuid;
begin
 perform public.hotel_requisition_draft('cancel',c,p,d,gen_random_uuid(),i,2,'"No longer needed"');
 if jsonb_array_length(public.hotel_requisition_draft('history',c,p,d,item=>i)->'history')<>3 then raise exception 'history lost';end if;
end $$;
reset role;
update public.hotel_department_grants set revoked_at=now() where user_id='00000000-0000-4000-8000-000000003001';
set local role authenticated;
do $$ begin
 begin perform public.hotel_requisition_draft('list','10000000-0000-4000-8000-000000003001','20000000-0000-4000-8000-000000003001','40000000-0000-4000-8000-000000003001');raise exception 'revocation bypass';exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;

-- Run after requisition_drafts.sql on disposable CI PostgreSQL only.
begin;
insert into auth.users(id,email,email_confirmed_at)
select ('00000000-0000-4000-8000-00000000330'||n)::uuid,'pi03-disp-'||n||'@example.test',now() from generate_series(1,2) n;
insert into auth.sessions(id,user_id)
select ('30000000-0000-4000-8000-00000000330'||n)::uuid,('00000000-0000-4000-8000-00000000330'||n)::uuid from generate_series(1,2) n;
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-4000-8000-000000003301','pi03-disp-a','PI03 A'),('10000000-0000-4000-8000-000000003302','pi03-disp-b','PI03 B');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-4000-8000-000000003301','10000000-0000-4000-8000-000000003301','A','A','SAR','Asia/Riyadh'),
('20000000-0000-4000-8000-000000003302','10000000-0000-4000-8000-000000003302','B','B','SAR','Asia/Riyadh');
insert into public.hotel_departments(id,company_id,property_id,code,name) values
('40000000-0000-4000-8000-000000003301','10000000-0000-4000-8000-000000003301','20000000-0000-4000-8000-000000003301','housekeeping','HK'),
('40000000-0000-4000-8000-000000003302','10000000-0000-4000-8000-000000003301','20000000-0000-4000-8000-000000003301','maintenance','Maintenance'),
('40000000-0000-4000-8000-000000003303','10000000-0000-4000-8000-000000003302','20000000-0000-4000-8000-000000003302','housekeeping','HK B');
insert into public.hotel_memberships(company_id,user_id)
select '10000000-0000-4000-8000-000000003301',('00000000-0000-4000-8000-00000000330'||n)::uuid from generate_series(1,2) n;
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role)
select '10000000-0000-4000-8000-000000003301','20000000-0000-4000-8000-000000003301','40000000-0000-4000-8000-000000003301',('00000000-0000-4000-8000-00000000330'||n)::uuid,'housekeeping' from generate_series(1,2) n;

insert into hotel_private.stock_categories values ('10000000-0000-4000-8000-000000003301','60000000-0000-4000-8000-000000003304','SOAP','صابون','Soap');
insert into hotel_private.stock_units values ('10000000-0000-4000-8000-000000003301','60000000-0000-4000-8000-000000003303','PC','قطعة','Piece','count');
insert into hotel_private.stock_items(company_id,id,sku,name_ar,name_en,category_id,base_unit_id,dimension,tracking) values
('10000000-0000-4000-8000-000000003301','60000000-0000-4000-8000-000000003302','S-100','صابون يد','Hand soap','60000000-0000-4000-8000-000000003304','60000000-0000-4000-8000-000000003303','count','none');
insert into hotel_private.stock_item_units values ('10000000-0000-4000-8000-000000003301','60000000-0000-4000-8000-000000003302','60000000-0000-4000-8000-000000003303','count',1);
insert into hotel_private.requisition_allocations values ('10000000-0000-4000-8000-000000003301','20000000-0000-4000-8000-000000003301','40000000-0000-4000-8000-000000003301','60000000-0000-4000-8000-000000003301','Housekeeping supplies','SAR',current_date-1,current_date+90,1,
 '00000000-0000-4000-8000-000000003302','00000000-0000-4000-8000-000000003301','00000000-0000-4000-8000-000000003302',now(),null,600,250,0);

insert into public.hotel_property_grants(company_id,property_id,user_id,role)
values('10000000-0000-4000-8000-000000003301','20000000-0000-4000-8000-000000003301','00000000-0000-4000-8000-000000003302','inventoryManager');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003301',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003301"}',true);
do $$
declare c uuid:='10000000-0000-4000-8000-000000003301'; p uuid:='20000000-0000-4000-8000-000000003301'; d uuid:='40000000-0000-4000-8000-000000003301';
 i uuid; j uuid; k uuid:=gen_random_uuid(); b jsonb;
begin

 if has_function_privilege('anon','public.hotel_sourcing_inbox(uuid,uuid)','execute') then raise exception 'anon inbox';end if;
 begin perform public.hotel_sourcing_inbox(c,p);raise exception 'staff inbox';exception when insufficient_privilege then null;end;
 b:='{"priority":"normal","deliveryLocation":"Store","justification":"Restock","lines":[{"itemId":"60000000-0000-4000-8000-000000003302","unitId":"60000000-0000-4000-8000-000000003303","quantity":2,"estimatedUnitCostMinor":100}]}';
 b:=b||jsonb_build_object('requiredBy',current_date+2,'costCenterId','60000000-0000-4000-8000-000000003301');
 for n in 1..2 loop
  i:=(public.hotel_requisition_draft('create',c,p,d,gen_random_uuid(),null,null,b)->>'id')::uuid;
  perform public.hotel_requisition_review('submit',c,p,d,gen_random_uuid(),i,1);
  perform set_config('qa.req'||n,i::text,true);
  begin perform public.hotel_requisition_review('handoff',c,p,d,k,i,2,'early');raise exception 'unapproved';exception when invalid_parameter_value then null;end;
 end loop;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003302',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003302"}',true);
do $$
declare c uuid:='10000000-0000-4000-8000-000000003301'; p uuid:='20000000-0000-4000-8000-000000003301'; d uuid:='40000000-0000-4000-8000-000000003301';
 i uuid; j uuid; k uuid:=gen_random_uuid(); b jsonb;
begin

 if has_function_privilege('anon','public.hotel_requisition_notices(uuid,uuid,uuid,uuid,integer)','execute')
 or has_function_privilege('authenticated','hotel_private.requisition_notice_candidates(uuid,uuid,uuid,uuid,text,date)','execute')
 or has_table_privilege('authenticated','hotel_private.requisition_notice_reads','insert') then raise exception 'notice grants';end if;
 b:=public.hotel_requisition_notices(c,p,d);
 if jsonb_array_length(b->'items')<>2 or b#>>'{items,0,operation}' is distinct from 'submit' then raise exception 'reviewer notices';end if;
 begin perform public.hotel_requisition_notices(c,p,'40000000-0000-4000-8000-000000003302');raise exception 'foreign department';exception when insufficient_privilege then null;end;
 begin perform public.hotel_requisition_notices(c,'20000000-0000-4000-8000-000000003302',d);raise exception 'foreign property';exception when insufficient_privilege then null;end;
 for n in 1..2 loop
  i:=current_setting('qa.req'||n)::uuid;
  perform public.hotel_requisition_review('approve',c,p,d,gen_random_uuid(),i,2,'allowed');
 end loop;
 begin perform public.hotel_requisition_review('handoff',c,p,d,k,i,3,'other');raise exception 'other handoff';exception when insufficient_privilege then null;end;
end $$;
-- End of approved requisitions
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003301',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003301"}',true);
do $$
declare c uuid:='10000000-0000-4000-8000-000000003301'; p uuid:='20000000-0000-4000-8000-000000003301'; d uuid:='40000000-0000-4000-8000-000000003301';
 i uuid; j uuid; k uuid:=gen_random_uuid(); b jsonb;
begin

 i:=current_setting('qa.req1')::uuid;
 j:=current_setting('qa.req2')::uuid;
 b:=public.hotel_requisition_notices(c,p,d);
 if jsonb_array_length(b->'items')<>2 or b#>>'{items,0,reason}' is distinct from 'allowed' then raise exception 'missing approval';end if;
 begin perform public.hotel_requisition_notices(c,p,d,i,2);raise exception 'own submission read';exception when insufficient_privilege then null;end;
 begin perform public.hotel_requisition_notices(c,p,d,i);raise exception 'partial read id';exception when invalid_parameter_value then null;end;
 b:=public.hotel_requisition_notices(c,p,d,i,3);
 if jsonb_array_length(b->'items')<>1 or b#>>'{items,0,item_id}' is distinct from j::text
 or b is distinct from public.hotel_requisition_notices(c,p,d,i,3) then raise exception 'read retry';end if;
 perform public.hotel_requisition_review('requestRelease',c,p,d,k,i,3,'cancel');
 perform public.hotel_requisition_review('requestRelease',c,p,d,k,i,3,'cancel');
 begin perform public.hotel_requisition_review('approveRelease',c,p,d,gen_random_uuid(),i,4,'self');raise exception 'self release';exception when insufficient_privilege then null;end;
 begin perform public.hotel_requisition_review('handoff',c,p,d,gen_random_uuid(),i,4,'during release');raise exception 'competing outgoing';exception when invalid_parameter_value then null;end;
 perform public.hotel_requisition_review('requestRelease',c,p,d,gen_random_uuid(),j,3,'check');
end $$;
reset role;
do $$ begin
 if (select committed_minor from hotel_private.requisition_allocations where company_id='10000000-0000-4000-8000-000000003301') is distinct from 400 then raise exception 'released early';end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003302',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003302"}',true);
do $$
declare c uuid:='10000000-0000-4000-8000-000000003301'; p uuid:='20000000-0000-4000-8000-000000003301'; d uuid:='40000000-0000-4000-8000-000000003301';
 i uuid; j uuid; k uuid:=gen_random_uuid(); b jsonb;
begin

 if jsonb_array_length(public.hotel_requisition_review('options',c,p,d)->'releases')<>2 then raise exception 'queue';end if;
 i:=current_setting('qa.req1')::uuid;
 b:=public.hotel_requisition_notices(c,p,d);
 if jsonb_array_length(b->'items')<>2 or b#>>'{items,0,operation}' is distinct from 'requestRelease' then raise exception 'stale or missing notice';end if;
 begin perform public.hotel_requisition_notices(c,p,d,i,3);raise exception 'read other decision';exception when insufficient_privilege then null;end;
 perform public.hotel_requisition_notices(c,p,d,i,4);
 if jsonb_array_length(public.hotel_requisition_review('options',c,p,d)->'releases')<>2 then raise exception 'read changed approval queue';end if;
 perform public.hotel_requisition_review('approveRelease',c,p,d,k,i,4,'independent release');
 perform public.hotel_requisition_review('approveRelease',c,p,d,k,i,4,'independent release');
 begin perform public.hotel_requisition_review('approveRelease',c,p,d,gen_random_uuid(),i,4,'again');raise exception 'double release';exception when invalid_parameter_value then null;end;
 perform public.hotel_requisition_review('denyRelease',c,p,d,gen_random_uuid(),current_setting('qa.req2')::uuid,4,'still needed');
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003301',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003301"}',true);
do $$
declare c uuid:='10000000-0000-4000-8000-000000003301'; p uuid:='20000000-0000-4000-8000-000000003301'; d uuid:='40000000-0000-4000-8000-000000003301';
 i uuid; j uuid; k uuid:=gen_random_uuid(); b jsonb;
begin

 i:=current_setting('qa.req2')::uuid;
 b:=public.hotel_requisition_notices(c,p,d);
 if jsonb_array_length(b->'items')<>3 or not (b->'items' @> '[{"operation":"approveRelease"},{"operation":"denyRelease"}]') then raise exception 'decision notices';end if;
 if public.hotel_requisition_draft('history' ,c,p,d,null,i)#>>'{history,0,snapshot,reason}' is distinct from 'still needed' then raise exception 'decision history';end if;
 perform public.hotel_requisition_review('handoff',c,p,d,k,i,5,'send internally');
 perform public.hotel_requisition_review('handoff',c,p,d,k,i,5,'send internally');
 begin perform public.hotel_requisition_review('requestRelease',c,p,d,gen_random_uuid(),i,6,'too late');raise exception 'release after handoff';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_requisition_review('handoff',c,p,d,gen_random_uuid(),current_setting('qa.req1')::uuid,5,'cancelled');raise exception 'cancelled routed';exception when invalid_parameter_value then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003302',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003302"}',true);
do $$
declare c uuid:='10000000-0000-4000-8000-000000003301'; p uuid:='20000000-0000-4000-8000-000000003301'; d uuid:='40000000-0000-4000-8000-000000003301';
 i uuid; j uuid; k uuid:=gen_random_uuid(); b jsonb;
begin

 if jsonb_array_length(public.hotel_requisition_notices(c,p,d)->'items')<>0 then raise exception 'resolved tasks visible';end if;
 begin perform public.hotel_requisition_notices(c,p,d,current_setting('qa.req2')::uuid,4);raise exception 'late read';exception when insufficient_privilege then null;end;
 b:=public.hotel_sourcing_inbox(c,p);
 if jsonb_array_length(b->'items')<>1 or b#>>'{items,0,lines,0,sku}' is distinct from 'S-100'
 or b#>>'{items,0,reserved_minor}' is distinct from '200' then raise exception 'handoff mismatch';end if;
 begin perform public.hotel_sourcing_inbox(c,'20000000-0000-4000-8000-000000003302');raise exception 'foreign hotel';exception when insufficient_privilege then null;end;
end $$;
reset role;
do $$ begin
 if (select committed_minor from hotel_private.requisition_allocations where company_id='10000000-0000-4000-8000-000000003301') is distinct from 200
 or (select count(*) from hotel_private.purchase_requisition_events where company_id='10000000-0000-4000-8000-000000003301' and operation='approveRelease')<>1
 then raise exception 'wrong amount';end if;
end $$;
do $$ begin
 if (select count(*) from hotel_private.requisition_notice_reads where company_id='10000000-0000-4000-8000-000000003301')<>2 then raise exception 'duplicate reads';end if;
end $$;
update public.hotel_department_grants set revoked_at=clock_timestamp() where company_id='10000000-0000-4000-8000-000000003301' and user_id='00000000-0000-4000-8000-000000003302';
set local role authenticated;
do $$ begin
 perform public.hotel_requisition_notices('10000000-0000-4000-8000-000000003301','20000000-0000-4000-8000-000000003301','40000000-0000-4000-8000-000000003301');
 raise exception 'revoked reader';
exception when insufficient_privilege then null;end $$;
rollback;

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
insert into public.hotel_memberships(company_id,user_id) values('10000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000043');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000043','propertyManager');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000041',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000041"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';d uuid:='40000000-0000-0000-0000-000000000041';k uuid:=gen_random_uuid();i uuid;begin
 i:=public.hotel_hr_requisition_submit(c,p,d,k,'Reception',2,'Coverage');
 if public.hotel_hr_requisition_submit(c,p,d,k,'Reception',2,'Coverage')<>i then raise exception 'requisition replay';end if;
 begin perform public.hotel_hr_requisition_decide(c,p,i,gen_random_uuid(),'approved','Self');raise exception 'self approval';exception when insufficient_privilege then null;end;
 begin perform public.hotel_hr_candidate_add(c,p,i,gen_random_uuid(),'Candidate','candidate@example.test',true);raise exception 'candidate before approval';exception when invalid_parameter_value then null;end;
 perform set_config('hotel_test.requisition',i::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000043',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000043"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';i uuid:=current_setting('hotel_test.requisition')::uuid;k uuid:=gen_random_uuid();a uuid;j uuid;start_at timestamptz:=now()+interval '1 day';q jsonb;begin
 if public.hotel_hr_requisition_decide(c,p,i,k,'approved','Need coverage')<>i or public.hotel_hr_requisition_decide(c,p,i,k,'approved','Need coverage')<>i then raise exception 'approval replay';end if;
 begin perform public.hotel_hr_candidate_add(c,p,i,gen_random_uuid(),'Candidate','candidate@example.test',false);raise exception 'consent missing';exception when invalid_parameter_value then null;end;
 a:=public.hotel_hr_candidate_add(c,p,i,gen_random_uuid(),'Candidate','candidate@example.test',true);
 j:=public.hotel_hr_interview_schedule(c,p,a,gen_random_uuid(),start_at,30);
 begin perform public.hotel_hr_interview_schedule(c,p,a,gen_random_uuid(),start_at+interval '10 minutes',30);raise exception 'interview overlap accepted';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_hr_interview_decide(c,p,j,gen_random_uuid(),'completed','Too early','proceed');raise exception 'future completion';exception when invalid_parameter_value then null;end;
 perform public.hotel_hr_interview_decide(c,p,j,gen_random_uuid(),'cancelled','Candidate unavailable',null);
 q:=public.hotel_hr_recruitment_register(c,p);
 if q->'requisitions'->0->>'status'<>'approved' or q->'interviews'->0->>'status'<>'cancelled' or jsonb_array_length(q->'candidates')<>1 then raise exception 'register mismatch';end if;
 begin perform public.hotel_hr_recruitment_register('10000000-0000-0000-0000-000000000042','20000000-0000-0000-0000-000000000042');raise exception 'foreign scope exposed';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000042"}',true);
do $$ begin
 begin perform public.hotel_hr_recruitment_register('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041');raise exception 'candidate details exposed';exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;

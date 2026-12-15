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
insert into hotel_private.hr_requisitions(id,company_id,property_id,department_id,request_id,title,positions,reason,created_by,status,decision_request,decided_by,decided_at,decision_reason) values('90000000-0000-0000-0000-000000000041','10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','40000000-0000-0000-0000-000000000041',gen_random_uuid(),'Reception',1,'Coverage','00000000-0000-0000-0000-000000000041','approved',gen_random_uuid(),'00000000-0000-0000-0000-000000000043',now(),'Approved');
insert into hotel_private.hr_candidates(id,company_id,property_id,requisition_id,request_id,name,email,consent_at,created_by) values('90000000-0000-0000-0000-000000000042','10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','90000000-0000-0000-0000-000000000041',gen_random_uuid(),'Candidate','candidate@example.test',now(),'00000000-0000-0000-0000-000000000041');
insert into hotel_private.hr_interviews(company_id,property_id,candidate_id,request_id,scheduled_at,duration_minutes,created_by,status,decision_request,decided_by,decided_at,feedback,recommendation) values('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','90000000-0000-0000-0000-000000000042',gen_random_uuid(),now()-interval '1 day',30,'00000000-0000-0000-0000-000000000041','completed',gen_random_uuid(),'00000000-0000-0000-0000-000000000041',now(),'Interview passed','proceed');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000041',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000041"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';a uuid:='90000000-0000-0000-0000-000000000042';k uuid:=gen_random_uuid();q jsonb;begin
 perform public.hotel_hr_interview_schedule(c,p,a,gen_random_uuid(),now()+interval '1 day',30);
 perform public.hotel_hr_offer_create(c,p,a,gen_random_uuid(),current_date+10,now()+interval '2 days','Confidential terms');
 if public.hotel_hr_candidate_withdraw(c,p,a,k,'Verified withdrawal')<>a or public.hotel_hr_candidate_withdraw(c,p,a,k,'Verified withdrawal')<>a then raise exception 'withdrawal replay';end if;
 q:=public.hotel_hr_recruitment_register(c,p);
 if q->'candidates'->0->>'email' is not null or q::text like '%candidate@example.test%' or q->'candidates'->0->>'withdrawn_at' is null then raise exception 'withdrawn contact exposed';end if;
 if not exists(select 1 from jsonb_array_elements(q->'interviews') x where x->>'status'='cancelled') then raise exception 'interview not cancelled';end if;
 if public.hotel_hr_offer_register(c,p)->'items'->0->>'status'<>'withdrawn' or public.hotel_hr_offer_register(c,p)::text like '%Confidential terms%' then raise exception 'offer not withdrawn/restricted';end if;
 begin perform public.hotel_hr_interview_schedule(c,p,a,gen_random_uuid(),now()+interval '2 days',30);raise exception 'new interview accepted';exception when insufficient_privilege then null;end;
 begin perform public.hotel_hr_offer_create(c,p,a,gen_random_uuid(),current_date+10,now()+interval '2 days','New');raise exception 'new offer accepted';exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;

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
insert into public.hotel_memberships(company_id,user_id) values('10000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000042');
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','40000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000042','frontDesk');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000041',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000041"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';w uuid:='00000000-0000-0000-0000-000000000042';req uuid:=gen_random_uuid();q jsonb;begin
 q:=public.hotel_workforce_job_profile(c,p,w,false);
 if (q->>'version')::int<>0 or not (q->>'canEdit')::boolean then raise exception 'empty profile';end if;
 if public.hotel_record_workforce_job_title(c,p,w,req,0,'Receptionist','initial','Initial appointment')<>w or public.hotel_record_workforce_job_title(c,p,w,req,0,'Receptionist','initial','Initial appointment')<>w then raise exception 'replay failed';end if;
 begin perform public.hotel_record_workforce_job_title(c,p,w,req,0,'Different','initial','Changed');raise exception 'changed replay accepted';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_record_workforce_job_title(c,p,w,gen_random_uuid(),0,'Stale','initial','Stale');raise exception 'stale accepted';exception when invalid_parameter_value then null;end;
 perform public.hotel_record_workforce_job_title(c,p,w,gen_random_uuid(),1,'Front Office Supervisor','promotion','Approved personnel title only');
 q:=public.hotel_workforce_job_profile(c,p,w,false);
 if (q->>'version')::int<>2 or q->'items'->0->>'title'<>'Front Office Supervisor' or q->'items'->0->>'reason'<>'Approved personnel title only' then raise exception 'history incorrect';end if;
 begin perform public.hotel_workforce_job_profile('10000000-0000-0000-0000-000000000042','20000000-0000-0000-0000-000000000042',w,false);raise exception 'foreign read';exception when insufficient_privilege then null;end;
 begin perform public.hotel_record_workforce_job_title(c,p,auth.uid(),gen_random_uuid(),0,'Self','initial','Self');raise exception 'self edit';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000042"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';q jsonb;begin
 q:=public.hotel_workforce_job_profile(c,p,null,true);
 if (q->>'version')::int<>2 or (q->>'canEdit')::boolean or q->'items'->0->>'reason' is not null or q->'items'->0->>'actor_id' is not null then raise exception 'self profile privacy';end if;
 begin perform public.hotel_workforce_job_profile(c,p,auth.uid(),false);raise exception 'manager profile exposed';exception when insufficient_privilege then null;end;
 begin perform public.hotel_record_workforce_job_title(c,p,auth.uid(),gen_random_uuid(),2,'Manager','promotion','Self');raise exception 'employee edit';exception when insufficient_privilege then null;end;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.workforce_job_title_events)<>2 then raise exception 'event history changed';end if;
 if (select count(*) from public.hotel_department_grants where user_id='00000000-0000-0000-0000-000000000042' and role='frontDesk' and revoked_at is null)<>1 or (select count(*) from public.hotel_department_grants where user_id='00000000-0000-0000-0000-000000000042')<>1 then raise exception 'job title changed access';end if;
end $$;
rollback;

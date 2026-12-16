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
insert into public.hotel_memberships(company_id,user_id) values('10000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000043');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041','00000000-0000-0000-0000-000000000043','propertyManager');
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000041',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000041"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';w uuid:='00000000-0000-0000-0000-000000000042';k uuid:=gen_random_uuid();i uuid;begin
 perform public.hotel_record_workforce_job_title(c,p,w,gen_random_uuid(),0,'Receptionist','initial','Appointment');
 begin perform public.hotel_record_workforce_job_title(c,p,w,gen_random_uuid(),1,'Supervisor','promotion','Bypass');raise exception 'direct promotion bypass';exception when invalid_parameter_value then null;end;
 i:=public.hotel_submit_workforce_promotion(c,p,w,k,1,'Supervisor','Performance');
 if public.hotel_submit_workforce_promotion(c,p,w,k,1,'Supervisor','Performance')<>i then raise exception 'submit replay';end if;
 begin perform public.hotel_submit_workforce_promotion(c,p,w,k,1,'Different','Performance');raise exception 'changed replay';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_submit_workforce_promotion(c,p,w,gen_random_uuid(),1,'Other','Duplicate');raise exception 'duplicate pending';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_decide_workforce_promotion(c,p,i,gen_random_uuid(),'approved','Self review');raise exception 'self review';exception when insufficient_privilege then null;end;
 if (public.hotel_workforce_job_profile(c,p,w,false)->>'version')::int<>1 then raise exception 'proposal changed title';end if;
 perform set_config('hotel_test.promotion_id',i::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000042',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000042"}',true);
do $$ begin
 begin perform public.hotel_workforce_promotion_register('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041',auth.uid());raise exception 'employee saw private proposal';exception when insufficient_privilege then null;end;
 begin perform public.hotel_decide_workforce_promotion('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041',current_setting('hotel_test.promotion_id')::uuid,gen_random_uuid(),'approved','Self');raise exception 'employee approved';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000043',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000043"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';w uuid:='00000000-0000-0000-0000-000000000042';i uuid:=current_setting('hotel_test.promotion_id')::uuid;k uuid:=gen_random_uuid();q jsonb;begin
 begin perform public.hotel_decide_workforce_promotion('10000000-0000-0000-0000-000000000042','20000000-0000-0000-0000-000000000042',i,k,'approved','Foreign');raise exception 'foreign approval';exception when insufficient_privilege then null;end;
 if public.hotel_decide_workforce_promotion(c,p,i,k,'approved','Independent review')<>i or public.hotel_decide_workforce_promotion(c,p,i,k,'approved','Independent review')<>i then raise exception 'decision replay';end if;
 begin perform public.hotel_decide_workforce_promotion(c,p,i,k,'rejected','Changed');raise exception 'changed decision';exception when invalid_parameter_value then null;end;
 q:=public.hotel_workforce_job_profile(c,p,w,false);
 if (q->>'version')::int<>2 or q->'items'->0->>'title'<>'Supervisor' then raise exception 'approved title absent';end if;
 i:=public.hotel_submit_workforce_promotion(c,p,w,gen_random_uuid(),2,'Lead','Future');
 perform public.hotel_record_workforce_job_title(c,p,w,gen_random_uuid(),2,'Supervisor II','titleChange','Correction');
 perform set_config('hotel_test.stale_promotion',i::text,true);
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000041',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000041"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000041';p uuid:='20000000-0000-0000-0000-000000000041';w uuid:='00000000-0000-0000-0000-000000000042';i uuid:=current_setting('hotel_test.stale_promotion')::uuid;begin
 begin perform public.hotel_decide_workforce_promotion(c,p,i,gen_random_uuid(),'approved','Stale');raise exception 'stale approved';exception when invalid_parameter_value then null;end;
 perform public.hotel_decide_workforce_promotion(c,p,i,gen_random_uuid(),'rejected','Title changed');
 if (public.hotel_workforce_job_profile(c,p,w,false)->>'version')::int<>3 then raise exception 'rejection changed title';end if;
 if jsonb_array_length(public.hotel_workforce_promotion_register(c,p,w)->'items')<>2 then raise exception 'missing history';end if;
end $$;
reset role;
do $$ begin
 if (select count(*) from hotel_private.workforce_job_title_events where kind='promotion')<>1 then raise exception 'duplicate or bypassed promotion';end if;
 if (select count(*) from public.hotel_department_grants where user_id='00000000-0000-0000-0000-000000000042' and role='frontDesk' and revoked_at is null)<>1 or (select count(*) from public.hotel_department_grants where user_id='00000000-0000-0000-0000-000000000042')<>1 then raise exception 'promotion changed grants';end if;
end $$;
rollback;

-- Fixture dates are relative to the hotel's business calendar. No real guest data.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000501'),('00000000-0000-0000-0000-000000000502');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000501'),('30000000-0000-0000-0000-000000000502','00000000-0000-0000-0000-000000000502');
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-0000-0000-000000000501','shift-change-alpha','Alpha'),('10000000-0000-0000-0000-000000000502','shift-change-beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000501','10000000-0000-0000-0000-000000000501','A1','Alpha','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000502','10000000-0000-0000-0000-000000000502','B1','Beta','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000501'),('10000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000502');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values ('10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000501','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000502','internalAuditor');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
('40000000-0000-0000-0000-000000000501','10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','STD','Standard',2),
('40000000-0000-0000-0000-000000000502','10000000-0000-0000-0000-000000000502','20000000-0000-0000-0000-000000000502','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
('50000000-0000-0000-0000-000000000501','10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','40000000-0000-0000-0000-000000000501','101',2,'active'),
('50000000-0000-0000-0000-000000000502','10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','40000000-0000-0000-0000-000000000501','102',2,'outOfOrder'),
('50000000-0000-0000-0000-000000000503','10000000-0000-0000-0000-000000000502','20000000-0000-0000-0000-000000000502','40000000-0000-0000-0000-000000000502','101',2,'active');
insert into auth.users(id,email,email_confirmed_at) values
('00000000-0000-0000-0000-000000000503','customer1@example.test',now()),
('00000000-0000-0000-0000-000000000504','customer2@example.test',now()),
('00000000-0000-0000-0000-000000000505','unverified@example.test',null);
insert into auth.sessions(id,user_id) values
('30000000-0000-0000-0000-000000000503','00000000-0000-0000-0000-000000000503'),
('30000000-0000-0000-0000-000000000504','00000000-0000-0000-0000-000000000504'),
('30000000-0000-0000-0000-000000000505','00000000-0000-0000-0000-000000000505');
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
('60000000-0000-0000-0000-000000000501','10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','40000000-0000-0000-0000-000000000501','Standard','SAR',10000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000502'),
('60000000-0000-0000-0000-000000000502','10000000-0000-0000-0000-000000000502','20000000-0000-0000-0000-000000000502','40000000-0000-0000-0000-000000000502','Foreign','SAR',5000,1500,current_date-1,current_date+100,1,14,'00000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000502');
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
('50000000-0000-0000-0000-000000000504','10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','40000000-0000-0000-0000-000000000501','104',2);
insert into public.hotel_company_grants(company_id,user_id,role) values ('10000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000502','financeDirector');

insert into auth.users(id) values ('00000000-0000-0000-0000-000000000506'),('00000000-0000-0000-0000-000000000507');
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000506','00000000-0000-0000-0000-000000000506'),('30000000-0000-0000-0000-000000000507','00000000-0000-0000-0000-000000000507');
insert into public.hotel_memberships(company_id,user_id) values ('10000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000506'),('10000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000507');
insert into public.hotel_departments(id,company_id,property_id,code,name) values ('70000000-0000-0000-0000-000000000501','10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','housekeeping','Housekeeping');
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values
('10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','70000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000506','housekeeping'),
('10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','70000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000507','housekeepingManager');

insert into public.hotel_limited_grants(company_id,property_id,user_id,role,subject_id) values ('10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501','00000000-0000-0000-0000-000000000506','maintenance','00000000-0000-0000-0000-000000000506');




insert into auth.users(id,email,email_confirmed_at) values ('00000000-0000-0000-0000-000000000508','scanner@example.test',now());
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000508','00000000-0000-0000-0000-000000000508');
insert into hotel_private.hr_file_scanners(user_id,enabled) values ('00000000-0000-0000-0000-000000000508',true);
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000501',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000501"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';w uuid:='00000000-0000-0000-0000-000000000506';d uuid;f uuid;k uuid:=gen_random_uuid();begin
 d:=public.hotel_hr_document_create(c,p,w,gen_random_uuid(),'Contract','contract',current_date,null);
 f:=public.hotel_hr_file_reserve(c,p,d,k,8,repeat('a',64));
 if public.hotel_hr_file_reserve(c,p,d,k,8,repeat('a',64))<>f then raise exception 'reserve replay';end if;
 perform set_config('hotel_test.doc',d::text,true);perform set_config('hotel_test.file',f::text,true);
 update storage.buckets set public=true where id='hotel-hr-private-v1';if found then raise exception 'staff made bucket public';end if;
 delete from storage.buckets where id='hotel-hr-private-v1';if found then raise exception 'staff removed bucket';end if;
 perform set_config('hotel_test.storage_operation','object.sign_upload_url',true);
 begin insert into storage.objects(bucket_id,name,metadata) values('hotel-hr-private-v1',f::text||'.pdf','{"size":8}');raise exception 'signed upload accepted';exception when insufficient_privilege then null;end;
 perform set_config('hotel_test.storage_operation','object.upload',true);
 insert into storage.objects(bucket_id,name,metadata) values('hotel-hr-private-v1',f::text||'.pdf','{"size":8}');
 perform public.hotel_hr_file_queue(c,p,f);
 perform set_config('hotel_test.storage_operation','object.get_authenticated',true);
 if exists(select 1 from storage.objects where bucket_id='hotel-hr-private-v1') then raise exception 'unscanned object exposed';end if;
 begin perform public.hotel_hr_file_claim();raise exception 'manager scanner escalation';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000508',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000508"}',true);
do $$ declare q jsonb;f uuid:=current_setting('hotel_test.file')::uuid;begin
 q:=public.hotel_hr_file_claim();
 if (q->>'id')::uuid<>f or not exists(select 1 from storage.objects where bucket_id='hotel-hr-private-v1' and name=f::text||'.pdf') then raise exception 'scanner claim unavailable';end if;
 if not public.hotel_hr_file_finish(f,(q->>'claimId')::uuid,'clean',repeat('a',64),8,'fixture engine') then raise exception 'finish failed';end if;
 if exists(select 1 from storage.objects where bucket_id='hotel-hr-private-v1') then raise exception 'scanner can read after lease';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000501',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000501"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';f uuid:=current_setting('hotel_test.file')::uuid;begin
 if public.hotel_hr_file_download(c,p,f)->>'sha256'<>repeat('a',64) or not exists(select 1 from storage.objects where bucket_id='hotel-hr-private-v1') then raise exception 'clean manager download missing';end if;
 perform set_config('hotel_test.storage_operation','object.sign',true);
 if exists(select 1 from storage.objects where bucket_id='hotel-hr-private-v1') then raise exception 'signed download exposed';end if;
 perform set_config('hotel_test.storage_operation','object.get_authenticated',true);
 update storage.objects set metadata='{"size":9}' where bucket_id='hotel-hr-private-v1';if found then raise exception 'clean object mutable';end if;
 perform public.hotel_hr_document_change(c,p,current_setting('hotel_test.doc')::uuid,gen_random_uuid(),1,'share','Worker access');
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000506',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000506"}',true);
do $$ begin
 if not exists(select 1 from storage.objects where bucket_id='hotel-hr-private-v1') then raise exception 'shared file missing';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000507',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000507"}',true);
do $$ begin
 if exists(select 1 from storage.objects where bucket_id='hotel-hr-private-v1') then raise exception 'foreign employee file leaked';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000501',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000501"}',true);
do $$ begin
 perform public.hotel_hr_document_change('10000000-0000-0000-0000-000000000501','20000000-0000-0000-0000-000000000501',current_setting('hotel_test.doc')::uuid,gen_random_uuid(),2,'unshare','Revoke access');
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000506',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000506"}',true);
do $$ begin
 if exists(select 1 from storage.objects where bucket_id='hotel-hr-private-v1') then raise exception 'unshare ignored';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000501',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000501"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';w uuid:='00000000-0000-0000-0000-000000000506';d uuid;f uuid;begin
 d:=public.hotel_hr_document_create(c,p,w,gen_random_uuid(),'Second document','other',current_date,null);
 f:=public.hotel_hr_file_reserve(c,p,d,gen_random_uuid(),8,repeat('b',64));
 if public.hotel_hr_file_upload(c,p,f)->>'sha256'<>repeat('b',64) then raise exception 'upload grant missing';end if;
 begin perform public.hotel_hr_file_upload('10000000-0000-0000-0000-000000000502','20000000-0000-0000-0000-000000000502',f);raise exception 'foreign upload scope accepted';exception when insufficient_privilege then null;end;
 if public.hotel_hr_file_scanner_ready() then raise exception 'staff scanner ready';end if;
 perform set_config('hotel_test.file2',f::text,true);
 perform set_config('hotel_test.storage_operation','object.upload',true);
 insert into storage.objects(bucket_id,name,metadata) values('hotel-hr-private-v1',f::text||'.pdf','{"size":8}');
 perform public.hotel_hr_file_queue(c,p,f);
 begin perform public.hotel_hr_file_finish(f,gen_random_uuid(),'clean',repeat('b',64),8,'forged');raise exception 'staff scan finish accepted';exception when insufficient_privilege then null;end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000508',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000508"}',true);
do $$ declare q jsonb;f uuid:=current_setting('hotel_test.file2')::uuid;begin
 if not public.hotel_hr_file_scanner_ready() then raise exception 'scanner readiness failed';end if;
 q:=public.hotel_hr_file_claim();
 if (q->>'id')::uuid<>f then raise exception 'wrong scan claim';end if;
 perform public.hotel_hr_file_finish(f,(q->>'claimId')::uuid,'clean',repeat('c',64),8,'fixture engine');
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000501',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000501"}',true);
do $$ declare c uuid:='10000000-0000-0000-0000-000000000501';p uuid:='20000000-0000-0000-0000-000000000501';f uuid:=current_setting('hotel_test.file2')::uuid;begin
 perform set_config('hotel_test.storage_operation','object.get_authenticated',true);
 if exists(select 1 from storage.objects where name=f::text||'.pdf') then raise exception 'digest mismatch released';end if;
 if not exists(select 1 from jsonb_array_elements(public.hotel_hr_file_register(c,p,false)->'items') x where x->>'id'=f::text and x->>'status'='rejected') then raise exception 'mismatch not recorded';end if;
end $$;
reset role;
do $$ begin
 if not exists(select 1 from hotel_private.hr_file_access_events where file_id=current_setting('hotel_test.file')::uuid and actor_id='00000000-0000-0000-0000-000000000501') then raise exception 'download authorization audit missing';end if;
end $$;
reset role;
set local role anon;
do $$ begin
 if exists(select 1 from storage.objects where bucket_id='hotel-hr-private-v1') then raise exception 'anonymous file leaked';end if;
end $$;
reset role;
rollback;

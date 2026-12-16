-- Execute as staging database owner ONLY, in the dedicated hotel QA project.
-- Uses existing confirmed synthetic identities and session rows; never generates an Auth token,
-- never inserts managed Auth or Storage rows. Transaction rolls back all test writes.
begin;
do $$
declare c uuid;pr uuid;f uuid;fp uuid;m uuid;w uuid;ms uuid;ws uuid;
begin
 select a.id,b.id into strict c,pr from public.hotel_companies a join public.hotel_properties b on b.company_id=a.id where a.slug='qa-a-6b741f76174b' and b.code='QA-A1';
 select a.id,b.id into strict f,fp from public.hotel_companies a join public.hotel_properties b on b.company_id=a.id where a.slug='qa-b-6b741f76174b' and b.code='QA-B1';
 select g.user_id,s.id into strict m,ms from public.hotel_property_grants g join auth.users u on u.id=g.user_id cross join lateral(select id from auth.sessions where user_id=u.id order by id limit 1)s where g.company_id=c and g.property_id=pr and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) and u.email like '%@example.test' and u.email_confirmed_at is not null;
 select g.user_id,s.id into w,ws from public.hotel_department_grants g join auth.users u on u.id=g.user_id cross join lateral(select id from auth.sessions where user_id=u.id order by id limit 1)s where g.company_id=c and g.property_id=pr and g.role in ('frontDesk','housekeeping','foodBeverageStaff','guestRelations') and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) and u.email like '%@example.test' and u.email_confirmed_at is not null and g.user_id<>m order by g.user_id limit 1;
 if w is null or ws is null then raise exception 'synthetic fixture missing';end if;
 perform set_config('hotel_test.c',c::text,true);perform set_config('hotel_test.p',pr::text,true);perform set_config('hotel_test.fc',f::text,true);perform set_config('hotel_test.fp',fp::text,true);perform set_config('hotel_test.w',w::text,true);perform set_config('hotel_test.ws',ws::text,true);
 perform set_config('request.jwt.claim.sub',m::text,true);perform set_config('request.jwt.claims',jsonb_build_object('sub',m,'session_id',ms,'role','authenticated','is_anonymous',false)::text,true);
end $$;
set local role authenticated;
do $$
declare c uuid:=current_setting('hotel_test.c')::uuid;p uuid:=current_setting('hotel_test.p')::uuid;w uuid:=current_setting('hotel_test.w')::uuid;f uuid:=current_setting('hotel_test.fc')::uuid;fp uuid:=current_setting('hotel_test.fp')::uuid;d uuid;attachment uuid;profile jsonb;
begin
 if public.hotel_current_session_exists() is distinct from true then raise exception 'synthetic manager session row not accepted';end if;
 profile:=public.hotel_workforce_job_profile(c,p,w,false);
 if profile->>'workerId'<>w::text or profile->>'managerView'<>'true' then raise exception 'manager profile mismatch';end if;
 perform public.hotel_workforce_supervisor_catalog(c,p);perform public.hotel_workforce_property_transfer_catalog(c,p);perform public.hotel_workforce_promotion_register(c,p,w);
 begin perform public.hotel_workforce_job_profile(f,fp,w,false);raise exception 'foreign profile leaked';exception when insufficient_privilege then null;end;
 begin perform public.hotel_workforce_supervisor_catalog(f,fp);raise exception 'foreign supervisor catalog leaked';exception when insufficient_privilege then null;end;
 if public.hotel_hr_file_scanner_ready() then raise exception 'manager has scanner role';end if;
 d:=public.hotel_hr_document_create(c,p,w,gen_random_uuid(),'Synthetic rollback-only HR acceptance','other',current_date,null);
 attachment:=public.hotel_hr_file_reserve(c,p,d,gen_random_uuid(),16,repeat('a',64));
 begin perform public.hotel_hr_file_download(c,p,attachment);raise exception 'reserved file downloaded';exception when insufficient_privilege or invalid_parameter_value then null;end;
 begin perform public.hotel_hr_file_queue(c,p,attachment);raise exception 'missing object queued';exception when invalid_parameter_value then null;end;
 perform set_config('hotel_test.attachment',attachment::text,true);
end $$;
select set_config('request.jwt.claim.sub',current_setting('hotel_test.w'),true) is not null as worker_claim_set;
select set_config('request.jwt.claims',jsonb_build_object('sub',current_setting('hotel_test.w'),'session_id',current_setting('hotel_test.ws'),'role','authenticated','is_anonymous',false)::text,true) is not null as worker_session_set;
do $$
declare c uuid:=current_setting('hotel_test.c')::uuid;p uuid:=current_setting('hotel_test.p')::uuid;w uuid:=current_setting('hotel_test.w')::uuid;f uuid:=current_setting('hotel_test.fc')::uuid;fp uuid:=current_setting('hotel_test.fp')::uuid;profile jsonb;
begin
 if public.hotel_current_session_exists() is distinct from true then raise exception 'synthetic worker session row not accepted';end if;
 profile:=public.hotel_workforce_job_profile(c,p,null,true);
 if profile->>'workerId'<>w::text or profile->>'managerView'<>'false' or profile->>'canEdit'<>'false' then raise exception 'worker profile mismatch';end if;
 if exists(select 1 from jsonb_array_elements(profile->'items') x where x->>'reason' is not null or x->>'actor_id' is not null) then raise exception 'private reason leaked';end if;
 begin perform public.hotel_workforce_job_profile(c,p,w,false);raise exception 'employee manager profile';exception when insufficient_privilege then null;end;
 begin perform public.hotel_workforce_supervisor_catalog(c,p);raise exception 'employee supervisor catalog';exception when insufficient_privilege then null;end;
 begin perform public.hotel_workforce_property_transfer_catalog(c,p);raise exception 'employee transfer catalog';exception when insufficient_privilege then null;end;
 begin perform public.hotel_workforce_promotion_register(c,p,w);raise exception 'employee promotion catalog';exception when insufficient_privilege then null;end;
 begin perform public.hotel_workforce_job_profile(f,fp,null,true);raise exception 'foreign worker profile';exception when insufficient_privilege then null;end;
 begin perform public.hotel_hr_file_download(c,p,current_setting('hotel_test.attachment')::uuid);raise exception 'worker reserved file access';exception when insufficient_privilege or invalid_parameter_value then null;end;
 if public.hotel_hr_file_scanner_ready() then raise exception 'worker has scanner role';end if;
end $$;
reset role;
select 'PASS: hosted SQL role simulation, manager/worker/tenant boundaries, reserve and deny missing object or pending download; rolling back' as result;
rollback;

-- B1.5o: actual recruitment, scoped to a hotel. No automatic account grants.
begin;
create table hotel_private.hr_requisitions(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,department_id uuid not null,
 request_id uuid not null,title text not null check(length(btrim(title)) between 1 and 120),positions int not null check(positions between 1 and 100),
 reason text not null check(length(btrim(reason)) between 1 and 500),created_by uuid not null,created_at timestamptz not null default clock_timestamp(),
 status text not null default 'submitted' check(status in ('submitted','approved','rejected')),decision_request uuid,decided_by uuid,decided_at timestamptz,decision_reason text,
 unique(company_id,property_id,id),unique(company_id,property_id,request_id),unique(company_id,property_id,decision_request),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 check((status='submitted' and decided_by is null and decided_at is null and decision_request is null and decision_reason is null) or (status<>'submitted' and decided_by is not null and decided_by<>created_by and decided_at is not null and decision_request is not null and length(btrim(decision_reason)) between 1 and 500))
);
create table hotel_private.hr_candidates(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,requisition_id uuid not null,request_id uuid not null,
 name text not null check(length(btrim(name)) between 1 and 160),email text not null check(length(email) between 3 and 254),
 consent_at timestamptz not null,created_by uuid not null,created_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,id),unique(company_id,property_id,request_id),unique(requisition_id,email),
 foreign key(company_id,property_id,requisition_id) references hotel_private.hr_requisitions(company_id,property_id,id)
);
create table hotel_private.hr_interviews(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,candidate_id uuid not null,request_id uuid not null,
 scheduled_at timestamptz not null,duration_minutes int not null check(duration_minutes between 15 and 180),created_by uuid not null,created_at timestamptz not null default clock_timestamp(),
 status text not null default 'scheduled' check(status in ('scheduled','completed','cancelled')),decision_request uuid,decided_by uuid,decided_at timestamptz,feedback text,recommendation text check(recommendation in ('proceed','hold','reject')),
 unique(company_id,property_id,request_id),unique(company_id,property_id,decision_request),
 foreign key(company_id,property_id,candidate_id) references hotel_private.hr_candidates(company_id,property_id,id),
 check((status='scheduled' and decided_by is null and decided_at is null and decision_request is null and feedback is null and recommendation is null) or (status<>'scheduled' and decided_by is not null and decided_at is not null and decision_request is not null and length(btrim(feedback)) between 1 and 1000 and ((status='completed' and recommendation is not null) or (status='cancelled' and recommendation is null))))
);
alter table hotel_private.hr_requisitions enable row level security;
alter table hotel_private.hr_candidates enable row level security;
alter table hotel_private.hr_interviews enable row level security;
revoke all on hotel_private.hr_requisitions,hotel_private.hr_candidates,hotel_private.hr_interviews from public,anon,authenticated;
create function hotel_private.hr_requisition_submit(c uuid,p uuid,d uuid,req uuid,heading text,n int,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare x hotel_private.hr_requisitions%rowtype;t text:=nullif(btrim(heading),'');note text:=nullif(btrim(why),'');
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if req is null or d is null or t is null or length(t)>120 or n is null or n not between 1 and 100 or note is null or length(note)>500 then raise exception 'invalid_requisition' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('hr-requisition:'||c::text||':'||p::text||':'||req::text,0));
 select * into x from hotel_private.hr_requisitions r where r.company_id=c and r.property_id=p and r.request_id=req;
 if found then
  if x.created_by<>auth.uid() or x.department_id<>d or x.title<>t or x.positions<>n or x.reason<>note then raise exception 'idempotency_conflict' using errcode='22023';end if;return x.id;
 end if;
 if not exists(select 1 from public.hotel_departments a where a.company_id=c and a.property_id=p and a.id=d and a.active) then raise exception 'scope_forbidden' using errcode='42501';end if;
 insert into hotel_private.hr_requisitions(company_id,property_id,department_id,request_id,title,positions,reason,created_by) values(c,p,d,req,t,n,note,auth.uid()) returning id into x.id;
 return x.id;
end $$;
create function hotel_private.hr_requisition_decide(c uuid,p uuid,item uuid,req uuid,decision text,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare x hotel_private.hr_requisitions%rowtype;note text:=nullif(btrim(why),'');
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or decision is null or decision not in ('approved','rejected') or note is null or length(note)>500 then raise exception 'invalid_decision' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('hr-req-decision:'||c::text||':'||p::text||':'||req::text,0));
 select * into x from hotel_private.hr_requisitions r where r.company_id=c and r.property_id=p and r.id=item for update;
 if not found or x.created_by=auth.uid() then raise exception 'scope_forbidden' using errcode='42501';end if;
 if x.decision_request=req then
  if x.decided_by<>auth.uid() or x.status<>decision or x.decision_reason<>note then raise exception 'idempotency_conflict' using errcode='22023';end if;return item;
 end if;
 if x.status<>'submitted' then raise exception 'requisition_requires_review' using errcode='22023';end if;
 if decision='approved' and not exists(select 1 from public.hotel_departments a where a.company_id=c and a.property_id=p and a.id=x.department_id and a.active) then raise exception 'requisition_requires_review' using errcode='22023';end if;
 update hotel_private.hr_requisitions r set status=decision,decision_request=req,decided_by=auth.uid(),decided_at=clock_timestamp(),decision_reason=note where r.id=item;
 return item;
end $$;
create function hotel_private.hr_candidate_add(c uuid,p uuid,item uuid,req uuid,full_name text,mail text,consent boolean) returns uuid language plpgsql security definer set search_path='' as $$
declare x hotel_private.hr_candidates%rowtype;t text:=nullif(btrim(full_name),'');e text:=lower(btrim(mail));
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if req is null or item is null or t is null or length(t)>160 or e is null or length(e)>254 or e !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' or consent is distinct from true then raise exception 'invalid_candidate' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('hr-candidate:'||c::text||':'||p::text||':'||req::text,0));
 select * into x from hotel_private.hr_candidates r where r.company_id=c and r.property_id=p and r.request_id=req;
 if found then
  if x.created_by<>auth.uid() or x.requisition_id<>item or x.name<>t or x.email<>e then raise exception 'idempotency_conflict' using errcode='22023';end if;return x.id;
 end if;
 if not exists(select 1 from hotel_private.hr_requisitions r join public.hotel_departments d on d.company_id=c and d.property_id=p and d.id=r.department_id and d.active where r.company_id=c and r.property_id=p and r.id=item and r.status='approved') then raise exception 'requisition_requires_review' using errcode='22023';end if;
 insert into hotel_private.hr_candidates(company_id,property_id,requisition_id,request_id,name,email,consent_at,created_by) values(c,p,item,req,t,e,clock_timestamp(),auth.uid()) returning id into x.id;
 return x.id;
end $$;
create function hotel_private.hr_interview_schedule(c uuid,p uuid,item uuid,req uuid,scheduled timestamptz,minutes int) returns uuid language plpgsql security definer set search_path='' as $$
declare x hotel_private.hr_interviews%rowtype;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or scheduled is null or not isfinite(scheduled) or minutes is null or minutes not between 15 and 180 then raise exception 'invalid_interview' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('hr-interview:'||c::text||':'||p::text||':'||req::text,0));
 select * into x from hotel_private.hr_interviews r where r.company_id=c and r.property_id=p and r.request_id=req;
 if found then
  if x.created_by<>auth.uid() or x.candidate_id<>item or x.scheduled_at<>scheduled or x.duration_minutes<>minutes then raise exception 'idempotency_conflict' using errcode='22023';end if;return x.id;
 end if;
 if scheduled<=clock_timestamp() or scheduled>clock_timestamp()+interval '90 days' then raise exception 'invalid_interview_date' using errcode='22023';end if;
 perform 1 from hotel_private.hr_candidates r where r.company_id=c and r.property_id=p and r.id=item for update;
 if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
 if exists(select 1 from hotel_private.hr_interviews r where r.candidate_id=item and r.status='scheduled' and r.scheduled_at<scheduled+make_interval(mins=>minutes) and r.scheduled_at+make_interval(mins=>r.duration_minutes)>scheduled) then raise exception 'interview_overlap' using errcode='22023';end if;
 insert into hotel_private.hr_interviews(company_id,property_id,candidate_id,request_id,scheduled_at,duration_minutes,created_by) values(c,p,item,req,scheduled,minutes,auth.uid()) returning id into x.id;
 return x.id;
end $$;
create function hotel_private.hr_interview_decide(c uuid,p uuid,item uuid,req uuid,decision text,why text,outcome text) returns uuid language plpgsql security definer set search_path='' as $$
declare x hotel_private.hr_interviews%rowtype;note text:=nullif(btrim(why),'');
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or decision is null or decision not in ('completed','cancelled') or note is null or length(note)>1000 or (decision='completed' and (outcome is null or outcome not in ('proceed','hold','reject'))) or (decision='cancelled' and outcome is not null) then raise exception 'invalid_interview_decision' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('hr-interview-decision:'||c::text||':'||p::text||':'||req::text,0));
 select * into x from hotel_private.hr_interviews r where r.company_id=c and r.property_id=p and r.id=item for update;
 if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
 if x.decision_request=req then
  if x.decided_by<>auth.uid() or x.status<>decision or x.feedback<>note or x.recommendation is distinct from outcome then raise exception 'idempotency_conflict' using errcode='22023';end if;return item;
 end if;
 if x.status<>'scheduled' or (decision='completed' and x.scheduled_at>clock_timestamp()) then raise exception 'interview_requires_review' using errcode='22023';end if;
 update hotel_private.hr_interviews r set status=decision,decision_request=req,decided_by=auth.uid(),decided_at=clock_timestamp(),feedback=note,recommendation=outcome where r.id=item;
 return item;
end $$;
create function hotel_private.hr_recruitment_register(c uuid,p uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare ds jsonb;rs jsonb;cs jsonb;ins jsonb;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.name,x.id),'[]') into ds from (select d.id,d.name from public.hotel_departments d where d.company_id=c and d.property_id=p and d.active order by d.name,d.id limit 200) x;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc,x.id),'[]') into rs from (select r.id,r.department_id,r.title,r.positions,r.reason,r.status,r.created_at,r.created_by,r.decided_by,r.decided_at,r.decision_reason,(r.created_by<>auth.uid()) as independent from hotel_private.hr_requisitions r where r.company_id=c and r.property_id=p order by r.created_at desc,r.id limit 200) x;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc,x.id),'[]') into cs from (select r.id,r.requisition_id,r.name,r.email,r.consent_at,r.created_at from hotel_private.hr_candidates r where r.company_id=c and r.property_id=p order by r.created_at desc,r.id limit 200) x;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.scheduled_at desc,x.id),'[]') into ins from (select r.id,r.candidate_id,r.scheduled_at,r.duration_minutes,r.status,r.decided_by,r.decided_at,r.feedback,r.recommendation from hotel_private.hr_interviews r where r.company_id=c and r.property_id=p order by r.scheduled_at desc,r.id limit 200) x;
 return jsonb_build_object('departments',ds,'requisitions',rs,'candidates',cs,'interviews',ins);
end $$;
revoke all on function hotel_private.hr_requisition_submit(uuid,uuid,uuid,uuid,text,int,text) from public,anon,authenticated;
grant execute on function hotel_private.hr_requisition_submit(uuid,uuid,uuid,uuid,text,int,text) to authenticated;
create function public.hotel_hr_requisition_submit(c uuid,p uuid,d uuid,req uuid,heading text,n int,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.hr_requisition_submit(c,p,d,req,heading,n,why) $$;
revoke all on function public.hotel_hr_requisition_submit(uuid,uuid,uuid,uuid,text,int,text) from public,anon,authenticated;
grant execute on function public.hotel_hr_requisition_submit(uuid,uuid,uuid,uuid,text,int,text) to authenticated;
revoke all on function hotel_private.hr_requisition_decide(uuid,uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function hotel_private.hr_requisition_decide(uuid,uuid,uuid,uuid,text,text) to authenticated;
create function public.hotel_hr_requisition_decide(c uuid,p uuid,item uuid,req uuid,decision text,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.hr_requisition_decide(c,p,item,req,decision,why) $$;
revoke all on function public.hotel_hr_requisition_decide(uuid,uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.hotel_hr_requisition_decide(uuid,uuid,uuid,uuid,text,text) to authenticated;
revoke all on function hotel_private.hr_candidate_add(uuid,uuid,uuid,uuid,text,text,boolean) from public,anon,authenticated;
grant execute on function hotel_private.hr_candidate_add(uuid,uuid,uuid,uuid,text,text,boolean) to authenticated;
create function public.hotel_hr_candidate_add(c uuid,p uuid,item uuid,req uuid,full_name text,mail text,consent boolean) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.hr_candidate_add(c,p,item,req,full_name,mail,consent) $$;
revoke all on function public.hotel_hr_candidate_add(uuid,uuid,uuid,uuid,text,text,boolean) from public,anon,authenticated;
grant execute on function public.hotel_hr_candidate_add(uuid,uuid,uuid,uuid,text,text,boolean) to authenticated;
revoke all on function hotel_private.hr_interview_schedule(uuid,uuid,uuid,uuid,timestamptz,int) from public,anon,authenticated;
grant execute on function hotel_private.hr_interview_schedule(uuid,uuid,uuid,uuid,timestamptz,int) to authenticated;
create function public.hotel_hr_interview_schedule(c uuid,p uuid,item uuid,req uuid,scheduled timestamptz,minutes int) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.hr_interview_schedule(c,p,item,req,scheduled,minutes) $$;
revoke all on function public.hotel_hr_interview_schedule(uuid,uuid,uuid,uuid,timestamptz,int) from public,anon,authenticated;
grant execute on function public.hotel_hr_interview_schedule(uuid,uuid,uuid,uuid,timestamptz,int) to authenticated;
revoke all on function hotel_private.hr_interview_decide(uuid,uuid,uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function hotel_private.hr_interview_decide(uuid,uuid,uuid,uuid,text,text,text) to authenticated;
create function public.hotel_hr_interview_decide(c uuid,p uuid,item uuid,req uuid,decision text,why text,outcome text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.hr_interview_decide(c,p,item,req,decision,why,outcome) $$;
revoke all on function public.hotel_hr_interview_decide(uuid,uuid,uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.hotel_hr_interview_decide(uuid,uuid,uuid,uuid,text,text,text) to authenticated;
revoke all on function hotel_private.hr_recruitment_register(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.hr_recruitment_register(uuid,uuid) to authenticated;
create function public.hotel_hr_recruitment_register(c uuid,p uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.hr_recruitment_register(c,p) $$;
revoke all on function public.hotel_hr_recruitment_register(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_hr_recruitment_register(uuid,uuid) to authenticated;
commit;

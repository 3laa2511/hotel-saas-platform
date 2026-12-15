-- Stop recruitment processing on a recorded candidate withdrawal; retain restricted history.
begin;
alter table hotel_private.hr_candidates add column withdrawn_at timestamptz,add column withdrawn_by uuid,add column withdrawal_request uuid,add column withdrawal_reason text,
 add unique(company_id,property_id,withdrawal_request),
 add check((withdrawn_at is null and withdrawn_by is null and withdrawal_request is null and withdrawal_reason is null) or (withdrawn_at is not null and withdrawn_by is not null and withdrawal_request is not null and withdrawal_reason is not null and length(btrim(withdrawal_reason)) between 1 and 500));
create or replace function hotel_private.hr_interview_schedule(c uuid,p uuid,item uuid,req uuid,scheduled timestamptz,minutes int) returns uuid language plpgsql security definer set search_path='' as $$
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
 perform 1 from hotel_private.hr_candidates r where r.company_id=c and r.property_id=p and r.id=item and r.withdrawn_at is null for update;
 if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
 if exists(select 1 from hotel_private.hr_interviews r where r.candidate_id=item and r.status='scheduled' and r.scheduled_at<scheduled+make_interval(mins=>minutes) and r.scheduled_at+make_interval(mins=>r.duration_minutes)>scheduled) then raise exception 'interview_overlap' using errcode='22023';end if;
 insert into hotel_private.hr_interviews(company_id,property_id,candidate_id,request_id,scheduled_at,duration_minutes,created_by) values(c,p,item,req,scheduled,minutes,auth.uid()) returning id into x.id;
 return x.id;
end $$;

create or replace function hotel_private.hr_offer_create(c uuid,p uuid,item uuid,req uuid,start_on date,expiry timestamptz,details text) returns uuid language plpgsql security definer set search_path='' as $$
declare x hotel_private.hr_offers%rowtype;t text:=nullif(btrim(details),'');tz text;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or start_on is null or not isfinite(start_on) or expiry is null or not isfinite(expiry) or t is null or length(t)>1500 then raise exception 'invalid_offer' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('hr-offer:'||c::text||':'||p::text||':'||req::text,0));
 select * into x from hotel_private.hr_offers o where o.company_id=c and o.property_id=p and o.request_id=req;
 if found then
  if x.created_by<>auth.uid() or x.candidate_id<>item or x.start_day<>start_on or x.expires_at<>expiry or x.terms<>t then raise exception 'idempotency_conflict' using errcode='22023';end if;return x.id;
 end if;
 select pr.time_zone into tz from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 if expiry<=clock_timestamp() or expiry>clock_timestamp()+interval '30 days' or start_on<(expiry at time zone tz)::date or start_on>(clock_timestamp() at time zone tz)::date+180 then raise exception 'invalid_offer_dates' using errcode='22023';end if;
 perform 1 from hotel_private.hr_candidates a where a.company_id=c and a.property_id=p and a.id=item and a.withdrawn_at is null for update;
 if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
 if not exists(select 1 from hotel_private.hr_interviews j where j.candidate_id=item and j.status='completed' and j.recommendation='proceed') or exists(select 1 from hotel_private.hr_offers o where o.candidate_id=item and o.status in ('pending','approved','accepted')) then raise exception 'offer_requires_review' using errcode='22023';end if;
 insert into hotel_private.hr_offers(company_id,property_id,candidate_id,request_id,start_day,expires_at,terms,created_by) values(c,p,item,req,start_on,expiry,t,auth.uid()) returning id into x.id;
 return x.id;
end $$;

create function hotel_private.hr_candidate_withdraw(c uuid,p uuid,item uuid,req uuid,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare a hotel_private.hr_candidates%rowtype;rid uuid;row_work record;note text:=nullif(btrim(why),'');
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or note is null or length(note)>500 then raise exception 'invalid_withdrawal' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('hr-candidate-withdraw:'||c::text||':'||p::text||':'||req::text,0));
 select * into a from hotel_private.hr_candidates x where x.company_id=c and x.property_id=p and x.withdrawal_request=req;
 if found then
  if a.id<>item or a.withdrawn_by<>auth.uid() or a.withdrawal_reason<>note then raise exception 'idempotency_conflict' using errcode='22023';end if;return item;
 end if;
 select x.requisition_id into rid from hotel_private.hr_candidates x where x.company_id=c and x.property_id=p and x.id=item;
 if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
 -- Same requisition lock as offer approval/acceptance. Candidate lock serializes new interviews/offers.
 perform 1 from hotel_private.hr_requisitions x where x.id=rid for update;
 select * into a from hotel_private.hr_candidates x where x.id=item for update;
 if a.withdrawn_at is not null then raise exception 'candidate_requires_review' using errcode='22023';end if;
 if exists(select 1 from hotel_private.hr_offers x where x.candidate_id=item and x.status='accepted') then raise exception 'accepted_offer_requires_separate_review' using errcode='22023';end if;
 for row_work in select x.id from hotel_private.hr_interviews x where x.candidate_id=item and x.status='scheduled' order by x.id for update loop
  perform hotel_private.hr_interview_decide(c,p,row_work.id,gen_random_uuid(),'cancelled','Candidate withdrew',null);
 end loop;
 for row_work in select x.id,x.version from hotel_private.hr_offers x where x.candidate_id=item and x.status in ('pending','approved') order by x.id for update loop
  perform hotel_private.hr_offer_change(c,p,row_work.id,gen_random_uuid(),row_work.version,'withdrawn','Candidate withdrew');
 end loop;
 update hotel_private.hr_candidates x set withdrawn_at=clock_timestamp(),withdrawn_by=auth.uid(),withdrawal_request=req,withdrawal_reason=note where x.id=item;
 return item;
end $$;
create or replace function hotel_private.hr_recruitment_register(c uuid,p uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare ds jsonb;rs jsonb;cs jsonb;ins jsonb;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.name,x.id),'[]') into ds from (select d.id,d.name from public.hotel_departments d where d.company_id=c and d.property_id=p and d.active order by d.name,d.id limit 200) x;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc,x.id),'[]') into rs from (select r.id,r.department_id,r.title,r.positions,r.reason,r.status,r.created_at,r.created_by,r.decided_by,r.decided_at,r.decision_reason,(r.created_by<>auth.uid()) as independent from hotel_private.hr_requisitions r where r.company_id=c and r.property_id=p order by r.created_at desc,r.id limit 200) x;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc,x.id),'[]') into cs from (select r.id,r.requisition_id,case when r.withdrawn_at is null then r.name else 'Withdrawn candidate' end as name,case when r.withdrawn_at is null then r.email else null end as email,r.consent_at,r.created_at,r.withdrawn_at from hotel_private.hr_candidates r where r.company_id=c and r.property_id=p order by r.created_at desc,r.id limit 200) x;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.scheduled_at desc,x.id),'[]') into ins from (select r.id,r.candidate_id,r.scheduled_at,r.duration_minutes,r.status,r.decided_by,r.decided_at,case when a.withdrawn_at is null then r.feedback else null end as feedback,case when a.withdrawn_at is null then r.recommendation else null end as recommendation from hotel_private.hr_interviews r join hotel_private.hr_candidates a on a.id=r.candidate_id where r.company_id=c and r.property_id=p order by r.scheduled_at desc,r.id limit 200) x;
 return jsonb_build_object('departments',ds,'requisitions',rs,'candidates',cs,'interviews',ins);
end $$;

create or replace function hotel_private.hr_offer_register(c uuid,p uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare rows jsonb;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc,x.id),'[]') into rows from (select o.id,o.candidate_id,o.start_day,o.expires_at,case when a.withdrawn_at is null then o.terms else 'Restricted historical record' end as terms,o.status,o.version,o.created_at,(o.created_by<>auth.uid()) as independent from hotel_private.hr_offers o join hotel_private.hr_candidates a on a.id=o.candidate_id where o.company_id=c and o.property_id=p order by o.created_at desc,o.id limit 200) x;
 return jsonb_build_object('items',rows);
end $$;

revoke all on function hotel_private.hr_candidate_withdraw(uuid,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function hotel_private.hr_candidate_withdraw(uuid,uuid,uuid,uuid,text) to authenticated;
create function public.hotel_hr_candidate_withdraw(c uuid,p uuid,item uuid,req uuid,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.hr_candidate_withdraw(c,p,item,req,why) $$;
revoke all on function public.hotel_hr_candidate_withdraw(uuid,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.hotel_hr_candidate_withdraw(uuid,uuid,uuid,uuid,text) to authenticated;
commit;

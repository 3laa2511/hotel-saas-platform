-- Personnel promotion approval, separate from access grants and payroll.
begin;
create or replace function hotel_private.record_workforce_job_title(c uuid,p uuid,w uuid,req uuid,expected integer,new_title text,k text,why text) returns uuid
language plpgsql security definer set search_path='' as $$
declare prior hotel_private.workforce_job_title_events%rowtype;last_version integer;last_title text;clean text:=nullif(btrim(new_title),'');note text:=nullif(btrim(why),'');
begin
 if not hotel_private.workforce_manager(c,p) or w=auth.uid() then raise exception 'scope_forbidden' using errcode='42501';end if;
 if w is null or req is null or expected is null or expected<0 or expected>=2147483647 or clean is null or length(clean)>120 or note is null or length(note)>500 or k is null or k not in ('initial','titleChange') or ((expected=0)<>(k='initial')) then raise exception 'invalid_job_title' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-job-title-request:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.workforce_job_title_events e where e.company_id=c and e.property_id=p and e.request_id=req;
 if found then
  if prior.worker_id<>w or prior.actor_id<>auth.uid() or prior.version<>expected+1 or prior.title<>clean or prior.kind<>k or prior.reason<>note then raise exception 'idempotency_conflict' using errcode='22023';end if;return w;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 if not hotel_private.workforce_eligible(c,p,w) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select e.version,e.title into last_version,last_title from hotel_private.workforce_job_title_events e where e.company_id=c and e.property_id=p and e.worker_id=w order by e.version desc limit 1;
 if coalesce(last_version,0)<>expected or last_title is not distinct from clean then raise exception 'job_title_requires_review' using errcode='22023';end if;
 insert into hotel_private.workforce_job_title_events(company_id,property_id,worker_id,version,request_id,actor_id,title,kind,reason) values(c,p,w,expected+1,req,auth.uid(),clean,k,note);
 return w;
end $$;

create table hotel_private.workforce_promotion_requests(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,worker_id uuid not null,
 request_id uuid not null,proposed_by uuid not null,expected_version integer not null check(expected_version between 1 and 2147483646),
 title text not null check(length(btrim(title)) between 1 and 120),reason text not null check(length(btrim(reason)) between 1 and 500),
 submitted_at timestamptz not null default clock_timestamp(),status text not null default 'pending' check(status in ('pending','approved','rejected')),
 decision_id uuid,decided_by uuid,decision_reason text,decided_at timestamptz,
 unique(company_id,property_id,request_id),unique(company_id,property_id,decision_id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 foreign key(company_id,property_id,worker_id,expected_version) references hotel_private.workforce_job_title_events(company_id,property_id,worker_id,version),
 check(proposed_by<>worker_id),check(decided_by is null or (decided_by<>worker_id and decided_by<>proposed_by)),
 check(decision_reason is null or length(btrim(decision_reason)) between 1 and 500),
 check((status='pending' and decision_id is null and decided_by is null and decision_reason is null and decided_at is null) or (status<>'pending' and decision_id is not null and decided_by is not null and decision_reason is not null and decided_at is not null))
);
create unique index workforce_one_pending_promotion on hotel_private.workforce_promotion_requests(company_id,property_id,worker_id) where status='pending';
alter table hotel_private.workforce_promotion_requests enable row level security;
revoke all on hotel_private.workforce_promotion_requests from public,anon,authenticated;

create function hotel_private.submit_workforce_promotion(c uuid,p uuid,w uuid,req uuid,expected integer,new_title text,why text) returns uuid
language plpgsql security definer set search_path='' as $$
declare prior hotel_private.workforce_promotion_requests%rowtype;last_version integer;last_title text;item uuid;clean text:=nullif(btrim(new_title),'');note text:=nullif(btrim(why),'');
begin
 if not hotel_private.workforce_manager(c,p) or w=auth.uid() then raise exception 'scope_forbidden' using errcode='42501';end if;
 if w is null or req is null or expected is null or expected<1 or expected>=2147483647 or clean is null or length(clean)>120 or note is null or length(note)>500 then raise exception 'invalid_promotion' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-promotion-submit:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.workforce_promotion_requests x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if prior.worker_id<>w or prior.proposed_by<>auth.uid() or prior.expected_version<>expected or prior.title<>clean or prior.reason<>note then raise exception 'idempotency_conflict' using errcode='22023';end if;return prior.id;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 if not hotel_private.workforce_eligible(c,p,w) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select e.version,e.title into last_version,last_title from hotel_private.workforce_job_title_events e where e.company_id=c and e.property_id=p and e.worker_id=w order by e.version desc limit 1;
 if last_version is distinct from expected or last_title is not distinct from clean or exists(select 1 from hotel_private.workforce_promotion_requests x where x.company_id=c and x.property_id=p and x.worker_id=w and x.status='pending') then raise exception 'promotion_requires_review' using errcode='22023';end if;
 insert into hotel_private.workforce_promotion_requests(company_id,property_id,worker_id,request_id,proposed_by,expected_version,title,reason) values(c,p,w,req,auth.uid(),expected,clean,note) returning id into item;
 return item;
end $$;

create function hotel_private.decide_workforce_promotion(c uuid,p uuid,item uuid,req uuid,decision text,why text) returns uuid
language plpgsql security definer set search_path='' as $$
declare row_req hotel_private.workforce_promotion_requests%rowtype;note text:=nullif(btrim(why),'');last_version integer;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or decision is null or decision not in ('approved','rejected') or note is null or length(note)>500 then raise exception 'invalid_promotion_decision' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-promotion-decision:'||c::text||':'||p::text||':'||req::text,0));
 select * into row_req from hotel_private.workforce_promotion_requests x where x.company_id=c and x.property_id=p and x.id=item for update;
 if not found or row_req.worker_id=auth.uid() or row_req.proposed_by=auth.uid() then raise exception 'scope_forbidden' using errcode='42501';end if;
 if row_req.status<>'pending' then
  if row_req.decision_id=req and row_req.decided_by=auth.uid() and row_req.status=decision and row_req.decision_reason=note then return item;end if;
  raise exception 'promotion_requires_review' using errcode='22023';
 end if;
 if exists(select 1 from hotel_private.workforce_promotion_requests x where x.company_id=c and x.property_id=p and x.decision_id=req) then raise exception 'idempotency_conflict' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||row_req.worker_id::text,0));
 if decision='approved' then
  if not hotel_private.workforce_eligible(c,p,row_req.worker_id) then raise exception 'promotion_requires_review' using errcode='22023';end if;
  select max(e.version) into last_version from hotel_private.workforce_job_title_events e where e.company_id=c and e.property_id=p and e.worker_id=row_req.worker_id;
  if last_version is distinct from row_req.expected_version then raise exception 'promotion_requires_review' using errcode='22023';end if;
  insert into hotel_private.workforce_job_title_events(company_id,property_id,worker_id,version,request_id,actor_id,title,kind,reason) values(c,p,row_req.worker_id,last_version+1,gen_random_uuid(),auth.uid(),row_req.title,'promotion',row_req.reason);
 end if;
 update hotel_private.workforce_promotion_requests x set status=decision,decision_id=req,decided_by=auth.uid(),decision_reason=note,decided_at=clock_timestamp() where x.id=item;
 return item;
end $$;

create function hotel_private.workforce_promotion_register(c uuid,p uuid,w uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare items jsonb;
begin
 if not hotel_private.workforce_manager(c,p) or w is null then raise exception 'scope_forbidden' using errcode='42501';end if;
 if not hotel_private.workforce_eligible(c,p,w) and not exists(select 1 from hotel_private.workforce_promotion_requests x where x.company_id=c and x.property_id=p and x.worker_id=w) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by (x.status='pending') desc,x.submitted_at desc,x.id),'[]') into items from (
  select e.id,e.worker_id,e.expected_version,e.title,e.reason,e.proposed_by,e.submitted_at,e.status,e.decided_by,e.decision_reason,e.decided_at,
  (e.status='pending' and e.worker_id<>auth.uid() and e.proposed_by<>auth.uid()) as can_review
  from hotel_private.workforce_promotion_requests e where e.company_id=c and e.property_id=p and e.worker_id=w order by (e.status='pending') desc,e.submitted_at desc,e.id limit 100
 ) x;
 return jsonb_build_object('workerId',w,'items',items);
end $$;

revoke all on function hotel_private.submit_workforce_promotion(uuid,uuid,uuid,uuid,integer,text,text),hotel_private.decide_workforce_promotion(uuid,uuid,uuid,uuid,text,text),hotel_private.workforce_promotion_register(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.submit_workforce_promotion(uuid,uuid,uuid,uuid,integer,text,text),hotel_private.decide_workforce_promotion(uuid,uuid,uuid,uuid,text,text),hotel_private.workforce_promotion_register(uuid,uuid,uuid) to authenticated;
create function public.hotel_submit_workforce_promotion(c uuid,p uuid,w uuid,req uuid,expected integer,new_title text,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.submit_workforce_promotion(c,p,w,req,expected,new_title,why) $$;
create function public.hotel_decide_workforce_promotion(c uuid,p uuid,item uuid,req uuid,decision text,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.decide_workforce_promotion(c,p,item,req,decision,why) $$;
create function public.hotel_workforce_promotion_register(c uuid,p uuid,w uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.workforce_promotion_register(c,p,w) $$;
revoke all on function public.hotel_submit_workforce_promotion(uuid,uuid,uuid,uuid,integer,text,text),public.hotel_decide_workforce_promotion(uuid,uuid,uuid,uuid,text,text),public.hotel_workforce_promotion_register(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_submit_workforce_promotion(uuid,uuid,uuid,uuid,integer,text,text),public.hotel_decide_workforce_promotion(uuid,uuid,uuid,uuid,text,text),public.hotel_workforce_promotion_register(uuid,uuid,uuid) to authenticated;
commit;

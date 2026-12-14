-- HR follow-up: employee appeals and internal training certificates.
begin;
create table hotel_private.hr_development_followups(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,record_id uuid not null,
 kind text not null check(kind in ('appeal','certificate')),request_id uuid not null,created_by uuid not null,created_at timestamptz not null default clock_timestamp(),
 note text not null check(length(btrim(note)) between 1 and 1000),
 status text not null check(status in ('submitted','upheld','rejected','issued','revoked')),
 decision_request uuid,decided_by uuid,decided_at timestamptz,decision_note text,
 unique(company_id,property_id,request_id),unique(company_id,property_id,decision_request),unique(record_id,kind),
 foreign key(company_id,property_id,record_id) references hotel_private.hr_development_records(company_id,property_id,id),
 check((kind='appeal' and status in ('submitted','upheld','rejected')) or (kind='certificate' and status in ('issued','revoked'))),
 check((status in ('submitted','issued') and decision_request is null and decided_by is null and decided_at is null and decision_note is null) or
 (status in ('upheld','rejected','revoked') and decision_request is not null and decided_by is not null and decided_at is not null and decision_note is not null and length(btrim(decision_note)) between 1 and 1000))
);
alter table hotel_private.hr_development_followups enable row level security;
revoke all on hotel_private.hr_development_followups from public,anon,authenticated;
create function hotel_private.hr_followup_create(c uuid,p uuid,item uuid,req uuid,k text,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare r hotel_private.hr_development_records%rowtype;x hotel_private.hr_development_followups%rowtype;note_clean text:=nullif(btrim(why),'');
begin
 if not hotel_private.current_session_exists() then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or k is null or k not in ('appeal','certificate') or note_clean is null or length(note_clean)>1000 then raise exception 'invalid_followup' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('hr-followup:'||c::text||':'||p::text||':'||req::text,0));
 select * into r from hotel_private.hr_development_records z where z.company_id=c and z.property_id=p and z.id=item for update;
 if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
 if k='appeal' then
  if r.worker_id<>auth.uid() or not hotel_private.workforce_eligible(c,p,auth.uid()) then raise exception 'scope_forbidden' using errcode='42501';end if;
 else
  if not hotel_private.workforce_manager(c,p) or r.worker_id=auth.uid() then raise exception 'scope_forbidden' using errcode='42501';end if;
 end if;
 select * into x from hotel_private.hr_development_followups z where z.company_id=c and z.property_id=p and z.request_id=req;
 if found then
  if x.record_id<>item or x.kind<>k or x.created_by<>auth.uid() or x.note<>note_clean then raise exception 'idempotency_conflict' using errcode='22023';end if;return x.id;
 end if;
 if (k='appeal' and (r.kind<>'performance' or r.status not in ('published','acknowledged'))) or (k='certificate' and (r.kind<>'training' or r.status<>'completed')) or exists(select 1 from hotel_private.hr_development_followups z where z.record_id=item and z.kind=k) then raise exception 'followup_requires_review' using errcode='22023';end if;
 insert into hotel_private.hr_development_followups(company_id,property_id,record_id,kind,request_id,created_by,note,status) values(c,p,item,k,req,auth.uid(),note_clean,case when k='appeal' then 'submitted' else 'issued' end) returning id into x.id;
 return x.id;
end $$;
create function hotel_private.hr_followup_decide(c uuid,p uuid,item uuid,req uuid,decision text,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare x hotel_private.hr_development_followups%rowtype;r hotel_private.hr_development_records%rowtype;note_clean text:=nullif(btrim(why),'');
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or decision is null or decision not in ('upheld','rejected','revoked') or note_clean is null or length(note_clean)>1000 then raise exception 'invalid_followup' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('hr-followup-decision:'||c::text||':'||p::text||':'||req::text,0));
 select * into x from hotel_private.hr_development_followups z where z.company_id=c and z.property_id=p and z.id=item for update;
 if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
 select * into r from hotel_private.hr_development_records z where z.id=x.record_id;
 if r.worker_id=auth.uid() or (x.kind='appeal' and (r.created_by=auth.uid() or r.assessed_by=auth.uid() or exists(select 1 from hotel_private.hr_development_events e where e.record_id=r.id and e.actor_id=auth.uid() and e.decision='published'))) then raise exception 'independent_approval_required' using errcode='42501';end if;
 if x.decision_request=req then
  if x.decided_by<>auth.uid() or x.status<>decision or x.decision_note<>note_clean then raise exception 'idempotency_conflict' using errcode='22023';end if;return item;
 end if;
 if not ((x.status='submitted' and decision in ('upheld','rejected')) or (x.status='issued' and decision='revoked')) then raise exception 'followup_requires_review' using errcode='22023';end if;
 update hotel_private.hr_development_followups z set status=decision,decision_request=req,decided_by=auth.uid(),decided_at=clock_timestamp(),decision_note=note_clean where z.id=item;
 return item;
end $$;
create function hotel_private.hr_followup_register(c uuid,p uuid,self_only boolean) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare manager boolean:=self_only is false and hotel_private.workforce_manager(c,p);items jsonb;
begin
 if not hotel_private.current_session_exists() or (not manager and (self_only is distinct from true or not hotel_private.workforce_eligible(c,p,auth.uid()))) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc,x.id),'[]') into items from (
 select f.id,f.record_id,r.worker_id,r.title,f.kind,f.status,f.note,f.created_at,f.decided_at,f.decision_note,
 (manager and r.worker_id<>auth.uid() and (f.kind='certificate' or (r.created_by<>auth.uid() and r.assessed_by is distinct from auth.uid() and not exists(select 1 from hotel_private.hr_development_events e where e.record_id=r.id and e.actor_id=auth.uid() and e.decision='published')))) as can_decide
 from hotel_private.hr_development_followups f join hotel_private.hr_development_records r on r.id=f.record_id where f.company_id=c and f.property_id=p and (manager or r.worker_id=auth.uid()) order by f.created_at desc,f.id limit 200
 ) x;
 return jsonb_build_object('managerView',manager,'items',items);
end $$;
revoke all on function hotel_private.hr_followup_create(uuid,uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function hotel_private.hr_followup_create(uuid,uuid,uuid,uuid,text,text) to authenticated;
create function public.hotel_hr_followup_create(c uuid,p uuid,item uuid,req uuid,k text,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.hr_followup_create(c,p,item,req,k,why) $$;
revoke all on function public.hotel_hr_followup_create(uuid,uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.hotel_hr_followup_create(uuid,uuid,uuid,uuid,text,text) to authenticated;
revoke all on function hotel_private.hr_followup_decide(uuid,uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function hotel_private.hr_followup_decide(uuid,uuid,uuid,uuid,text,text) to authenticated;
create function public.hotel_hr_followup_decide(c uuid,p uuid,item uuid,req uuid,decision text,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.hr_followup_decide(c,p,item,req,decision,why) $$;
revoke all on function public.hotel_hr_followup_decide(uuid,uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.hotel_hr_followup_decide(uuid,uuid,uuid,uuid,text,text) to authenticated;
revoke all on function hotel_private.hr_followup_register(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function hotel_private.hr_followup_register(uuid,uuid,boolean) to authenticated;
create function public.hotel_hr_followup_register(c uuid,p uuid,self_only boolean) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.hr_followup_register(c,p,self_only) $$;
revoke all on function public.hotel_hr_followup_register(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.hotel_hr_followup_register(uuid,uuid,boolean) to authenticated;
commit;

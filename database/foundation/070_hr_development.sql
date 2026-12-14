-- Employee development: scoped performance reviews and individual training assignments.
begin;
create table hotel_private.hr_development_records(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,worker_id uuid not null,request_id uuid not null,
 kind text not null check(kind in ('performance','training')),title text not null check(length(btrim(title)) between 1 and 160),
 details text not null check(length(btrim(details)) between 1 and 1500),period_start date not null,due_day date not null check(due_day>=period_start),
 created_by uuid not null,created_at timestamptz not null default clock_timestamp(),
 status text not null default 'assigned' check(status in ('assigned','submitted','assessed','published','acknowledged','completed','failed','cancelled')),
 version int not null default 1 check(version>0),assessed_by uuid,
 unique(company_id,property_id,id),unique(company_id,property_id,request_id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),foreign key(company_id,worker_id) references public.hotel_memberships(company_id,user_id),
 check(created_by<>worker_id),check(assessed_by is null or assessed_by<>worker_id)
);
create table hotel_private.hr_development_events(
 company_id uuid not null,property_id uuid not null,record_id uuid not null,request_id uuid not null,actor_id uuid not null,
 previous_version int not null,next_version int not null,decision text not null,note text not null check(length(btrim(note)) between 1 and 1500),
 occurred_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,request_id),unique(record_id,next_version),
 foreign key(company_id,property_id,record_id) references hotel_private.hr_development_records(company_id,property_id,id),check(next_version=previous_version+1)
);
alter table hotel_private.hr_development_records enable row level security;
alter table hotel_private.hr_development_events enable row level security;
revoke all on hotel_private.hr_development_records,hotel_private.hr_development_events from public,anon,authenticated;
create function hotel_private.hr_development_create(c uuid,p uuid,w uuid,req uuid,k text,heading text,description text,start_day date,end_day date) returns uuid language plpgsql security definer set search_path='' as $$
declare x hotel_private.hr_development_records%rowtype;t text:=nullif(btrim(heading),'');note text:=nullif(btrim(description),'');today date;
begin
 if not hotel_private.workforce_manager(c,p) or w=auth.uid() then raise exception 'scope_forbidden' using errcode='42501';end if;
 if w is null or req is null or k is null or k not in ('performance','training') or t is null or length(t)>160 or note is null or length(note)>1500 or start_day is null or end_day is null or not isfinite(start_day) or not isfinite(end_day) or end_day<start_day or end_day-start_day>366 then raise exception 'invalid_development' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('hr-development-create:'||c::text||':'||p::text||':'||req::text,0));
 select * into x from hotel_private.hr_development_records r where r.company_id=c and r.property_id=p and r.request_id=req;
 if found then
  if x.worker_id<>w or x.created_by<>auth.uid() or x.kind<>k or x.title<>t or x.details<>note or x.period_start<>start_day or x.due_day<>end_day then raise exception 'idempotency_conflict' using errcode='22023';end if;return x.id;
 end if;
 select (clock_timestamp() at time zone pr.time_zone)::date into today from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 if end_day<today-366 or start_day>today+180 or (k='training' and end_day<today) then raise exception 'invalid_development_dates' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 if not hotel_private.workforce_eligible(c,p,w) then raise exception 'scope_forbidden' using errcode='42501';end if;
 insert into hotel_private.hr_development_records(company_id,property_id,worker_id,request_id,kind,title,details,period_start,due_day,created_by) values(c,p,w,req,k,t,note,start_day,end_day,auth.uid()) returning id into x.id;
 return x.id;
end $$;
create function hotel_private.hr_development_change(c uuid,p uuid,item uuid,req uuid,expected int,decision text,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare x hotel_private.hr_development_records%rowtype;e hotel_private.hr_development_events%rowtype;note text:=nullif(btrim(why),'');manager boolean;own boolean;
begin
 if not hotel_private.current_session_exists() then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or expected is null or expected<1 or decision is null or decision not in ('submitted','assessed','published','acknowledged','completed','failed','cancelled') or note is null or length(note)>1500 then raise exception 'invalid_development_decision' using errcode='22023';end if;
 manager:=hotel_private.workforce_manager(c,p);
 perform pg_advisory_xact_lock(hashtextextended('hr-development-event:'||c::text||':'||p::text||':'||req::text,0));
 select * into x from hotel_private.hr_development_records r where r.company_id=c and r.property_id=p and r.id=item for update;
 if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
 own:=x.worker_id=auth.uid() and hotel_private.workforce_eligible(c,p,auth.uid());
 if (decision in ('submitted','acknowledged') and not own) or (decision not in ('submitted','acknowledged') and (not manager or x.worker_id=auth.uid())) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select * into e from hotel_private.hr_development_events r where r.company_id=c and r.property_id=p and r.request_id=req;
 if found then
  if e.record_id<>item or e.actor_id<>auth.uid() or e.previous_version<>expected or e.decision<>decision or e.note<>note then raise exception 'idempotency_conflict' using errcode='22023';end if;return item;
 end if;
 if x.version<>expected or not (
 (x.status='assigned' and decision='submitted') or
 (x.kind='performance' and x.status='submitted' and decision='assessed') or
 (x.kind='performance' and x.status='assessed' and decision='published') or
 (x.kind='performance' and x.status='published' and decision='acknowledged') or
 (x.kind='training' and x.status='submitted' and decision in ('completed','failed')) or
 (x.status in ('assigned','submitted','assessed') and decision='cancelled')
 ) then raise exception 'development_requires_review' using errcode='22023';end if;
 if decision='published' and (x.assessed_by=auth.uid() or x.created_by=auth.uid()) then raise exception 'independent_approval_required' using errcode='42501';end if;
 update hotel_private.hr_development_records r set status=decision,version=x.version+1,assessed_by=case when decision='assessed' then auth.uid() else r.assessed_by end where r.id=item;
 insert into hotel_private.hr_development_events(company_id,property_id,record_id,request_id,actor_id,previous_version,next_version,decision,note) values(c,p,item,req,auth.uid(),expected,expected+1,decision,note);
 return item;
end $$;
create function hotel_private.hr_development_register(c uuid,p uuid,self_only boolean) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare manager boolean:=self_only is false and hotel_private.workforce_manager(c,p);items jsonb;
begin
 if not hotel_private.current_session_exists() or (not manager and (self_only is distinct from true or not hotel_private.workforce_eligible(c,p,auth.uid()))) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc,x.id),'[]') into items from (
 select r.id,r.worker_id,l.display_name,r.kind,r.title,r.details,r.period_start,r.due_day,
 case when not manager and r.kind='performance' and r.status='assessed' then 'submitted' else r.status end as status,
 case when not manager and r.kind='performance' and r.status='assessed' then r.version-1 else r.version end as version,
 r.created_at,(manager and r.worker_id<>auth.uid() and r.created_by<>auth.uid() and r.assessed_by is distinct from auth.uid()) as independent,
 coalesce((select jsonb_agg(jsonb_build_object('decision',e.decision,'note',e.note,'occurred_at',e.occurred_at) order by e.next_version) from hotel_private.hr_development_events e where e.record_id=r.id and (manager or e.decision<>'assessed' or r.status in ('published','acknowledged'))),'[]') as events
 from hotel_private.hr_development_records r left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=r.worker_id
 where r.company_id=c and r.property_id=p and (manager or r.worker_id=auth.uid()) order by r.created_at desc,r.id limit 200
 ) x;
 return jsonb_build_object('managerView',manager,'items',items);
end $$;
revoke all on function hotel_private.hr_development_create(uuid,uuid,uuid,uuid,text,text,text,date,date) from public,anon,authenticated;
grant execute on function hotel_private.hr_development_create(uuid,uuid,uuid,uuid,text,text,text,date,date) to authenticated;
create function public.hotel_hr_development_create(c uuid,p uuid,w uuid,req uuid,k text,heading text,description text,start_day date,end_day date) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.hr_development_create(c,p,w,req,k,heading,description,start_day,end_day) $$;
revoke all on function public.hotel_hr_development_create(uuid,uuid,uuid,uuid,text,text,text,date,date) from public,anon,authenticated;
grant execute on function public.hotel_hr_development_create(uuid,uuid,uuid,uuid,text,text,text,date,date) to authenticated;
revoke all on function hotel_private.hr_development_change(uuid,uuid,uuid,uuid,int,text,text) from public,anon,authenticated;
grant execute on function hotel_private.hr_development_change(uuid,uuid,uuid,uuid,int,text,text) to authenticated;
create function public.hotel_hr_development_change(c uuid,p uuid,item uuid,req uuid,expected int,decision text,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.hr_development_change(c,p,item,req,expected,decision,why) $$;
revoke all on function public.hotel_hr_development_change(uuid,uuid,uuid,uuid,int,text,text) from public,anon,authenticated;
grant execute on function public.hotel_hr_development_change(uuid,uuid,uuid,uuid,int,text,text) to authenticated;
revoke all on function hotel_private.hr_development_register(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function hotel_private.hr_development_register(uuid,uuid,boolean) to authenticated;
create function public.hotel_hr_development_register(c uuid,p uuid,self_only boolean) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.hr_development_register(c,p,self_only) $$;
revoke all on function public.hotel_hr_development_register(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.hotel_hr_development_register(uuid,uuid,boolean) to authenticated;
commit;

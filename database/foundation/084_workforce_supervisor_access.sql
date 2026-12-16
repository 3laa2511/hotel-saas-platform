-- Independently reviewed department supervisor access; never company/property/platform administration.
begin;
create table hotel_private.workforce_supervisor_requests(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,department_id uuid not null,worker_id uuid not null,
 request_id uuid not null,proposed_by uuid not null,operation text not null check(operation in ('grant','revoke')),
 ordinary_role text not null check(ordinary_role in ('frontDesk','housekeeping','foodBeverageStaff')),
 supervisor_role text not null,expected_start timestamptz not null,expected_end timestamptz,
 reason text not null check(length(btrim(reason)) between 1 and 500),submitted_at timestamptz not null default clock_timestamp(),
 status text not null default 'pending' check(status in ('pending','approved','rejected')),decision_id uuid,decided_by uuid,decision_reason text,decided_at timestamptz,
 unique(company_id,property_id,request_id),unique(company_id,property_id,decision_id),
 foreign key(company_id,property_id,department_id) references public.hotel_departments(company_id,property_id,id),
 foreign key(company_id,worker_id) references public.hotel_memberships(company_id,user_id),
 check((ordinary_role,supervisor_role) in (('frontDesk','frontDeskManager'),('housekeeping','housekeepingManager'),('foodBeverageStaff','foodBeverageManager'))),
 check(proposed_by<>worker_id),check(decided_by is null or (decided_by<>worker_id and decided_by<>proposed_by)),
 check(decision_reason is null or length(btrim(decision_reason)) between 1 and 500),
 check((status='pending' and decision_id is null and decided_by is null and decision_reason is null and decided_at is null) or (status<>'pending' and decision_id is not null and decided_by is not null and decision_reason is not null and decided_at is not null))
);
create unique index workforce_pending_supervisor on hotel_private.workforce_supervisor_requests(company_id,property_id,department_id,worker_id,supervisor_role) where status='pending';
alter table hotel_private.workforce_supervisor_requests enable row level security;
revoke all on hotel_private.workforce_supervisor_requests from public,anon,authenticated;
create function hotel_private.supervisor_role_for(r text) returns text language sql immutable security invoker set search_path='' as $$
 select case r when 'frontDesk' then 'frontDeskManager' when 'housekeeping' then 'housekeepingManager' when 'foodBeverageStaff' then 'foodBeverageManager' else null end
$$;
create function hotel_private.supervisor_hr_reviewer(c uuid,p uuid) returns boolean language sql stable security invoker set search_path='' as $$
 select hotel_private.workforce_manager(c,p) and exists(select 1 from public.hotel_company_grants g where g.company_id=c and g.user_id=auth.uid() and g.role='hrManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
$$;
-- Internal revalidation of the proposer's original authority, without impersonation.
create function hotel_private.supervisor_proposer_allowed(c uuid,p uuid,a uuid) returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from public.hotel_memberships m where m.company_id=c and m.user_id=a and m.active)
 and (exists(select 1 from public.hotel_company_grants g where g.company_id=c and g.user_id=a and g.role='hrManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
 or exists(select 1 from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=a and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())))
$$;
revoke all on function hotel_private.supervisor_role_for(text),hotel_private.supervisor_hr_reviewer(uuid,uuid),hotel_private.supervisor_proposer_allowed(uuid,uuid,uuid) from public,anon,authenticated;

create function hotel_private.workforce_supervisor_catalog(c uuid,p uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare choices jsonb;items jsonb;reviewer boolean;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 reviewer:=hotel_private.supervisor_hr_reviewer(c,p);
 select coalesce(jsonb_agg(to_jsonb(x) order by x.worker_id,x.department_id,x.operation),'[]') into choices from (
 select g.user_id as worker_id,g.department_id,d.name as department_name,l.display_name,g.starts_at as expected_start,
 case when g.role in ('frontDesk','housekeeping','foodBeverageStaff') then 'grant' else 'revoke' end as operation,
 case g.role when 'frontDeskManager' then 'frontDesk' when 'housekeepingManager' then 'housekeeping' when 'foodBeverageManager' then 'foodBeverageStaff' else g.role end as ordinary_role,
 coalesce(hotel_private.supervisor_role_for(g.role),g.role) as supervisor_role
 from public.hotel_department_grants g join public.hotel_departments d on d.company_id=g.company_id and d.property_id=g.property_id and d.id=g.department_id
 left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=g.user_id
 where g.company_id=c and g.property_id=p and g.user_id<>auth.uid() and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())
 and g.role in ('frontDesk','housekeeping','foodBeverageStaff','frontDeskManager','housekeepingManager','foodBeverageManager')
 and public.hotel_department_role_matches(d.code,g.role)
 and (hotel_private.supervisor_role_for(g.role) is null or (d.active and hotel_private.workforce_eligible(c,p,g.user_id)
 and not exists(select 1 from public.hotel_department_grants e where e.company_id=c and e.property_id=p and e.department_id=g.department_id and e.user_id=g.user_id and e.role=hotel_private.supervisor_role_for(g.role) and e.revoked_at is null and (e.ends_at is null or e.ends_at>now()))))
 order by g.user_id,g.department_id,g.role limit 200
 ) x;
 select coalesce(jsonb_agg(to_jsonb(x) order by (x.status='pending') desc,x.submitted_at desc,x.id),'[]') into items from (
 select r.id,r.worker_id,r.department_id,r.operation,r.ordinary_role,r.supervisor_role,r.reason,r.proposed_by,r.submitted_at,r.status,r.decided_by,r.decision_reason,r.decided_at,
 (reviewer and r.status='pending' and auth.uid() not in (r.worker_id,r.proposed_by)) as can_review
 from hotel_private.workforce_supervisor_requests r where r.company_id=c and r.property_id=p order by (r.status='pending') desc,r.submitted_at desc,r.id limit 100
 ) x;
 return jsonb_build_object('choices',choices,'items',items);
end $$;

create function hotel_private.submit_workforce_supervisor(c uuid,p uuid,w uuid,d uuid,r text,op text,expected_start timestamptz,req uuid,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare target text:=hotel_private.supervisor_role_for(r);prior hotel_private.workforce_supervisor_requests%rowtype;g public.hotel_department_grants%rowtype;clean text:=nullif(btrim(why),'');item uuid;
begin
 if not hotel_private.workforce_manager(c,p) or w=auth.uid() then raise exception 'scope_forbidden' using errcode='42501';end if;
 if w is null or d is null or target is null or op is null or op not in ('grant','revoke') or expected_start is null or not isfinite(expected_start) or req is null or clean is null or length(clean)>500 then raise exception 'invalid_supervisor_request' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('supervisor-submit:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.workforce_supervisor_requests x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if prior.worker_id<>w or prior.department_id<>d or prior.ordinary_role<>r or prior.operation<>op or prior.expected_start<>expected_start or prior.proposed_by<>auth.uid() or prior.reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;return prior.id;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 select * into g from public.hotel_department_grants x where x.company_id=c and x.property_id=p and x.department_id=d and x.user_id=w and x.role=case when op='grant' then r else target end for update;
 if not found or g.revoked_at is not null or g.starts_at<>expected_start or g.starts_at>now() or (g.ends_at is not null and g.ends_at<=clock_timestamp()) then raise exception 'supervisor_requires_review' using errcode='22023';end if;
 if not exists(select 1 from public.hotel_departments x where x.company_id=c and x.property_id=p and x.id=d and public.hotel_department_role_matches(x.code,target) and (op='revoke' or x.active)) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if op='grant' and (not hotel_private.workforce_eligible(c,p,w) or not exists(select 1 from auth.users u where u.id=w and u.email_confirmed_at is not null) or exists(select 1 from public.hotel_department_grants x where x.company_id=c and x.property_id=p and x.department_id=d and x.user_id=w and x.role=target and x.revoked_at is null and (x.ends_at is null or x.ends_at>now()))) then raise exception 'supervisor_requires_review' using errcode='22023';end if;
 if exists(select 1 from hotel_private.workforce_supervisor_requests x where x.company_id=c and x.property_id=p and x.department_id=d and x.worker_id=w and x.supervisor_role=target and x.status='pending') then raise exception 'supervisor_requires_review' using errcode='22023';end if;
 insert into hotel_private.workforce_supervisor_requests(company_id,property_id,department_id,worker_id,request_id,proposed_by,operation,ordinary_role,supervisor_role,expected_start,expected_end,reason) values(c,p,d,w,req,auth.uid(),op,r,target,expected_start,g.ends_at,clean) returning id into item;
 return item;
end $$;

create function hotel_private.decide_workforce_supervisor(c uuid,p uuid,item uuid,req uuid,decision text,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare a hotel_private.workforce_supervisor_requests%rowtype;g public.hotel_department_grants%rowtype;clean text:=nullif(btrim(why),'');stamp timestamptz;affected integer;
begin
 if not hotel_private.supervisor_hr_reviewer(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or decision is null or decision not in ('approved','rejected') or clean is null or length(clean)>500 then raise exception 'invalid_supervisor_decision' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('supervisor-decision:'||c::text||':'||p::text||':'||req::text,0));
 select * into a from hotel_private.workforce_supervisor_requests x where x.company_id=c and x.property_id=p and x.id=item for update;
 if not found or auth.uid() in (a.proposed_by,a.worker_id) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if a.status<>'pending' then
  if a.decision_id=req and a.decided_by=auth.uid() and a.status=decision and a.decision_reason=clean then return item;end if;
  raise exception 'supervisor_requires_review' using errcode='22023';
 end if;
 if exists(select 1 from hotel_private.workforce_supervisor_requests x where x.company_id=c and x.property_id=p and x.decision_id=req) then raise exception 'idempotency_conflict' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||a.worker_id::text,0));
 if decision='approved' then
  if not hotel_private.supervisor_proposer_allowed(c,p,a.proposed_by) then raise exception 'supervisor_requires_review' using errcode='22023';end if;
  select * into g from public.hotel_department_grants x where x.company_id=c and x.property_id=p and x.department_id=a.department_id and x.user_id=a.worker_id and x.role=case when a.operation='grant' then a.ordinary_role else a.supervisor_role end for update;
  stamp:=clock_timestamp();
  if not found or g.revoked_at is not null or g.starts_at<>a.expected_start or g.ends_at is distinct from a.expected_end or g.starts_at>now() or (g.ends_at is not null and g.ends_at<=stamp) then raise exception 'supervisor_requires_review' using errcode='22023';end if;
  if a.operation='grant' then
   if not hotel_private.workforce_eligible(c,p,a.worker_id) or not exists(select 1 from auth.users u where u.id=a.worker_id and u.email_confirmed_at is not null)
   or not exists(select 1 from public.hotel_departments x where x.company_id=c and x.property_id=p and x.id=a.department_id and x.active and public.hotel_department_role_matches(x.code,a.supervisor_role)) then raise exception 'supervisor_requires_review' using errcode='22023';end if;
   insert into public.hotel_department_grants as x(company_id,property_id,department_id,user_id,role,starts_at,ends_at)
   values(c,p,a.department_id,a.worker_id,a.supervisor_role,transaction_timestamp(),g.ends_at)
   on conflict(company_id,property_id,department_id,user_id,role) do update set starts_at=excluded.starts_at,ends_at=excluded.ends_at,revoked_at=null where x.revoked_at is not null or x.ends_at<=stamp;
   get diagnostics affected=row_count;
   if affected<>1 then raise exception 'supervisor_requires_review' using errcode='22023';end if;
  else
   -- Ordinary work grant is separate and untouched; only the selected supervisor grant is removed.
   update public.hotel_department_grants x set revoked_at=stamp where x.company_id=c and x.property_id=p and x.department_id=a.department_id and x.user_id=a.worker_id and x.role=a.supervisor_role and x.revoked_at is null;
   if not found then raise exception 'supervisor_requires_review' using errcode='22023';end if;
  end if;
 end if;
 update hotel_private.workforce_supervisor_requests x set status=decision,decision_id=req,decided_by=auth.uid(),decision_reason=clean,decided_at=clock_timestamp() where x.id=item;
 return item;
end $$;
revoke all on function hotel_private.workforce_supervisor_catalog(uuid,uuid),hotel_private.submit_workforce_supervisor(uuid,uuid,uuid,uuid,text,text,timestamptz,uuid,text),hotel_private.decide_workforce_supervisor(uuid,uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function hotel_private.workforce_supervisor_catalog(uuid,uuid),hotel_private.submit_workforce_supervisor(uuid,uuid,uuid,uuid,text,text,timestamptz,uuid,text),hotel_private.decide_workforce_supervisor(uuid,uuid,uuid,uuid,text,text) to authenticated;
create function public.hotel_workforce_supervisor_catalog(c uuid,p uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.workforce_supervisor_catalog(c,p) $$;
create function public.hotel_submit_workforce_supervisor(c uuid,p uuid,w uuid,d uuid,r text,op text,expected_start timestamptz,req uuid,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.submit_workforce_supervisor(c,p,w,d,r,op,expected_start,req,why) $$;
create function public.hotel_decide_workforce_supervisor(c uuid,p uuid,item uuid,req uuid,decision text,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.decide_workforce_supervisor(c,p,item,req,decision,why) $$;
revoke all on function public.hotel_workforce_supervisor_catalog(uuid,uuid),public.hotel_submit_workforce_supervisor(uuid,uuid,uuid,uuid,text,text,timestamptz,uuid,text),public.hotel_decide_workforce_supervisor(uuid,uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.hotel_workforce_supervisor_catalog(uuid,uuid),public.hotel_submit_workforce_supervisor(uuid,uuid,uuid,uuid,text,text,timestamptz,uuid,text),public.hotel_decide_workforce_supervisor(uuid,uuid,uuid,uuid,text,text) to authenticated;
commit;

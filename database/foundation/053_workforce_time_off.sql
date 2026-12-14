-- B1.5e: scoped leave, absence and permission requests; independent approval.
begin;
create table hotel_private.workforce_time_off(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,worker_id uuid not null,request_id uuid not null,
 kind text not null check(kind in ('leave','absence','permission')),starts_at timestamptz not null,ends_at timestamptz not null,
 reason text not null check(length(btrim(reason)) between 1 and 500),created_at timestamptz not null default clock_timestamp(),
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 decided_by uuid,decided_at timestamptz,decision_reason text,decision_request uuid,
 unique(company_id,property_id,request_id),unique(company_id,property_id,decision_request),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 foreign key(company_id,worker_id) references public.hotel_memberships(company_id,user_id),
 check(isfinite(starts_at) and isfinite(ends_at) and ends_at>starts_at and ends_at<=starts_at+interval '90 days'),
 check((status='pending' and decided_by is null and decided_at is null and decision_reason is null and decision_request is null) or
 (status<>'pending' and decided_by is not null and decided_by<>worker_id and decided_at is not null and decision_request is not null and decision_reason is not null and length(btrim(decision_reason)) between 1 and 500))
);
create index workforce_time_off_worker_period on hotel_private.workforce_time_off(worker_id,starts_at,ends_at) where status='approved';
alter table hotel_private.workforce_time_off enable row level security;
revoke all on hotel_private.workforce_time_off from public,anon,authenticated;
create function hotel_private.submit_workforce_time_off(c uuid,p uuid,req uuid,k text,a timestamptz,b timestamptz,why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare w uuid:=auth.uid();r hotel_private.workforce_time_off%rowtype;clean text:=nullif(btrim(why),'');stamp timestamptz;
begin
 if not hotel_private.current_session_exists() or not hotel_private.workforce_eligible(c,p,w) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if req is null or k is null or k not in ('leave','absence','permission') or a is null or b is null or not isfinite(a) or not isfinite(b) or b<=a or b>a+interval '90 days' or (k='permission' and b>a+interval '24 hours') or clean is null or length(clean)>500 then raise exception 'invalid_time_off' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-time-off-request:'||c::text||':'||p::text||':'||req::text,0));
 select * into r from hotel_private.workforce_time_off x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if r.worker_id<>w or r.kind<>k or r.starts_at<>a or r.ends_at<>b or r.reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return r.id;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 stamp:=clock_timestamp();
 if (k='absence' and (b>stamp or a<stamp-interval '30 days')) or (k<>'absence' and (a<=stamp or a>stamp+interval '90 days')) then raise exception 'invalid_time_off' using errcode='22023';end if;
 if exists(select 1 from hotel_private.workforce_time_off x where x.worker_id=w and x.status in ('pending','approved') and x.starts_at<b and x.ends_at>a) then raise exception 'time_off_conflict' using errcode='22023';end if;
 insert into hotel_private.workforce_time_off(company_id,property_id,worker_id,request_id,kind,starts_at,ends_at,reason) values(c,p,w,req,k,a,b,clean) returning id into r.id;
 return r.id;
end $$;
create function hotel_private.decide_workforce_time_off(c uuid,p uuid,item uuid,req uuid,decision text,why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare r hotel_private.workforce_time_off%rowtype;w uuid;clean text:=nullif(btrim(why),'');stamp timestamptz;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or decision is null or decision not in ('approved','rejected') or clean is null or length(clean)>500 then raise exception 'invalid_decision' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-time-off-decision:'||c::text||':'||p::text||':'||req::text,0));
 select * into r from hotel_private.workforce_time_off x where x.company_id=c and x.property_id=p and x.decision_request=req;
 if found then
  if r.id<>item or r.decided_by<>auth.uid() or r.status<>decision or r.decision_reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return item;
 end if;
 select x.worker_id into w from hotel_private.workforce_time_off x where x.company_id=c and x.property_id=p and x.id=item;
 if not found or w=auth.uid() then raise exception 'scope_forbidden' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 select * into r from hotel_private.workforce_time_off x where x.company_id=c and x.property_id=p and x.id=item for update;
 if r.status<>'pending' then raise exception 'time_off_already_decided' using errcode='22023';end if;
 stamp:=clock_timestamp();
 if decision='approved' then
  if not hotel_private.workforce_eligible(c,p,w) or (r.kind<>'absence' and r.starts_at<=stamp)
   or exists(select 1 from hotel_private.workforce_time_off x where x.worker_id=w and x.id<>item and x.status='approved' and x.starts_at<r.ends_at and x.ends_at>r.starts_at)
   or exists(select 1 from hotel_private.workforce_shifts s where s.worker_id=w and not s.cancelled and s.starts_at<r.ends_at and s.ends_at>r.starts_at and (r.kind<>'absence' or s.ends_at>stamp or exists(select 1 from hotel_private.workforce_attendance a where a.shift_id=s.id)))
  then raise exception 'time_off_requires_review' using errcode='22023';end if;
 end if;
 update hotel_private.workforce_time_off x set status=decision,decided_by=auth.uid(),decided_at=stamp,decision_reason=clean,decision_request=req where x.id=item;
 return item;
end $$;
create function hotel_private.workforce_time_off_register(c uuid,p uuid,self_only boolean)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare manager boolean:=self_only is false and hotel_private.workforce_manager(c,p);items jsonb;total bigint;
begin
 if not hotel_private.current_session_exists() or (not manager and (self_only is distinct from true or not hotel_private.workforce_eligible(c,p,auth.uid()))) then raise exception 'scope_forbidden' using errcode='42501';end if;
 with selected as (select x.id,x.worker_id,x.kind,x.starts_at,x.ends_at,x.reason,x.status,x.created_at,x.decided_by,x.decided_at,x.decision_reason from hotel_private.workforce_time_off x where x.company_id=c and x.property_id=p and (manager or x.worker_id=auth.uid()))
 select (select coalesce(jsonb_agg(to_jsonb(y) order by (y.status='pending') desc,y.created_at desc,y.id),'[]') from (select * from selected order by (status='pending') desc,created_at desc,id limit 200) y),count(*) into items,total from selected;
 return jsonb_build_object('managerView',manager,'items',items,'count',total);
end $$;
create function hotel_private.guard_workforce_time_off_shift() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if not new.cancelled then
  perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||new.worker_id::text,0));
  if exists(select 1 from hotel_private.workforce_time_off x where x.worker_id=new.worker_id and x.status='approved' and x.starts_at<new.ends_at and x.ends_at>new.starts_at) then raise exception 'time_off_conflict' using errcode='22023';end if;
 end if;
 return new;
end $$;
revoke all on function hotel_private.guard_workforce_time_off_shift() from public,anon,authenticated;
create trigger workforce_time_off_shift_guard before insert or update of starts_at,ends_at,worker_id,cancelled on hotel_private.workforce_shifts for each row execute function hotel_private.guard_workforce_time_off_shift();
revoke all on function hotel_private.submit_workforce_time_off(uuid,uuid,uuid,text,timestamptz,timestamptz,text) from public,anon,authenticated;
grant execute on function hotel_private.submit_workforce_time_off(uuid,uuid,uuid,text,timestamptz,timestamptz,text) to authenticated;
create function public.hotel_submit_workforce_time_off(c uuid,p uuid,req uuid,k text,a timestamptz,b timestamptz,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.submit_workforce_time_off(c,p,req,k,a,b,why) $$;
revoke all on function public.hotel_submit_workforce_time_off(uuid,uuid,uuid,text,timestamptz,timestamptz,text) from public,anon,authenticated;
grant execute on function public.hotel_submit_workforce_time_off(uuid,uuid,uuid,text,timestamptz,timestamptz,text) to authenticated;
revoke all on function hotel_private.decide_workforce_time_off(uuid,uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function hotel_private.decide_workforce_time_off(uuid,uuid,uuid,uuid,text,text) to authenticated;
create function public.hotel_decide_workforce_time_off(c uuid,p uuid,item uuid,req uuid,decision text,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.decide_workforce_time_off(c,p,item,req,decision,why) $$;
revoke all on function public.hotel_decide_workforce_time_off(uuid,uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.hotel_decide_workforce_time_off(uuid,uuid,uuid,uuid,text,text) to authenticated;
revoke all on function hotel_private.workforce_time_off_register(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function hotel_private.workforce_time_off_register(uuid,uuid,boolean) to authenticated;
create function public.hotel_workforce_time_off_register(c uuid,p uuid,self_only boolean) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.workforce_time_off_register(c,p,self_only) $$;
revoke all on function public.hotel_workforce_time_off_register(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.hotel_workforce_time_off_register(uuid,uuid,boolean) to authenticated;
create or replace function hotel_private.cleaning_dispatch_plan(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare today date;items jsonb;workers jsonb;types jsonb;room_count bigint;worker_count bigint;type_count bigint;
begin
 if not hotel_private.can_manage_readiness(c,p,true) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select (now() at time zone pr.time_zone)::date into today from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 with workload as (
 select u.worker_id,count(*) as active_tasks,sum(case when e.id is not null then coalesce(st.target_minutes,60) else coalesce(x.target_minutes,60) end) as planned_minutes
 from hotel_private.cleaning_tasks t join hotel_private.rooms r on r.id=t.room_id
 cross join lateral unnest(hotel_private.current_cleaning_roster(t.id)) u(worker_id)
 left join hotel_private.cleaning_type_targets x on x.company_id=c and x.property_id=p and x.room_type_id=r.room_type_id
 left join hotel_private.cleaning_task_events e on e.task_id=t.id and e.action='started' and e.next_version=t.version
 left join hotel_private.cleaning_start_targets st on st.start_event_id=e.id
 where t.company_id=c and t.property_id=p and t.status in ('assigned','inProgress') group by u.worker_id
 ), eligible as (
 select distinct g.user_id from public.hotel_department_grants g where g.company_id=c and g.property_id=p and hotel_private.eligible_cleaner(c,p,g.user_id) and not exists(select 1 from hotel_private.workforce_time_off x where x.worker_id=g.user_id and x.status='approved' and x.starts_at<=statement_timestamp() and x.ends_at>statement_timestamp())
 ), ranked as (
 select u.user_id,l.display_name,coalesce(w.active_tasks,0) as active_tasks,coalesce(w.planned_minutes,0) as planned_minutes,exists(select 1 from hotel_private.workforce_shifts sh join hotel_private.workforce_attendance a on a.shift_id=sh.id and a.kind='checkIn' where sh.company_id=c and sh.property_id=p and sh.worker_id=u.user_id and sh.starts_at<=statement_timestamp() and sh.ends_at>statement_timestamp() and a.occurred_at<=statement_timestamp() and not exists(select 1 from hotel_private.workforce_attendance o where o.shift_id=sh.id and o.kind='checkOut')) as checked_in_on_shift
 from eligible u left join workload w on w.worker_id=u.user_id left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=u.user_id
 ), candidates as (
 select t.id as task_id,t.version,r.id as room_id,r.code as room_code,rt.code as type_code,coalesce(x.target_minutes,60) as target_minutes,t.created_at,
 (select min(a.arrival) from hotel_private.reservations b join hotel_private.room_allocations a on a.id=b.allocation_id left join hotel_private.reservation_stays s on s.reservation_id=b.id where b.company_id=c and b.property_id=p and b.room_id=r.id and b.status='confirmed' and a.departure>today and s.reservation_id is null) as next_arrival
 from hotel_private.cleaning_tasks t join hotel_private.rooms r on r.id=t.room_id join hotel_private.room_types rt on rt.id=r.room_type_id
 left join hotel_private.cleaning_type_targets x on x.company_id=c and x.property_id=p and x.room_type_id=rt.id
 join hotel_private.room_readiness v on v.company_id=c and v.property_id=p and v.room_id=r.id and v.state='dirty'
 where t.company_id=c and t.property_id=p and t.status='queued' and r.inventory_status='active' and rt.active
 and not exists(select 1 from hotel_private.reservation_stays s where s.company_id=c and s.property_id=p and s.room_id=r.id and s.checked_out_at is null)
 and not exists(select 1 from hotel_private.maintenance_tickets m where m.company_id=c and m.property_id=p and m.room_id=r.id and m.severity='urgent' and m.status<>'closed')
 ), priority as (
 select q.*,(q.next_arrival is not null and q.next_arrival<=today) as arrival_due from candidates q
 ), type_rows as (
 select rt.id as room_type_id,rt.code as type_code,coalesce(x.target_minutes,60) as target_minutes,coalesce(x.version,0) as version from hotel_private.room_types rt left join hotel_private.cleaning_type_targets x on x.company_id=c and x.property_id=p and x.room_type_id=rt.id where rt.company_id=c and rt.property_id=p and rt.active
 )
 select (select coalesce(jsonb_agg(to_jsonb(y) order by y.arrival_due desc,y.next_arrival nulls last,y.created_at,y.room_code,y.task_id),'[]') from (select * from priority order by arrival_due desc,next_arrival nulls last,created_at,room_code,task_id limit 100) y),
 (select coalesce(jsonb_agg(to_jsonb(y) order by y.checked_in_on_shift desc,y.planned_minutes,y.active_tasks,y.user_id),'[]') from (select * from ranked order by checked_in_on_shift desc,planned_minutes,active_tasks,user_id limit 200) y),
 (select coalesce(jsonb_agg(to_jsonb(y) order by y.type_code,y.room_type_id),'[]') from (select * from type_rows order by type_code,room_type_id limit 100) y),
 (select count(*) from priority),(select count(*) from ranked),(select count(*) from type_rows)
 into items,workers,types,room_count,worker_count,type_count;
 return jsonb_build_object('businessDate',today,'items',items,'workers',workers,'roomTypes',types,'roomCount',room_count,'workerCount',worker_count,'roomTypeCount',type_count);
end $$;

commit;

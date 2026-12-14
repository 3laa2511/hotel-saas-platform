-- B1.4q: audited room-type targets and advisory cleaning dispatch.
begin;
create table hotel_private.cleaning_type_targets(
 company_id uuid not null,property_id uuid not null,room_type_id uuid not null,target_minutes integer not null check(target_minutes between 5 and 240),version bigint not null check(version>0),
 primary key(company_id,property_id,room_type_id),foreign key(company_id,property_id,room_type_id) references hotel_private.room_types(company_id,property_id,id)
);
create table hotel_private.cleaning_target_events(
 company_id uuid not null,property_id uuid not null,room_type_id uuid not null,request_id uuid not null,actor_id uuid not null,
 previous_version bigint not null,next_version bigint not null,target_minutes integer not null check(target_minutes between 5 and 240),reason text not null check(length(btrim(reason)) between 1 and 500),occurred_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,request_id),unique(company_id,property_id,room_type_id,next_version),check(next_version=previous_version+1),
 foreign key(company_id,property_id,room_type_id) references hotel_private.room_types(company_id,property_id,id)
);
create table hotel_private.cleaning_start_targets(
 start_event_id uuid primary key references hotel_private.cleaning_task_events(id),target_minutes integer not null check(target_minutes between 5 and 240)
);
alter table hotel_private.cleaning_type_targets enable row level security;
alter table hotel_private.cleaning_target_events enable row level security;
alter table hotel_private.cleaning_start_targets enable row level security;
revoke all on hotel_private.cleaning_type_targets,hotel_private.cleaning_target_events,hotel_private.cleaning_start_targets from public,anon,authenticated;
create function hotel_private.set_cleaning_target(c uuid,p uuid,rt uuid,req uuid,expected_version bigint,target integer,why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare prior hotel_private.cleaning_target_events%rowtype;v bigint;clean text:=nullif(btrim(why),'');
begin
 if not hotel_private.can_manage_readiness(c,p,true) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if rt is null or req is null or expected_version is null or expected_version<0 or target is null or target not between 5 and 240 or clean is null or length(clean)>500 then raise exception 'invalid_target' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('cleaning-target:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.cleaning_target_events e where e.company_id=c and e.property_id=p and e.request_id=req;
 if found then
  if prior.room_type_id<>rt or prior.actor_id<>auth.uid() or prior.previous_version<>expected_version or prior.target_minutes<>target or prior.reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return rt;
 end if;
 perform 1 from hotel_private.room_types t where t.company_id=c and t.property_id=p and t.id=rt and t.active for update;
 if not found then raise exception 'room_type_unavailable' using errcode='22023';end if;
 select x.version into v from hotel_private.cleaning_type_targets x where x.company_id=c and x.property_id=p and x.room_type_id=rt;
 if coalesce(v,0)<>expected_version then raise exception 'target_version_changed' using errcode='22023';end if;
 insert into hotel_private.cleaning_type_targets values(c,p,rt,target,expected_version+1)
 on conflict(company_id,property_id,room_type_id) do update set target_minutes=excluded.target_minutes,version=excluded.version;
 insert into hotel_private.cleaning_target_events(company_id,property_id,room_type_id,request_id,actor_id,previous_version,next_version,target_minutes,reason) values(c,p,rt,req,auth.uid(),expected_version,expected_version+1,target,clean);
 return rt;
end $$;
create function hotel_private.capture_cleaning_start_target()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.action='started' then
 insert into hotel_private.cleaning_start_targets
 select new.id,coalesce(x.target_minutes,60) from hotel_private.cleaning_tasks t join hotel_private.rooms r on r.id=t.room_id
 left join hotel_private.cleaning_type_targets x on x.company_id=t.company_id and x.property_id=t.property_id and x.room_type_id=r.room_type_id where t.id=new.task_id;
 end if;
 return new;
end $$;
revoke all on function hotel_private.capture_cleaning_start_target() from public,anon,authenticated;
create trigger capture_cleaning_start_target after insert on hotel_private.cleaning_task_events for each row execute function hotel_private.capture_cleaning_start_target();
create function hotel_private.cleaning_dispatch_plan(c uuid,p uuid)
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
 select distinct g.user_id from public.hotel_department_grants g where g.company_id=c and g.property_id=p and hotel_private.eligible_cleaner(c,p,g.user_id)
 ), ranked as (
 select u.user_id,l.display_name,coalesce(w.active_tasks,0) as active_tasks,coalesce(w.planned_minutes,0) as planned_minutes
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
 (select coalesce(jsonb_agg(to_jsonb(y) order by y.planned_minutes,y.active_tasks,y.user_id),'[]') from (select * from ranked order by planned_minutes,active_tasks,user_id limit 200) y),
 (select coalesce(jsonb_agg(to_jsonb(y) order by y.type_code,y.room_type_id),'[]') from (select * from type_rows order by type_code,room_type_id limit 100) y),
 (select count(*) from priority),(select count(*) from ranked),(select count(*) from type_rows)
 into items,workers,types,room_count,worker_count,type_count;
 return jsonb_build_object('businessDate',today,'items',items,'workers',workers,'roomTypes',types,'roomCount',room_count,'workerCount',worker_count,'roomTypeCount',type_count);
end $$;
create or replace function hotel_private.cleaning_task_alerts(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare manager boolean;items jsonb;totals jsonb;stamp timestamptz:=now();
begin
 if not hotel_private.can_manage_readiness(c,p,false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 manager:=hotel_private.can_manage_readiness(c,p,true);
 with current_tasks as (
 select t.id as task_id,t.room_id,r.code as room_code,t.status,t.version,t.assignee_id,
 e.id as assignment_id,e.occurred_at as assigned_at,
 receipt.acknowledged_at,
 started.occurred_at as started_at,coalesce(target.target_minutes,60) as target_minutes
 from hotel_private.cleaning_tasks t join hotel_private.rooms r on r.company_id=t.company_id and r.property_id=t.property_id and r.id=t.room_id
 join hotel_private.cleaning_task_events e on e.id=hotel_private.current_cleaning_assignment(t.id)
 left join hotel_private.cleaning_task_receipts receipt on receipt.assignment_event_id=e.id and receipt.worker_id=case when manager then t.assignee_id else auth.uid() end
 left join hotel_private.cleaning_task_events started on started.task_id=t.id and started.action='started' and started.next_version=t.version
 left join hotel_private.cleaning_start_targets target on target.start_event_id=started.id
 where t.company_id=c and t.property_id=p and t.status in ('assigned','inProgress')
 and (manager or (hotel_private.eligible_cleaner(c,p,auth.uid()) and auth.uid()=any(hotel_private.current_cleaning_roster(t.id))))
 ), alerts as (
 select x.*,case when x.status='assigned' and x.acknowledged_at is null and stamp>=x.assigned_at+interval '15 minutes' then 'receiptOverdue'
 when x.status='assigned' and x.acknowledged_at is null then 'newAssignment'
 when x.status='assigned' and stamp>=x.acknowledged_at+interval '15 minutes' then 'startOverdue'
 when x.status='inProgress' and stamp>=x.started_at+make_interval(mins=>x.target_minutes) then 'cleaningOverdue' end as kind
 from current_tasks x
 ), filtered as (select * from alerts where kind is not null)
 select (select coalesce(jsonb_agg(to_jsonb(x) order by x.assigned_at,x.task_id),'[]') from (select * from filtered order by assigned_at,task_id limit 100) x),
 jsonb_build_object('total',count(*),'newAssignment',count(*) filter(where kind='newAssignment'),'receiptOverdue',count(*) filter(where kind='receiptOverdue'),'startOverdue',count(*) filter(where kind='startOverdue'),'cleaningOverdue',count(*) filter(where kind='cleaningOverdue'))
 into items,totals from filtered;
 return jsonb_build_object('asOf',stamp,'managerView',manager,'items',items,'totals',totals);
end $$;
create or replace function hotel_private.worker_cleaning_alerts(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare manager boolean;items jsonb;totals jsonb;stamp timestamptz:=now();
begin
 if not hotel_private.can_manage_readiness(c,p,false) or not hotel_private.eligible_cleaner(c,p,auth.uid()) then raise exception 'scope_forbidden' using errcode='42501';end if;
 manager:=false;
 with current_tasks as (
 select t.id as task_id,t.room_id,r.code as room_code,t.status,t.version,t.assignee_id,
 e.id as assignment_id,e.occurred_at as assigned_at,
 receipt.acknowledged_at,
 started.occurred_at as started_at,coalesce(target.target_minutes,60) as target_minutes
 from hotel_private.cleaning_tasks t join hotel_private.rooms r on r.company_id=t.company_id and r.property_id=t.property_id and r.id=t.room_id
 join hotel_private.cleaning_task_events e on e.id=hotel_private.current_cleaning_assignment(t.id)
 left join hotel_private.cleaning_task_receipts receipt on receipt.assignment_event_id=e.id and receipt.worker_id=case when manager then t.assignee_id else auth.uid() end
 left join hotel_private.cleaning_task_events started on started.task_id=t.id and started.action='started' and started.next_version=t.version
 left join hotel_private.cleaning_start_targets target on target.start_event_id=started.id
 where t.company_id=c and t.property_id=p and t.status in ('assigned','inProgress')
 and (manager or (hotel_private.eligible_cleaner(c,p,auth.uid()) and auth.uid()=any(hotel_private.current_cleaning_roster(t.id))))
 ), alerts as (
 select x.*,case when x.status='assigned' and x.acknowledged_at is null and stamp>=x.assigned_at+interval '15 minutes' then 'receiptOverdue'
 when x.status='assigned' and x.acknowledged_at is null then 'newAssignment'
 when x.status='assigned' and x.assignee_id=auth.uid() and stamp>=x.acknowledged_at+interval '15 minutes' then 'startOverdue'
 when x.status='inProgress' and stamp>=x.started_at+make_interval(mins=>x.target_minutes) then 'cleaningOverdue' end as kind
 from current_tasks x
 ), filtered as (select * from alerts where kind is not null)
 select (select coalesce(jsonb_agg(to_jsonb(x) order by x.assigned_at,x.task_id),'[]') from (select * from filtered order by assigned_at,task_id limit 100) x),
 jsonb_build_object('total',count(*),'newAssignment',count(*) filter(where kind='newAssignment'),'receiptOverdue',count(*) filter(where kind='receiptOverdue'),'startOverdue',count(*) filter(where kind='startOverdue'),'cleaningOverdue',count(*) filter(where kind='cleaningOverdue'))
 into items,totals from filtered;
 return jsonb_build_object('asOf',stamp,'managerView',manager,'items',items,'totals',totals);
end $$;
revoke all on function hotel_private.set_cleaning_target(uuid,uuid,uuid,uuid,bigint,integer,text) from public,anon,authenticated;
grant execute on function hotel_private.set_cleaning_target(uuid,uuid,uuid,uuid,bigint,integer,text) to authenticated;
create function public.hotel_set_cleaning_target(c uuid,p uuid,rt uuid,req uuid,expected_version bigint,target integer,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.set_cleaning_target(c,p,rt,req,expected_version,target,why) $$;
revoke all on function public.hotel_set_cleaning_target(uuid,uuid,uuid,uuid,bigint,integer,text) from public,anon,authenticated;
grant execute on function public.hotel_set_cleaning_target(uuid,uuid,uuid,uuid,bigint,integer,text) to authenticated;
revoke all on function hotel_private.cleaning_dispatch_plan(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.cleaning_dispatch_plan(uuid,uuid) to authenticated;
create function public.hotel_cleaning_dispatch_plan(c uuid,p uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.cleaning_dispatch_plan(c,p) $$;
revoke all on function public.hotel_cleaning_dispatch_plan(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_cleaning_dispatch_plan(uuid,uuid) to authenticated;
-- Recheck physical eligibility under the same room lock as ordinary assignment.
create function hotel_private.confirm_cleaning_dispatch(c uuid,p uuid,r uuid,task uuid,req uuid,expected_version bigint,worker uuid,why text)
returns uuid language plpgsql security definer set search_path='' as $$
begin
 if not hotel_private.can_manage_readiness(c,p,true) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if r is null or task is null or req is null or worker is null or expected_version is null or expected_version<1 then raise exception 'invalid_dispatch' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('cleaning-task:'||c::text||':'||p::text||':'||req::text,0));
 if exists(select 1 from hotel_private.cleaning_task_events e where e.company_id=c and e.property_id=p and e.request_id=req) then
  return hotel_private.assign_cleaning_team(c,p,r,req,task,expected_version,worker,array[worker],why);
 end if;
 perform 1 from hotel_private.rooms x where x.company_id=c and x.property_id=p and x.id=r for update;
 if not found or not exists(select 1 from hotel_private.rooms x join hotel_private.room_types rt on rt.id=x.room_type_id where x.id=r and x.inventory_status='active' and rt.active)
 or not exists(select 1 from hotel_private.cleaning_tasks t where t.company_id=c and t.property_id=p and t.room_id=r and t.id=task and t.status='queued' and t.version=expected_version)
 or not exists(select 1 from hotel_private.room_readiness v where v.company_id=c and v.property_id=p and v.room_id=r and v.state='dirty')
 or exists(select 1 from hotel_private.maintenance_tickets m where m.company_id=c and m.property_id=p and m.room_id=r and m.severity='urgent' and m.status<>'closed') then raise exception 'dispatch_requires_review' using errcode='22023';end if;
 return hotel_private.assign_cleaning_team(c,p,r,req,task,expected_version,worker,array[worker],why);
end $$;
revoke all on function hotel_private.confirm_cleaning_dispatch(uuid,uuid,uuid,uuid,uuid,bigint,uuid,text) from public,anon,authenticated;
grant execute on function hotel_private.confirm_cleaning_dispatch(uuid,uuid,uuid,uuid,uuid,bigint,uuid,text) to authenticated;
create function public.hotel_confirm_cleaning_dispatch(c uuid,p uuid,r uuid,task uuid,req uuid,expected_version bigint,worker uuid,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.confirm_cleaning_dispatch(c,p,r,task,req,expected_version,worker,why) $$;
revoke all on function public.hotel_confirm_cleaning_dispatch(uuid,uuid,uuid,uuid,uuid,bigint,uuid,text) from public,anon,authenticated;
grant execute on function public.hotel_confirm_cleaning_dispatch(uuid,uuid,uuid,uuid,uuid,bigint,uuid,text) to authenticated;

commit;

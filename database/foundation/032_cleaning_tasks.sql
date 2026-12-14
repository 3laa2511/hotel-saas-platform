-- B1.4c: cleaning task assignment and readiness-linked completion.
begin;
create table hotel_private.cleaning_tasks(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,room_id uuid not null,
 status text not null check(status in ('queued','assigned','inProgress','inspection','completed')),
 assignee_id uuid,version bigint not null default 1 check(version>0),
 created_at timestamptz not null default clock_timestamp(),updated_at timestamptz not null default clock_timestamp(),
 foreign key(company_id,property_id,room_id) references hotel_private.rooms(company_id,property_id,id),
 unique(company_id,property_id,id),
 check((status='queued')=(assignee_id is null))
);
create unique index one_open_cleaning_task_per_room on hotel_private.cleaning_tasks(company_id,property_id,room_id) where status<>'completed';
create table hotel_private.cleaning_task_events(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,task_id uuid not null,
 actor_id uuid not null,request_id uuid,readiness_event_id uuid unique references hotel_private.room_readiness_events(id),
 action text not null check(action in ('queued','assigned','started','cleaned','inspected','rework')),
 previous_version bigint not null check(previous_version>=0),next_version bigint not null check(next_version=previous_version+1),
 assignee_id uuid,reason text not null check(length(btrim(reason)) between 1 and 500),
 occurred_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,request_id),unique(task_id,next_version),
 foreign key(company_id,property_id,task_id) references hotel_private.cleaning_tasks(company_id,property_id,id),
 check((request_id is null)=(readiness_event_id is not null))
);
alter table hotel_private.cleaning_tasks enable row level security;
alter table hotel_private.cleaning_task_events enable row level security;
revoke all on hotel_private.cleaning_tasks,hotel_private.cleaning_task_events from public,anon,authenticated;

create function hotel_private.eligible_cleaner(c uuid,p uuid,u uuid)
returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from public.hotel_memberships m where m.company_id=c and m.user_id=u and m.active)
 and exists(select 1 from public.hotel_department_grants g join public.hotel_departments d on d.company_id=g.company_id and d.property_id=g.property_id and d.id=g.department_id
 where g.company_id=c and g.property_id=p and g.user_id=u and g.role in ('housekeeping','housekeepingManager') and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) and d.code='housekeeping' and d.active)
$$;
revoke all on function hotel_private.eligible_cleaner(uuid,uuid,uuid) from public,anon,authenticated;

-- A dirty room starts a task automatically. Existing room-state RPCs cannot bypass an active task.
create function hotel_private.sync_cleaning_task()
returns trigger language plpgsql security definer set search_path='' as $$
declare t hotel_private.cleaning_tasks%rowtype; next_status text; event_action text; worker uuid; v bigint;
begin
 select * into t from hotel_private.cleaning_tasks x where x.company_id=new.company_id and x.property_id=new.property_id and x.room_id=new.room_id and x.status<>'completed' for update;
 if not found then
  if new.next_state='dirty' then
   insert into hotel_private.cleaning_tasks(company_id,property_id,room_id,status) values(new.company_id,new.property_id,new.room_id,'queued') returning * into t;
   insert into hotel_private.cleaning_task_events(company_id,property_id,task_id,actor_id,readiness_event_id,action,previous_version,next_version,reason)
   values(new.company_id,new.property_id,t.id,new.actor_id,new.id,'queued',0,1,new.reason);
  end if;
  return new;
 end if;
 worker:=t.assignee_id;
 if new.next_state='cleaned' then
  if t.status<>'inProgress' or t.assignee_id is distinct from new.actor_id or not hotel_private.eligible_cleaner(new.company_id,new.property_id,new.actor_id) then raise exception 'assigned_cleaner_must_complete_task' using errcode='22023';end if;
  next_status:='inspection';event_action:='cleaned';
 elsif new.next_state='ready' then
  if t.status<>'inspection' or not hotel_private.can_manage_readiness(new.company_id,new.property_id,true) then raise exception 'task_inspection_required' using errcode='22023';end if;
  next_status:='completed';event_action:='inspected';
 else
  if t.status<>'inspection' or not hotel_private.can_manage_readiness(new.company_id,new.property_id,true) then raise exception 'task_rework_requires_inspection' using errcode='22023';end if;
  next_status:='queued';event_action:='rework';worker:=null;
 end if;
 v:=t.version+1;
 update hotel_private.cleaning_tasks x set status=next_status,assignee_id=worker,version=v,updated_at=clock_timestamp() where x.id=t.id;
 insert into hotel_private.cleaning_task_events(company_id,property_id,task_id,actor_id,readiness_event_id,action,previous_version,next_version,assignee_id,reason)
 values(new.company_id,new.property_id,t.id,new.actor_id,new.id,event_action,t.version,v,worker,new.reason);
 return new;
end $$;
revoke all on function hotel_private.sync_cleaning_task() from public,anon,authenticated;
create trigger sync_cleaning_task after insert on hotel_private.room_readiness_events for each row execute function hotel_private.sync_cleaning_task();

-- Assignment creates a task for an existing dirty/unverified room, or assigns/reassigns an open task.
-- All writes acquire the physical room lock before the task lock.
create function hotel_private.record_cleaning_task(c uuid,p uuid,r uuid,req uuid,expected_task uuid,expected_version bigint,op text,worker uuid,why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); prior hotel_private.cleaning_task_events%rowtype;t hotel_private.cleaning_tasks%rowtype; state text; clean text:=nullif(btrim(why),'');v bigint;event_action text;
begin
 if not hotel_private.can_manage_readiness(c,p,op='assign') then raise exception 'scope_forbidden' using errcode='42501';end if;
 if r is null or req is null or expected_version is null or expected_version<0 or (expected_task is null)<>(expected_version=0) or op is null or op not in ('assign','start') or (op='assign')<>(worker is not null) or clean is null or length(clean)>500 then raise exception 'invalid_task_action' using errcode='22023';end if;
 event_action:=case when op='assign' then 'assigned' else 'started' end;
 perform pg_advisory_xact_lock(hashtextextended('cleaning-task:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.cleaning_task_events e where e.company_id=c and e.property_id=p and e.request_id=req;
 if found then
  if prior.actor_id<>actor or (expected_task is not null and prior.task_id<>expected_task) or prior.action<>event_action or prior.previous_version<>expected_version or prior.reason<>clean or (op='assign' and prior.assignee_id is distinct from worker)
  or not exists(select 1 from hotel_private.cleaning_tasks x where x.id=prior.task_id and x.room_id=r) then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return prior.task_id;
 end if;
 perform 1 from hotel_private.rooms x where x.company_id=c and x.property_id=p and x.id=r for update;
 if not found or exists(select 1 from hotel_private.reservation_stays s where s.company_id=c and s.property_id=p and s.room_id=r and s.checked_out_at is null) then raise exception 'room_unavailable' using errcode='22023';end if;
 select x.state into state from hotel_private.room_readiness x where x.company_id=c and x.property_id=p and x.room_id=r;
 if coalesce(state,'unknown') not in ('dirty','unknown') then raise exception 'room_not_due_for_cleaning' using errcode='22023';end if;
 select * into t from hotel_private.cleaning_tasks x where x.company_id=c and x.property_id=p and x.room_id=r and x.status<>'completed' for update;
 if t.id is distinct from expected_task or coalesce(t.version,0)<>expected_version then raise exception 'task_version_changed' using errcode='22023';end if;
 v:=expected_version+1;
 if op='assign' then
  if not hotel_private.eligible_cleaner(c,p,worker) or (t.id is not null and t.status not in ('queued','assigned','inProgress')) then raise exception 'invalid_assignment' using errcode='22023';end if;
  if t.id is null then
   insert into hotel_private.cleaning_tasks(company_id,property_id,room_id,status,assignee_id) values(c,p,r,'assigned',worker) returning * into t;
  else
   update hotel_private.cleaning_tasks x set status='assigned',assignee_id=worker,version=v,updated_at=clock_timestamp() where x.id=t.id returning * into t;
  end if;
 else
  if t.id is null or t.status<>'assigned' or t.assignee_id is distinct from actor or not hotel_private.eligible_cleaner(c,p,actor) then raise exception 'assigned_cleaner_required' using errcode='22023';end if;
  update hotel_private.cleaning_tasks x set status='inProgress',version=v,updated_at=clock_timestamp() where x.id=t.id returning * into t;
 end if;
 insert into hotel_private.cleaning_task_events(company_id,property_id,task_id,actor_id,request_id,action,previous_version,next_version,assignee_id,reason)
 values(c,p,t.id,actor,req,event_action,expected_version,v,t.assignee_id,clean);
 return t.id;
end $$;

create function hotel_private.cleaning_task_worklist(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare supervisor boolean; items jsonb; workers jsonb; candidates jsonb:='[]'::jsonb; total bigint;
begin
 if not hotel_private.can_manage_readiness(c,p,false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 supervisor:=hotel_private.can_manage_readiness(c,p,true);
 select count(*) into total from hotel_private.cleaning_tasks t where t.company_id=c and t.property_id=p and (supervisor or t.assignee_id=auth.uid()) and (t.status<>'completed' or t.updated_at>=now()-interval '7 days');
 select coalesce(jsonb_agg(to_jsonb(x) order by x.priority,x.room_code,x.id),'[]'::jsonb) into items from (
 select t.id,t.room_id,r.code as room_code,t.status,t.assignee_id,t.version,coalesce(v.version,0) as readiness_version,coalesce(v.state,'unknown') as readiness_state,
 t.updated_at,(t.assignee_id=auth.uid()) is true as assigned_to_me,
 case t.status when 'queued' then 0 when 'inspection' then 1 when 'inProgress' then 2 when 'assigned' then 3 else 4 end as priority
 from hotel_private.cleaning_tasks t join hotel_private.rooms r on r.company_id=t.company_id and r.property_id=t.property_id and r.id=t.room_id
 left join hotel_private.room_readiness v on v.company_id=t.company_id and v.property_id=t.property_id and v.room_id=t.room_id
 where t.company_id=c and t.property_id=p and (supervisor or t.assignee_id=auth.uid()) and (t.status<>'completed' or t.updated_at>=now()-interval '7 days')
 order by priority,r.code,t.id limit 200) x;
 if supervisor then
  select coalesce(jsonb_agg(x.user_id order by x.user_id),'[]'::jsonb) into workers from (
   select distinct g.user_id from public.hotel_department_grants g where g.company_id=c and g.property_id=p and hotel_private.eligible_cleaner(c,p,g.user_id) order by g.user_id limit 200) x;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.room_code,x.room_id),'[]'::jsonb) into candidates from (
   select r.id as room_id,r.code as room_code,coalesce(v.state,'unknown') as readiness_state from hotel_private.rooms r left join hotel_private.room_readiness v on v.company_id=r.company_id and v.property_id=r.property_id and v.room_id=r.id
   where r.company_id=c and r.property_id=p and coalesce(v.state,'unknown') in ('dirty','unknown') and not exists(select 1 from hotel_private.cleaning_tasks t where t.room_id=r.id and t.status<>'completed') and not exists(select 1 from hotel_private.reservation_stays s where s.room_id=r.id and s.checked_out_at is null) order by r.code,r.id limit 200) x;
 else workers:='[]'::jsonb;end if;
 return jsonb_build_object('items',items,'workers',workers,'candidates',candidates,'canAssign',supervisor,'taskCount',total);
end $$;
revoke all on function hotel_private.record_cleaning_task(uuid,uuid,uuid,uuid,uuid,bigint,text,uuid,text),hotel_private.cleaning_task_worklist(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.record_cleaning_task(uuid,uuid,uuid,uuid,uuid,bigint,text,uuid,text),hotel_private.cleaning_task_worklist(uuid,uuid) to authenticated;
create function public.hotel_record_cleaning_task(c uuid,p uuid,r uuid,req uuid,expected_task uuid,expected_version bigint,op text,worker uuid,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.record_cleaning_task(c,p,r,req,expected_task,expected_version,op,worker,why) $$;
create function public.hotel_cleaning_task_worklist(c uuid,p uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.cleaning_task_worklist(c,p) $$;
revoke all on function public.hotel_record_cleaning_task(uuid,uuid,uuid,uuid,uuid,bigint,text,uuid,text),public.hotel_cleaning_task_worklist(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_record_cleaning_task(uuid,uuid,uuid,uuid,uuid,bigint,text,uuid,text),public.hotel_cleaning_task_worklist(uuid,uuid) to authenticated;
commit;

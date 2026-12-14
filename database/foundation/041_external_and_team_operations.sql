-- B1.4l: external providers and team cleaning, with immutable execution evidence.
begin;
create table hotel_private.external_maintenance_assignments(
 ticket_id uuid primary key,company_id uuid not null,property_id uuid not null,provider_name text not null check(length(btrim(provider_name)) between 1 and 160),
 technician_name text not null check(length(btrim(technician_name)) between 1 and 160),
 request_id uuid not null,assigned_by uuid not null,expected_ticket_version bigint not null,target_hours integer not null check(target_hours between 1 and 168),
 reason text not null check(length(btrim(reason)) between 1 and 500),assigned_at timestamptz not null,due_at timestamptz not null,
 unique(company_id,property_id,request_id),foreign key(company_id,property_id,ticket_id) references hotel_private.maintenance_tickets(company_id,property_id,id)
);
alter table hotel_private.external_maintenance_assignments enable row level security;
revoke all on hotel_private.external_maintenance_assignments from public,anon,authenticated;
create function hotel_private.guard_external_internal_assignment()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from hotel_private.external_maintenance_assignments x where x.ticket_id=new.ticket_id) then raise exception 'external_provider_already_assigned' using errcode='22023';end if;
 return new;
end $$;
revoke all on function hotel_private.guard_external_internal_assignment() from public,anon,authenticated;
create trigger guard_external_internal_assignment before insert or update on hotel_private.maintenance_assignments for each row execute function hotel_private.guard_external_internal_assignment();
create function hotel_private.assign_external_maintenance(c uuid,p uuid,ticket uuid,req uuid,expected_version bigint,provider text,technician text,hours integer,why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare t hotel_private.maintenance_tickets%rowtype;a hotel_private.external_maintenance_assignments%rowtype;stamp timestamptz;clean text:=nullif(btrim(why),'');vendor text:=nullif(btrim(provider),'');person text:=nullif(btrim(technician),'');
begin
 if not hotel_private.can_manage_maintenance(c,p,false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if ticket is null or req is null or expected_version is null or expected_version<1 or hours is null or hours not between 1 and 168 or vendor is null or length(vendor)>160 or person is null or length(person)>160 or clean is null or length(clean)>500 then raise exception 'invalid_external_assignment' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('external-maintenance:'||c::text||':'||p::text||':'||req::text,0));
 select * into a from hotel_private.external_maintenance_assignments x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if a.ticket_id<>ticket or a.assigned_by<>auth.uid() or a.expected_ticket_version<>expected_version or a.provider_name<>vendor or a.technician_name<>person or a.target_hours<>hours or a.reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return ticket;
 end if;
 select * into t from hotel_private.maintenance_tickets x where x.company_id=c and x.property_id=p and x.id=ticket;
 if not found then raise exception 'ticket_unavailable' using errcode='22023';end if;
 perform 1 from hotel_private.rooms r where r.company_id=c and r.property_id=p and r.id=t.room_id for update;
 select * into t from hotel_private.maintenance_tickets x where x.id=ticket for update;
 if t.status<>'reported' or t.version<>expected_version or exists(select 1 from hotel_private.maintenance_assignments x where x.ticket_id=ticket) or exists(select 1 from hotel_private.external_maintenance_assignments x where x.ticket_id=ticket) then raise exception 'assignment_requires_review' using errcode='22023';end if;
 stamp:=clock_timestamp();
 insert into hotel_private.external_maintenance_assignments values(ticket,c,p,vendor,person,req,auth.uid(),expected_version,hours,clean,stamp,stamp+make_interval(hours=>hours));
 return ticket;
end $$;
create function hotel_private.external_maintenance_worklist(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare items jsonb;total bigint;
begin
 if not hotel_private.can_manage_maintenance(c,p,false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select count(*) into total from hotel_private.maintenance_tickets t where t.company_id=c and t.property_id=p and (t.status<>'closed' or t.updated_at>=now()-interval '7 days') and not exists(select 1 from hotel_private.maintenance_assignments a where a.ticket_id=t.id);
 select coalesce(jsonb_agg(to_jsonb(x) order by x.priority,x.room_code,x.id),'[]') into items from (
 select t.id,t.room_id,r.code as room_code,t.description,t.status,t.version,a.provider_name,a.technician_name,a.assigned_at,a.due_at,
 (a.due_at<now() and t.status in ('reported','inProgress')) is true as overdue,
 (select e.occurred_at from hotel_private.maintenance_ticket_events e where e.ticket_id=t.id and e.action='repair') as repair_recorded_at,
 (select e.actor_id from hotel_private.maintenance_ticket_events e where e.ticket_id=t.id and e.action='repair') as recorded_by,
 case when t.status='closed' then 2 when t.severity='urgent' then 0 else 1 end as priority
 from hotel_private.maintenance_tickets t join hotel_private.rooms r on r.id=t.room_id left join hotel_private.external_maintenance_assignments a on a.ticket_id=t.id
 where t.company_id=c and t.property_id=p and (t.status<>'closed' or t.updated_at>=now()-interval '7 days') and not exists(select 1 from hotel_private.maintenance_assignments i where i.ticket_id=t.id)
 order by priority,r.code,t.id limit 200) x;
 return jsonb_build_object('items',items,'ticketCount',total);
end $$;

create table hotel_private.cleaning_team_rosters(
 assignment_event_id uuid primary key references hotel_private.cleaning_task_events(id),members uuid[] not null check(cardinality(members) between 1 and 10)
);
create table hotel_private.cleaning_team_attestations(
 start_event_id uuid primary key references hotel_private.cleaning_task_events(id),
 company_id uuid not null,property_id uuid not null,request_id uuid not null,confirmed_by uuid not null,
 actual_members uuid[] not null check(cardinality(actual_members) between 1 and 10),reason text not null,
 unique(company_id,property_id,request_id)
);
alter table hotel_private.cleaning_team_rosters enable row level security;
alter table hotel_private.cleaning_team_attestations enable row level security;
revoke all on hotel_private.cleaning_team_rosters,hotel_private.cleaning_team_attestations from public,anon,authenticated;
create function hotel_private.assign_cleaning_team(c uuid,p uuid,r uuid,req uuid,expected_task uuid,expected_version bigint,lead uuid,members uuid[],why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare canonical uuid[];prior uuid;task_id uuid;event_id uuid;
begin
 if not hotel_private.can_manage_readiness(c,p,true) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if req is null or lead is null or members is null or cardinality(members) not between 1 and 10 or array_position(members,null) is not null or not lead=any(members) then raise exception 'invalid_team' using errcode='22023';end if;
 select array_agg(distinct u order by u) into canonical from unnest(members) u;
 if cardinality(canonical)<>cardinality(members) or exists(select 1 from unnest(canonical) u where not hotel_private.eligible_cleaner(c,p,u)) then raise exception 'invalid_team' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('cleaning-task:'||c::text||':'||p::text||':'||req::text,0));
 select e.id into prior from hotel_private.cleaning_task_events e where e.company_id=c and e.property_id=p and e.request_id=req;
 if prior is not null and not exists(select 1 from hotel_private.cleaning_team_rosters x where x.assignment_event_id=prior and x.members=canonical) then raise exception 'team_replay_conflict' using errcode='22023';end if;
 task_id:=hotel_private.record_cleaning_task(c,p,r,req,expected_task,expected_version,'assign',lead,why);
 select e.id into event_id from hotel_private.cleaning_task_events e where e.company_id=c and e.property_id=p and e.request_id=req;
 insert into hotel_private.cleaning_team_rosters values(event_id,canonical) on conflict do nothing;
 return task_id;
end $$;
create function hotel_private.guard_team_completion()
returns trigger language plpgsql security definer set search_path='' as $$
declare start_id uuid;roster uuid[];
begin
 if new.action<>'cleaned' then return new;end if;
 select e.id into start_id from hotel_private.cleaning_task_events e where e.task_id=new.task_id and e.action='started' and e.next_version=new.previous_version;
 select r.members into roster from hotel_private.cleaning_task_events e join hotel_private.cleaning_team_rosters r on r.assignment_event_id=e.id where e.task_id=new.task_id and e.action='assigned' and e.next_version=new.previous_version-1;
 if cardinality(roster)>1 and not exists(select 1 from hotel_private.cleaning_team_attestations a where a.start_event_id=start_id and a.confirmed_by=new.actor_id) then raise exception 'team_attestation_required' using errcode='22023';end if;
 return new;
end $$;
revoke all on function hotel_private.guard_team_completion() from public,anon,authenticated;
create trigger guard_team_completion before insert on hotel_private.cleaning_task_events for each row execute function hotel_private.guard_team_completion();
create function hotel_private.complete_cleaning_team(c uuid,p uuid,r uuid,task uuid,req uuid,expected_version bigint,readiness_version bigint,actual uuid[],why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare t hotel_private.cleaning_tasks%rowtype;start_id uuid;roster uuid[];canonical uuid[];prior hotel_private.cleaning_team_attestations%rowtype;clean text:=nullif(btrim(why),'');
begin
 if not hotel_private.can_manage_readiness(c,p,false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if req is null or task is null or actual is null or cardinality(actual) not between 1 and 10 or array_position(actual,null) is not null or clean is null or length(clean)>500 then raise exception 'invalid_team_completion' using errcode='22023';end if;
 select array_agg(distinct u order by u) into canonical from unnest(actual) u;
 if cardinality(canonical)<>cardinality(actual) or not auth.uid()=any(canonical) then raise exception 'invalid_team_completion' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('team-completion:'||c::text||':'||p::text||':'||req::text,0));
 perform pg_advisory_xact_lock(hashtextextended('room-readiness:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.cleaning_team_attestations a where a.company_id=c and a.property_id=p and a.request_id=req;
 if found then
  if prior.confirmed_by<>auth.uid() or prior.actual_members<>canonical or prior.reason<>clean or not exists(select 1 from hotel_private.cleaning_task_events e where e.id=prior.start_event_id and e.task_id=task and e.next_version=expected_version) then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return hotel_private.record_room_readiness(c,p,r,req,readiness_version,'cleaned',clean);
 end if;
 perform 1 from hotel_private.rooms x where x.company_id=c and x.property_id=p and x.id=r for update;
 select * into t from hotel_private.cleaning_tasks x where x.company_id=c and x.property_id=p and x.room_id=r and x.id=task for update;
 if not found or t.status<>'inProgress' or t.version<>expected_version or t.assignee_id is distinct from auth.uid() then raise exception 'task_changed' using errcode='22023';end if;
 select e.id into start_id from hotel_private.cleaning_task_events e where e.task_id=task and e.action='started' and e.next_version=t.version;
 select x.members into roster from hotel_private.cleaning_task_events e join hotel_private.cleaning_team_rosters x on x.assignment_event_id=e.id where e.task_id=task and e.action='assigned' and e.next_version=t.version-1;
 if start_id is null or roster is null or not canonical<@roster then raise exception 'invalid_team_completion' using errcode='22023';end if;
 insert into hotel_private.cleaning_team_attestations values(start_id,c,p,req,auth.uid(),canonical,clean);
 return hotel_private.record_room_readiness(c,p,r,req,readiness_version,'cleaned',clean);
end $$;
-- Scoped display labels are entered by authorized managers; IDs remain authoritative.
create table hotel_private.operational_staff_labels(
 company_id uuid not null,property_id uuid not null,user_id uuid not null,display_name text not null check(length(btrim(display_name)) between 1 and 160),
 registered_by uuid not null,registered_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,user_id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
alter table hotel_private.operational_staff_labels enable row level security;
revoke all on hotel_private.operational_staff_labels from public,anon,authenticated;
create function hotel_private.operational_label_eligible(c uuid,p uuid,u uuid)
returns boolean language sql stable security invoker set search_path='' as $$
 select (hotel_private.can_manage_readiness(c,p,true) and hotel_private.eligible_cleaner(c,p,u))
 or (hotel_private.can_manage_maintenance(c,p,false) and hotel_private.is_maintenance_technician(c,p,u))
 or (u=auth.uid() and (hotel_private.can_manage_readiness(c,p,true) or hotel_private.can_manage_maintenance(c,p,false)))
$$;
revoke all on function hotel_private.operational_label_eligible(uuid,uuid,uuid) from public,anon,authenticated;
create function hotel_private.register_operational_staff_label(c uuid,p uuid,u uuid,label text)
returns uuid language plpgsql security definer set search_path='' as $$
declare clean text:=nullif(btrim(label),'');prior text;
begin
 if u is null or clean is null or length(clean)>160 then raise exception 'invalid_staff_label' using errcode='22023';end if;
 if not hotel_private.operational_label_eligible(c,p,u) then raise exception 'scope_forbidden' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended('operational-label:'||c::text||':'||p::text||':'||u::text,0));
 select x.display_name into prior from hotel_private.operational_staff_labels x where x.company_id=c and x.property_id=p and x.user_id=u;
 if found then if prior<>clean then raise exception 'staff_label_already_registered' using errcode='22023';end if;return u;end if;
 insert into hotel_private.operational_staff_labels(company_id,property_id,user_id,display_name,registered_by) values(c,p,u,clean,auth.uid());
 return u;
end $$;
create function hotel_private.operational_staff_directory(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare items jsonb;
begin
 if not (hotel_private.can_manage_readiness(c,p,true) or hotel_private.can_manage_maintenance(c,p,false)) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.user_id),'[]') into items from (select m.user_id,l.display_name from public.hotel_memberships m left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=m.user_id where m.company_id=c and hotel_private.operational_label_eligible(c,p,m.user_id) order by m.user_id limit 200) x;
 return jsonb_build_object('items',items);
end $$;
revoke all on function hotel_private.register_operational_staff_label(uuid,uuid,uuid,text),hotel_private.operational_staff_directory(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.register_operational_staff_label(uuid,uuid,uuid,text),hotel_private.operational_staff_directory(uuid,uuid) to authenticated;
create function public.hotel_register_operational_staff_label(c uuid,p uuid,u uuid,label text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.register_operational_staff_label(c,p,u,label) $$;
create function public.hotel_operational_staff_directory(c uuid,p uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.operational_staff_directory(c,p) $$;
revoke all on function public.hotel_register_operational_staff_label(uuid,uuid,uuid,text),public.hotel_operational_staff_directory(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_register_operational_staff_label(uuid,uuid,uuid,text),public.hotel_operational_staff_directory(uuid,uuid) to authenticated;

create function hotel_private.cleaning_execution_history(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare items jsonb;total bigint;
begin
 if not hotel_private.can_manage_readiness(c,p,true) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select count(*) into total from hotel_private.cleaning_task_events e where e.company_id=c and e.property_id=p and e.action='cleaned';
 select coalesce(jsonb_agg(to_jsonb(x) order by x.finished_at desc,x.event_id),'[]') into items from (
 select e.id as event_id,t.id as task_id,r.code as room_code,st.occurred_at as started_at,e.occurred_at as finished_at,
 round(extract(epoch from e.occurred_at-st.occurred_at)/60,2) as elapsed_minutes,
 coalesce(a.actual_members,array[e.actor_id]) as actual_members,(select coalesce(jsonb_agg(jsonb_build_object('id',u,'name',l.display_name) order by u),'[]') from unnest(coalesce(a.actual_members,array[e.actor_id])) u left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=u) as participants,e.actor_id as recorded_by,ins.actor_id as inspected_by,(select l.display_name from hotel_private.operational_staff_labels l where l.company_id=c and l.property_id=p and l.user_id=ins.actor_id) as inspector_name,ins.occurred_at as inspected_at,
 case when ins.action='inspected' then 'approved' when ins.action='rework' then 'rework' else 'pending' end as inspection
 from hotel_private.cleaning_task_events e join hotel_private.cleaning_tasks t on t.id=e.task_id join hotel_private.rooms r on r.id=t.room_id
 join hotel_private.cleaning_task_events st on st.task_id=t.id and st.action='started' and st.next_version=e.previous_version
 left join hotel_private.cleaning_team_attestations a on a.start_event_id=st.id
 left join hotel_private.cleaning_task_events ins on ins.task_id=t.id and ins.previous_version=e.next_version and ins.action in ('inspected','rework')
 where e.company_id=c and e.property_id=p and e.action='cleaned' order by e.occurred_at desc,e.id limit 200) x;
 return jsonb_build_object('items',items,'executionCount',total);
end $$;
-- Public wrappers retain existing self-scoped roles and private tables.
revoke all on function hotel_private.assign_external_maintenance(uuid,uuid,uuid,uuid,bigint,text,text,integer,text) from public,anon,authenticated;
grant execute on function hotel_private.assign_external_maintenance(uuid,uuid,uuid,uuid,bigint,text,text,integer,text) to authenticated;
create function public.hotel_assign_external_maintenance(c uuid,p uuid,ticket uuid,req uuid,expected_version bigint,provider text,technician text,hours integer,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.assign_external_maintenance(c,p,ticket,req,expected_version,provider,technician,hours,why) $$;
revoke all on function public.hotel_assign_external_maintenance(uuid,uuid,uuid,uuid,bigint,text,text,integer,text) from public,anon,authenticated;
grant execute on function public.hotel_assign_external_maintenance(uuid,uuid,uuid,uuid,bigint,text,text,integer,text) to authenticated;
revoke all on function hotel_private.external_maintenance_worklist(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.external_maintenance_worklist(uuid,uuid) to authenticated;
create function public.hotel_external_maintenance_worklist(c uuid,p uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.external_maintenance_worklist(c,p) $$;
revoke all on function public.hotel_external_maintenance_worklist(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_external_maintenance_worklist(uuid,uuid) to authenticated;
revoke all on function hotel_private.assign_cleaning_team(uuid,uuid,uuid,uuid,uuid,bigint,uuid,uuid[],text) from public,anon,authenticated;
grant execute on function hotel_private.assign_cleaning_team(uuid,uuid,uuid,uuid,uuid,bigint,uuid,uuid[],text) to authenticated;
create function public.hotel_assign_cleaning_team(c uuid,p uuid,r uuid,req uuid,expected_task uuid,expected_version bigint,lead uuid,members uuid[],why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.assign_cleaning_team(c,p,r,req,expected_task,expected_version,lead,members,why) $$;
revoke all on function public.hotel_assign_cleaning_team(uuid,uuid,uuid,uuid,uuid,bigint,uuid,uuid[],text) from public,anon,authenticated;
grant execute on function public.hotel_assign_cleaning_team(uuid,uuid,uuid,uuid,uuid,bigint,uuid,uuid[],text) to authenticated;
revoke all on function hotel_private.complete_cleaning_team(uuid,uuid,uuid,uuid,uuid,bigint,bigint,uuid[],text) from public,anon,authenticated;
grant execute on function hotel_private.complete_cleaning_team(uuid,uuid,uuid,uuid,uuid,bigint,bigint,uuid[],text) to authenticated;
create function public.hotel_complete_cleaning_team(c uuid,p uuid,r uuid,task uuid,req uuid,expected_version bigint,readiness_version bigint,actual uuid[],why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.complete_cleaning_team(c,p,r,task,req,expected_version,readiness_version,actual,why) $$;
revoke all on function public.hotel_complete_cleaning_team(uuid,uuid,uuid,uuid,uuid,bigint,bigint,uuid[],text) from public,anon,authenticated;
grant execute on function public.hotel_complete_cleaning_team(uuid,uuid,uuid,uuid,uuid,bigint,bigint,uuid[],text) to authenticated;
revoke all on function hotel_private.cleaning_execution_history(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.cleaning_execution_history(uuid,uuid) to authenticated;
create function public.hotel_cleaning_execution_history(c uuid,p uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.cleaning_execution_history(c,p) $$;
revoke all on function public.hotel_cleaning_execution_history(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_cleaning_execution_history(uuid,uuid) to authenticated;
create function hotel_private.current_cleaning_roster(task uuid)
returns uuid[] language sql stable security invoker set search_path='' as $$
 select coalesce((select coalesce(r.members,array[e.assignee_id]) from hotel_private.cleaning_task_events e left join hotel_private.cleaning_team_rosters r on r.assignment_event_id=e.id where e.task_id=t.id and e.action='assigned' order by e.next_version desc limit 1),array[t.assignee_id]) from hotel_private.cleaning_tasks t where t.id=task and t.assignee_id is not null
$$;
revoke all on function hotel_private.current_cleaning_roster(uuid) from public,anon,authenticated;
create or replace function hotel_private.cleaning_task_worklist(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare supervisor boolean; items jsonb; workers jsonb; candidates jsonb:='[]'::jsonb; total bigint;
begin
 if not hotel_private.can_manage_readiness(c,p,false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 supervisor:=hotel_private.can_manage_readiness(c,p,true);
 select count(*) into total from hotel_private.cleaning_tasks t where t.company_id=c and t.property_id=p and (supervisor or t.assignee_id=auth.uid() or auth.uid()=any(hotel_private.current_cleaning_roster(t.id))) and (t.status<>'completed' or t.updated_at>=now()-interval '7 days');
 select coalesce(jsonb_agg(to_jsonb(x) order by x.priority,x.room_code,x.id),'[]'::jsonb) into items from (
 select t.id,t.room_id,r.code as room_code,t.status,t.assignee_id,t.version,coalesce(v.version,0) as readiness_version,coalesce(v.state,'unknown') as readiness_state,
 t.updated_at,(t.assignee_id=auth.uid()) is true as assigned_to_me,coalesce(hotel_private.current_cleaning_roster(t.id),'{}'::uuid[]) as team_members,(select coalesce(jsonb_agg(jsonb_build_object('id',u,'name',l.display_name) order by u),'[]') from unnest(hotel_private.current_cleaning_roster(t.id)) u left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=u) as team_labels,(auth.uid()=any(hotel_private.current_cleaning_roster(t.id))) is true as team_member,
 case t.status when 'queued' then 0 when 'inspection' then 1 when 'inProgress' then 2 when 'assigned' then 3 else 4 end as priority
 from hotel_private.cleaning_tasks t join hotel_private.rooms r on r.company_id=t.company_id and r.property_id=t.property_id and r.id=t.room_id
 left join hotel_private.room_readiness v on v.company_id=t.company_id and v.property_id=t.property_id and v.room_id=t.room_id
 where t.company_id=c and t.property_id=p and (supervisor or t.assignee_id=auth.uid() or auth.uid()=any(hotel_private.current_cleaning_roster(t.id))) and (t.status<>'completed' or t.updated_at>=now()-interval '7 days')
 order by priority,r.code,t.id limit 200) x;
 if supervisor then
  select coalesce(jsonb_agg(x.user_id order by x.user_id),'[]'::jsonb) into workers from (
   select distinct g.user_id from public.hotel_department_grants g where g.company_id=c and g.property_id=p and hotel_private.eligible_cleaner(c,p,g.user_id) order by g.user_id limit 200) x;
  select coalesce(jsonb_agg(to_jsonb(x) order by x.room_code,x.room_id),'[]'::jsonb) into candidates from (
   select r.id as room_id,r.code as room_code,coalesce(v.state,'unknown') as readiness_state from hotel_private.rooms r left join hotel_private.room_readiness v on v.company_id=r.company_id and v.property_id=r.property_id and v.room_id=r.id
   where r.company_id=c and r.property_id=p and coalesce(v.state,'unknown') in ('dirty','unknown') and not exists(select 1 from hotel_private.cleaning_tasks t where t.room_id=r.id and t.status<>'completed') and not exists(select 1 from hotel_private.reservation_stays s where s.room_id=r.id and s.checked_out_at is null) order by r.code,r.id limit 200) x;
 else workers:='[]'::jsonb;end if;
 return jsonb_build_object('items',items,'workers',workers,'candidates',candidates,'workerLabels',case when supervisor then (select coalesce(jsonb_agg(jsonb_build_object('id',l.user_id,'name',l.display_name) order by l.user_id),'[]') from hotel_private.operational_staff_labels l where l.company_id=c and l.property_id=p and hotel_private.eligible_cleaner(c,p,l.user_id)) else '[]'::jsonb end,'canAssign',supervisor,'taskCount',total);
end $$;

create or replace function hotel_private.maintenance_assignment_worklist(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare manager boolean;items jsonb;workers jsonb:='[]';total bigint;
begin
 manager:=hotel_private.can_manage_maintenance(c,p,false);
 if not hotel_private.current_session_exists() or (not manager and not hotel_private.is_maintenance_technician(c,p,auth.uid())) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select count(*) into total from hotel_private.maintenance_tickets t left join hotel_private.maintenance_assignments a on a.ticket_id=t.id where t.company_id=c and t.property_id=p and not exists(select 1 from hotel_private.external_maintenance_assignments z where z.ticket_id=t.id) and (manager or a.technician_id=auth.uid()) and (t.status<>'closed' or t.updated_at>=now()-interval '7 days');
 select coalesce(jsonb_agg(to_jsonb(x) order by x.priority,x.room_code,x.id),'[]') into items from (
 select t.id,t.room_id,r.code as room_code,t.description,t.status,t.severity,t.version,coalesce(a.version,0) as assignment_version,a.technician_id,a.due_at,
 (a.technician_id=auth.uid()) is true as assigned_to_me,(a.due_at<now() and t.status in ('reported','inProgress')) is true as overdue,
 case when a.due_at<now() and t.status in ('reported','inProgress') then 0 when t.severity='urgent' and t.status<>'closed' then 1 when t.status='closed' then 3 else 2 end as priority
 from hotel_private.maintenance_tickets t join hotel_private.rooms r on r.id=t.room_id left join hotel_private.maintenance_assignments a on a.ticket_id=t.id
 where t.company_id=c and t.property_id=p and not exists(select 1 from hotel_private.external_maintenance_assignments z where z.ticket_id=t.id) and (manager or a.technician_id=auth.uid()) and (t.status<>'closed' or t.updated_at>=now()-interval '7 days')
 order by priority,r.code,t.id limit 200) x;
 if manager then select coalesce(jsonb_agg(x.user_id order by x.user_id),'[]') into workers from (select distinct g.user_id from public.hotel_limited_grants g where g.company_id=c and g.property_id=p and hotel_private.is_maintenance_technician(c,p,g.user_id) order by g.user_id limit 200) x;end if;
 return jsonb_build_object('items',items,'workers',workers,'canAssign',manager,'ticketCount',total);
end $$;

commit;

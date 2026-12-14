-- B1.4k: scoped technician assignment, deadline and evidence-based repair performance.
begin;
create table hotel_private.maintenance_assignments(
 ticket_id uuid primary key,company_id uuid not null,property_id uuid not null,technician_id uuid not null,
 version bigint not null check(version>0),assigned_at timestamptz not null,due_at timestamptz not null,
 foreign key(company_id,property_id,ticket_id) references hotel_private.maintenance_tickets(company_id,property_id,id),
 check(due_at>assigned_at)
);
create table hotel_private.maintenance_assignment_events(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,ticket_id uuid not null,
 request_id uuid not null,actor_id uuid not null,technician_id uuid not null,previous_version bigint not null,next_version bigint not null,
 expected_ticket_version bigint not null,target_hours integer not null check(target_hours between 1 and 168),
 reason text not null check(length(btrim(reason)) between 1 and 500),assigned_at timestamptz not null,due_at timestamptz not null,
 unique(company_id,property_id,request_id),unique(ticket_id,next_version),check(next_version=previous_version+1),
 foreign key(company_id,property_id,ticket_id) references hotel_private.maintenance_tickets(company_id,property_id,id)
);
alter table hotel_private.maintenance_assignments enable row level security;
alter table hotel_private.maintenance_assignment_events enable row level security;
revoke all on hotel_private.maintenance_assignments,hotel_private.maintenance_assignment_events from public,anon,authenticated;
create function hotel_private.is_maintenance_technician(c uuid,p uuid,u uuid)
returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from public.hotel_companies co join public.hotel_properties pr on pr.company_id=co.id where co.id=c and pr.id=p and co.active and pr.active)
 and exists(select 1 from public.hotel_memberships m where m.company_id=c and m.user_id=u and m.active)
 and exists(select 1 from public.hotel_limited_grants g where g.company_id=c and g.property_id=p and g.user_id=u and g.subject_id=u and g.role='maintenance' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
$$;
revoke all on function hotel_private.is_maintenance_technician(uuid,uuid,uuid) from public,anon,authenticated;
create function hotel_private.assign_maintenance_ticket(c uuid,p uuid,ticket uuid,req uuid,expected_ticket_version bigint,expected_assignment_version bigint,worker uuid,target_hours integer,why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare prior hotel_private.maintenance_assignment_events%rowtype;t hotel_private.maintenance_tickets%rowtype;a hotel_private.maintenance_assignments%rowtype;clean text:=nullif(btrim(why),'');assigned timestamptz;deadline timestamptz;
begin
 if not hotel_private.can_manage_maintenance(c,p,false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if ticket is null or req is null or worker is null or expected_ticket_version is null or expected_ticket_version<1 or expected_assignment_version is null or expected_assignment_version<0 or target_hours is null or target_hours not between 1 and 168 or clean is null or length(clean)>500 then raise exception 'invalid_assignment' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('maintenance-assignment:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.maintenance_assignment_events e where e.company_id=c and e.property_id=p and e.request_id=req;
 if found then
  if prior.ticket_id<>ticket or prior.actor_id<>auth.uid() or prior.technician_id<>worker or prior.previous_version<>expected_assignment_version or prior.expected_ticket_version<>expected_ticket_version or prior.target_hours<>target_hours or prior.reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return ticket;
 end if;
 select * into t from hotel_private.maintenance_tickets x where x.company_id=c and x.property_id=p and x.id=ticket;
 if not found then raise exception 'ticket_unavailable' using errcode='22023';end if;
 perform 1 from hotel_private.rooms r where r.company_id=c and r.property_id=p and r.id=t.room_id for update;
 select * into t from hotel_private.maintenance_tickets x where x.company_id=c and x.property_id=p and x.id=ticket for update;
 select * into a from hotel_private.maintenance_assignments x where x.ticket_id=ticket for update;
 if t.status<>'reported' or t.version<>expected_ticket_version or coalesce(a.version,0)<>expected_assignment_version or not hotel_private.is_maintenance_technician(c,p,worker) then raise exception 'assignment_requires_review' using errcode='22023';end if;
 assigned:=clock_timestamp();deadline:=assigned+make_interval(hours=>target_hours);
 insert into hotel_private.maintenance_assignments(ticket_id,company_id,property_id,technician_id,version,assigned_at,due_at) values(ticket,c,p,worker,expected_assignment_version+1,assigned,deadline)
 on conflict(ticket_id) do update set technician_id=excluded.technician_id,version=excluded.version,assigned_at=excluded.assigned_at,due_at=excluded.due_at;
 insert into hotel_private.maintenance_assignment_events(company_id,property_id,ticket_id,request_id,actor_id,technician_id,previous_version,next_version,expected_ticket_version,target_hours,reason,assigned_at,due_at)
 values(c,p,ticket,req,auth.uid(),worker,expected_assignment_version,expected_assignment_version+1,expected_ticket_version,target_hours,clean,assigned,deadline);
 return ticket;
end $$;
create or replace function hotel_private.maintenance_action(c uuid,p uuid,r uuid,req uuid,expected_ticket uuid,expected_version bigint,op text,why text,severity text,block_target text)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();clean text:=nullif(btrim(why),''); prior hotel_private.maintenance_ticket_events%rowtype;t hotel_private.maintenance_tickets%rowtype;room hotel_private.rooms%rowtype;today date;next_status text;next_block text;readiness text;assigned uuid;
begin
 if op is null or op not in ('report','start','repair','block','close') or r is null or req is null or expected_version is null or expected_version<0 or (expected_ticket is null)<>(op='report') or (expected_version=0)<>(op='report') or clean is null or length(clean)>500
 or (op='report' and (severity is null or severity not in ('routine','urgent'))) or (op<>'report' and severity is not null)
 or (op='block' and (block_target is null or block_target not in ('outOfService','outOfOrder'))) or (op<>'block' and block_target is not null) then raise exception 'invalid_maintenance_action' using errcode='22023';end if;
 if not (hotel_private.can_manage_maintenance(c,p,op in ('block','close')) or (op in ('start','repair') and hotel_private.current_session_exists() and hotel_private.is_maintenance_technician(c,p,actor)) or (op='report' and (hotel_private.can_manage_readiness(c,p,false) or hotel_private.can_manage_stays(c,p)))) then raise exception 'scope_forbidden' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended('maintenance:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.maintenance_ticket_events e where e.company_id=c and e.property_id=p and e.request_id=req;
 if found then
  if prior.actor_id<>actor or prior.action<>op or prior.previous_version<>expected_version or prior.reason<>clean or prior.severity is distinct from severity or prior.block_target is distinct from block_target or (expected_ticket is not null and prior.ticket_id<>expected_ticket)
   or not exists(select 1 from hotel_private.maintenance_tickets x where x.id=prior.ticket_id and x.room_id=r) then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return prior.ticket_id;
 end if;
 select * into room from hotel_private.rooms x where x.company_id=c and x.property_id=p and x.id=r for update;
 if not found then raise exception 'room_unavailable' using errcode='22023';end if;
 select * into t from hotel_private.maintenance_tickets x where x.company_id=c and x.property_id=p and x.room_id=r and x.status<>'closed' for update;
 if t.id is distinct from expected_ticket or coalesce(t.version,0)<>expected_version then raise exception 'maintenance_ticket_changed' using errcode='22023';end if;
 if op in ('start','repair') then
  select x.technician_id into assigned from hotel_private.maintenance_assignments x where x.ticket_id=t.id;
  if (assigned is not null and (assigned<>actor or not hotel_private.is_maintenance_technician(c,p,actor))) or (assigned is null and not hotel_private.can_manage_maintenance(c,p,false)) then raise exception 'assigned_technician_required' using errcode='42501';end if;
 end if;
 if op='report' then
  insert into hotel_private.maintenance_tickets(company_id,property_id,room_id,description,severity,status,reported_by)
  values(c,p,r,clean,severity,'reported',actor) returning * into t;
 else
  next_status:=t.status;next_block:=t.inventory_block;
  if op='start' and t.status='reported' then next_status:='inProgress';
  elsif op='repair' and t.status='inProgress' then next_status:='repaired';
  elsif op='block' and t.status in ('reported','inProgress') and t.inventory_block is null and room.inventory_status='active' then
   select (clock_timestamp() at time zone pr.time_zone)::date into today from public.hotel_properties pr where pr.company_id=c and pr.id=p;
   if exists(select 1 from hotel_private.reservation_stays s where s.company_id=c and s.property_id=p and s.room_id=r and s.checked_out_at is null)
   or exists(select 1 from hotel_private.room_nights n where n.company_id=c and n.property_id=p and n.room_id=r and n.night>=today)
   then raise exception 'room_has_occupancy_or_booked_nights' using errcode='22023';end if;
   update hotel_private.rooms x set inventory_status=block_target where x.id=r;
   next_block:=block_target;
  elsif op='close' and t.status='repaired' then
   if t.inventory_block is not null then
    if room.inventory_status<>t.inventory_block or exists(select 1 from hotel_private.reservation_stays s where s.room_id=r and s.checked_out_at is null) then raise exception 'inventory_review_required' using errcode='22023';end if;
    update hotel_private.rooms x set inventory_status='active' where x.id=r;
    select v.state into readiness from hotel_private.room_readiness v where v.company_id=c and v.property_id=p and v.room_id=r;
    if readiness is distinct from 'dirty' then
     -- A pre-existing open task on an unverified room must be left intact; it cannot pass inspection until cleaned.
     if not (coalesce(readiness,'unknown')='unknown' and exists(select 1 from hotel_private.cleaning_tasks k where k.room_id=r and k.status<>'completed')) then
      perform hotel_private.write_room_readiness(c,p,r,actor,gen_random_uuid(),null,'dirty','Maintenance release: cleaning and inspection required');
     end if;
    end if;
    next_block:=null;
   end if;
   next_status:='closed';
  else raise exception 'invalid_maintenance_transition' using errcode='22023';end if;
  update hotel_private.maintenance_tickets x set status=next_status,inventory_block=next_block,version=expected_version+1,updated_at=clock_timestamp() where x.id=t.id returning * into t;
 end if;
 insert into hotel_private.maintenance_ticket_events(company_id,property_id,ticket_id,request_id,actor_id,action,previous_version,next_version,reason,block_target,severity)
 values(c,p,t.id,req,actor,op,expected_version,expected_version+1,clean,block_target,severity);
 return t.id;
end $$;


create function hotel_private.maintenance_assignment_worklist(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare manager boolean;items jsonb;workers jsonb:='[]';total bigint;
begin
 manager:=hotel_private.can_manage_maintenance(c,p,false);
 if not hotel_private.current_session_exists() or (not manager and not hotel_private.is_maintenance_technician(c,p,auth.uid())) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select count(*) into total from hotel_private.maintenance_tickets t left join hotel_private.maintenance_assignments a on a.ticket_id=t.id where t.company_id=c and t.property_id=p and (manager or a.technician_id=auth.uid()) and (t.status<>'closed' or t.updated_at>=now()-interval '7 days');
 select coalesce(jsonb_agg(to_jsonb(x) order by x.priority,x.room_code,x.id),'[]') into items from (
 select t.id,t.room_id,r.code as room_code,t.description,t.status,t.severity,t.version,coalesce(a.version,0) as assignment_version,a.technician_id,a.due_at,
 (a.technician_id=auth.uid()) is true as assigned_to_me,(a.due_at<now() and t.status in ('reported','inProgress')) is true as overdue,
 case when a.due_at<now() and t.status in ('reported','inProgress') then 0 when t.severity='urgent' and t.status<>'closed' then 1 when t.status='closed' then 3 else 2 end as priority
 from hotel_private.maintenance_tickets t join hotel_private.rooms r on r.id=t.room_id left join hotel_private.maintenance_assignments a on a.ticket_id=t.id
 where t.company_id=c and t.property_id=p and (manager or a.technician_id=auth.uid()) and (t.status<>'closed' or t.updated_at>=now()-interval '7 days')
 order by priority,r.code,t.id limit 200) x;
 if manager then select coalesce(jsonb_agg(x.user_id order by x.user_id),'[]') into workers from (select distinct g.user_id from public.hotel_limited_grants g where g.company_id=c and g.property_id=p and hotel_private.is_maintenance_technician(c,p,g.user_id) order by g.user_id limit 200) x;end if;
 return jsonb_build_object('items',items,'workers',workers,'canAssign',manager,'ticketCount',total);
end $$;
create function hotel_private.technician_performance(c uuid,p uuid,from_day date,to_day date)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare today date;tz text;lo timestamptz;hi timestamptz;items jsonb;total bigint;
begin
 if not hotel_private.can_manage_maintenance(c,p,false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select pr.time_zone,(now() at time zone pr.time_zone)::date into tz,today from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 from_day:=coalesce(from_day,today-29);to_day:=coalesce(to_day,today);
 if not isfinite(from_day) or not isfinite(to_day) or from_day>to_day or to_day>today or to_day-from_day>365 then raise exception 'invalid_report_range' using errcode='22023';end if;
 lo:=from_day::timestamp at time zone tz;hi:=(to_day+1)::timestamp at time zone tz;
 with metrics as (
 select a.technician_id,count(*) filter(where t.status in ('reported','inProgress')) as open_now,
 count(*) filter(where t.status in ('reported','inProgress') and a.due_at<now()) as overdue_now,
 count(*) filter(where e.occurred_at>=lo and e.occurred_at<hi) as repaired_period,
 count(*) filter(where e.occurred_at>=lo and e.occurred_at<hi and e.occurred_at<=a.due_at) as on_time_period,
 round(avg(extract(epoch from e.occurred_at-a.assigned_at)/60) filter(where e.occurred_at>=lo and e.occurred_at<hi and e.occurred_at>=a.assigned_at),2) as avg_assignment_to_repair_minutes
 from hotel_private.maintenance_assignments a join hotel_private.maintenance_tickets t on t.id=a.ticket_id
 left join hotel_private.maintenance_ticket_events e on e.ticket_id=t.id and e.action='repair' and e.actor_id=a.technician_id
 where a.company_id=c and a.property_id=p group by a.technician_id
 ) select (select coalesce(jsonb_agg(to_jsonb(x) order by x.technician_id),'[]') from (select * from metrics order by technician_id limit 200) x),count(*) into items,total from metrics;
 return jsonb_build_object('from',from_day,'to',to_day,'businessDate',today,'items',items,'technicianCount',total);
end $$;
revoke all on function hotel_private.assign_maintenance_ticket(uuid,uuid,uuid,uuid,bigint,bigint,uuid,integer,text),hotel_private.maintenance_assignment_worklist(uuid,uuid),hotel_private.technician_performance(uuid,uuid,date,date) from public,anon,authenticated;
grant execute on function hotel_private.assign_maintenance_ticket(uuid,uuid,uuid,uuid,bigint,bigint,uuid,integer,text),hotel_private.maintenance_assignment_worklist(uuid,uuid),hotel_private.technician_performance(uuid,uuid,date,date) to authenticated;
create function public.hotel_assign_maintenance_ticket(c uuid,p uuid,ticket uuid,req uuid,expected_ticket_version bigint,expected_assignment_version bigint,worker uuid,target_hours integer,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.assign_maintenance_ticket(c,p,ticket,req,expected_ticket_version,expected_assignment_version,worker,target_hours,why) $$;
create function public.hotel_maintenance_assignment_worklist(c uuid,p uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.maintenance_assignment_worklist(c,p) $$;
create function public.hotel_technician_performance(c uuid,p uuid,from_day date,to_day date) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.technician_performance(c,p,from_day,to_day) $$;
revoke all on function public.hotel_assign_maintenance_ticket(uuid,uuid,uuid,uuid,bigint,bigint,uuid,integer,text),public.hotel_maintenance_assignment_worklist(uuid,uuid),public.hotel_technician_performance(uuid,uuid,date,date) from public,anon,authenticated;
grant execute on function public.hotel_assign_maintenance_ticket(uuid,uuid,uuid,uuid,bigint,bigint,uuid,integer,text),public.hotel_maintenance_assignment_worklist(uuid,uuid),public.hotel_technician_performance(uuid,uuid,date,date) to authenticated;
create or replace function hotel_private.maintenance_worklist(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare manager boolean; inventory boolean; items jsonb; rooms jsonb; total bigint;
begin
 manager:=hotel_private.can_manage_maintenance(c,p,false);inventory:=hotel_private.can_manage_maintenance(c,p,true);
 if not manager and not hotel_private.can_manage_readiness(c,p,false) and not hotel_private.can_manage_stays(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select count(*) into total from hotel_private.maintenance_tickets t where t.company_id=c and t.property_id=p and (t.status<>'closed' or t.updated_at>=now()-interval '7 days');
 select coalesce(jsonb_agg(to_jsonb(x) order by x.priority,x.updated_at desc,x.id),'[]'::jsonb) into items from (
 select t.id,t.room_id,r.code as room_code,r.inventory_status,t.description,t.severity,t.status,t.inventory_block,t.version,t.updated_at,exists(select 1 from hotel_private.maintenance_assignments a where a.ticket_id=t.id) as technician_assigned,
 case when t.status='closed' then 2 when t.severity='urgent' then 0 else 1 end as priority
 from hotel_private.maintenance_tickets t join hotel_private.rooms r on r.company_id=t.company_id and r.property_id=t.property_id and r.id=t.room_id
 where t.company_id=c and t.property_id=p and (t.status<>'closed' or t.updated_at>=now()-interval '7 days') order by priority,t.updated_at desc,t.id limit 200) x;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.room_code,x.room_id),'[]'::jsonb) into rooms from (
 select r.id as room_id,r.code as room_code from hotel_private.rooms r where r.company_id=c and r.property_id=p and not exists(select 1 from hotel_private.maintenance_tickets t where t.room_id=r.id and t.status<>'closed') order by r.code,r.id limit 200) x;
 return jsonb_build_object('items',items,'rooms',rooms,'canManage',manager,'canControlInventory',inventory,'ticketCount',total);
end $$;

commit;

-- B1.4m: mobile worker acknowledgement and shared cleaning progress.
begin;
create table hotel_private.cleaning_task_receipts(
 assignment_event_id uuid not null references hotel_private.cleaning_task_events(id),
 company_id uuid not null,property_id uuid not null,worker_id uuid not null,request_id uuid not null,
 acknowledged_at timestamptz not null default clock_timestamp(),
 primary key(assignment_event_id,worker_id),unique(company_id,property_id,request_id)
);
alter table hotel_private.cleaning_task_receipts enable row level security;
revoke all on hotel_private.cleaning_task_receipts from public,anon,authenticated;
create function hotel_private.current_cleaning_assignment(task uuid)
returns uuid language sql stable security invoker set search_path='' as $$
 select e.id from hotel_private.cleaning_task_events e join hotel_private.cleaning_tasks t on t.id=e.task_id
 where e.task_id=task and e.action='assigned' and t.assignee_id is not null order by e.next_version desc limit 1
$$;
revoke all on function hotel_private.current_cleaning_assignment(uuid) from public,anon,authenticated;
create function hotel_private.acknowledge_cleaning_room(c uuid,p uuid,r uuid,task uuid,expected_version bigint,req uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare t hotel_private.cleaning_tasks%rowtype;assignment uuid;prior hotel_private.cleaning_task_receipts%rowtype;u uuid:=auth.uid();
begin
 if not hotel_private.can_manage_readiness(c,p,false) or not hotel_private.eligible_cleaner(c,p,u) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if r is null or task is null or req is null or expected_version is null or expected_version<1 then raise exception 'invalid_acknowledgement' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('cleaning-ack:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.cleaning_task_receipts a where a.company_id=c and a.property_id=p and a.request_id=req;
 if found then
  if prior.worker_id<>u or not exists(select 1 from hotel_private.cleaning_task_events e join hotel_private.cleaning_tasks x on x.id=e.task_id where e.id=prior.assignment_event_id and e.task_id=task and e.next_version=expected_version and x.room_id=r) then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return task;
 end if;
 perform 1 from hotel_private.rooms x where x.company_id=c and x.property_id=p and x.id=r for update;
 select * into t from hotel_private.cleaning_tasks x where x.company_id=c and x.property_id=p and x.room_id=r and x.id=task for update;
 if not found or t.status<>'assigned' or t.version<>expected_version or not coalesce(u=any(hotel_private.current_cleaning_roster(task)),false) then raise exception 'assignment_changed' using errcode='22023';end if;
 assignment:=hotel_private.current_cleaning_assignment(task);
 if assignment is null then raise exception 'assignment_changed' using errcode='22023';end if;
 insert into hotel_private.cleaning_task_receipts(assignment_event_id,company_id,property_id,worker_id,request_id) values(assignment,c,p,u,req);
 return task;
end $$;
create function hotel_private.require_cleaning_acknowledgement()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.action='started' and not exists(select 1 from hotel_private.cleaning_task_events e join hotel_private.cleaning_task_receipts a on a.assignment_event_id=e.id and a.worker_id=new.actor_id where e.task_id=new.task_id and e.action='assigned' and e.next_version=new.previous_version) then raise exception 'room_acknowledgement_required' using errcode='22023';end if;
 return new;
end $$;
revoke all on function hotel_private.require_cleaning_acknowledgement() from public,anon,authenticated;
create trigger require_cleaning_acknowledgement before insert on hotel_private.cleaning_task_events for each row execute function hotel_private.require_cleaning_acknowledgement();
revoke all on function hotel_private.acknowledge_cleaning_room(uuid,uuid,uuid,uuid,bigint,uuid) from public,anon,authenticated;
grant execute on function hotel_private.acknowledge_cleaning_room(uuid,uuid,uuid,uuid,bigint,uuid) to authenticated;
create function public.hotel_acknowledge_cleaning_room(c uuid,p uuid,r uuid,task uuid,expected_version bigint,req uuid) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.acknowledge_cleaning_room(c,p,r,task,expected_version,req) $$;
revoke all on function public.hotel_acknowledge_cleaning_room(uuid,uuid,uuid,uuid,bigint,uuid) from public,anon,authenticated;
grant execute on function public.hotel_acknowledge_cleaning_room(uuid,uuid,uuid,uuid,bigint,uuid) to authenticated;
create or replace function hotel_private.cleaning_task_worklist(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare supervisor boolean; items jsonb; workers jsonb; candidates jsonb:='[]'::jsonb; total bigint;
begin
 if not hotel_private.can_manage_readiness(c,p,false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 supervisor:=hotel_private.can_manage_readiness(c,p,true);
 select count(*) into total from hotel_private.cleaning_tasks t where t.company_id=c and t.property_id=p and (supervisor or t.assignee_id=auth.uid() or auth.uid()=any(hotel_private.current_cleaning_roster(t.id))) and (t.status<>'completed' or t.updated_at>=now()-interval '7 days');
 select coalesce(jsonb_agg(to_jsonb(x) order by x.priority,x.room_code,x.id),'[]'::jsonb) into items from (
 select t.id,t.room_id,r.code as room_code,t.status,t.assignee_id,t.version,coalesce(v.version,0) as readiness_version,coalesce(v.state,'unknown') as readiness_state,
 t.updated_at,(select a.acknowledged_at from hotel_private.cleaning_task_receipts a where a.assignment_event_id=hotel_private.current_cleaning_assignment(t.id) and a.worker_id=auth.uid()) as my_acknowledged_at,(select a.acknowledged_at from hotel_private.cleaning_task_receipts a where a.assignment_event_id=hotel_private.current_cleaning_assignment(t.id) and a.worker_id=t.assignee_id) as lead_acknowledged_at,(t.assignee_id=auth.uid()) is true as assigned_to_me,coalesce(hotel_private.current_cleaning_roster(t.id),'{}'::uuid[]) as team_members,(select coalesce(jsonb_agg(jsonb_build_object('id',u,'name',l.display_name) order by u),'[]') from unnest(hotel_private.current_cleaning_roster(t.id)) u left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=u) as team_labels,(auth.uid()=any(hotel_private.current_cleaning_roster(t.id))) is true as team_member,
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
create or replace function hotel_private.daily_room_board(c uuid,p uuid,day date,after_code text,after_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare today date; rows jsonb; totals jsonb; next_cursor jsonb; total bigint;
begin
 if not hotel_private.can_manage_stays(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select (now() at time zone pr.time_zone)::date into today from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 day:=coalesce(day,today);
 if not isfinite(day) or day<today or day>today+14 or (after_code is null)<>(after_id is null) or length(after_code)>32 then raise exception 'invalid_board_request' using errcode='22023';end if;
 with base as (
 select r.id as room_id,r.code as room_code,t.code as room_type,r.inventory_status,t.active as type_active,
 coalesce(v.state,'unknown') as readiness,ct.status as cleaning_status,(select a.acknowledged_at from hotel_private.cleaning_task_receipts a where a.assignment_event_id=hotel_private.current_cleaning_assignment(ct.id) and a.worker_id=ct.assignee_id) as cleaning_acknowledged_at,
 s.reservation_id as occupant_id,sa.departure as occupant_departure,
 n.allocation_id as booked_allocation_id,b.id as booked_reservation_id,b.status as booking_status,
 coalesce(b.status='hold' and b.hold_expires_at<=now(),false) as expired_hold,
 exists(select 1 from hotel_private.maintenance_tickets m where m.company_id=c and m.property_id=p and m.room_id=r.id and m.severity='urgent' and m.status<>'closed') as urgent_maintenance,
 (select count(*) from hotel_private.reservations z join hotel_private.room_allocations a on a.id=z.allocation_id left join hotel_private.cleaning_tasks ct on ct.company_id=r.company_id and ct.property_id=r.property_id and ct.room_id=r.id and ct.status<>'completed'
 left join hotel_private.reservation_stays st on st.reservation_id=z.id where z.company_id=c and z.property_id=p and z.room_id=r.id and z.status='confirmed' and a.arrival=day and st.reservation_id is null) as scheduled_arrivals,
 (select count(*) from hotel_private.reservations z join hotel_private.room_allocations a on a.id=z.allocation_id left join hotel_private.reservation_stays st on st.reservation_id=z.id where z.company_id=c and z.property_id=p and z.room_id=r.id and z.status='confirmed' and a.departure=day and (st.reservation_id is null or st.checked_out_at is null)) as scheduled_departures
 from hotel_private.rooms r join hotel_private.room_types t on t.company_id=r.company_id and t.property_id=r.property_id and t.id=r.room_type_id
 left join hotel_private.room_readiness v on v.company_id=r.company_id and v.property_id=r.property_id and v.room_id=r.id
 left join hotel_private.reservation_stays s on s.company_id=r.company_id and s.property_id=r.property_id and s.room_id=r.id and s.checked_out_at is null
 left join hotel_private.room_allocations sa on sa.id=s.allocation_id
 left join hotel_private.room_nights n on n.company_id=r.company_id and n.property_id=r.property_id and n.room_id=r.id and n.night=day
 left join hotel_private.reservations b on b.company_id=r.company_id and b.property_id=r.property_id and b.allocation_id=n.allocation_id
 where r.company_id=c and r.property_id=p
 ), classified as (
 select x.*,case when x.inventory_status<>'active' or not x.type_active then 'blocked'
 when x.urgent_maintenance then 'urgentReview'
 when x.booked_allocation_id is not null then 'allocated'
 when day=today and x.occupant_id is not null then 'occupied'
 when day=today and x.readiness<>'ready' then 'notReady'
 when day=today then 'readyVacant' else 'unallocated' end as state,
 (x.occupant_id is not null and x.occupant_departure<=today) as departure_review
 from base x
 ), page as (
 select * from classified x where after_code is null or (x.room_code,x.room_id)>(after_code,after_id) order by x.room_code,x.room_id limit 101
 ), shown as (select * from page order by room_code,room_id limit 100)
 select (select coalesce(jsonb_agg(to_jsonb(x) order by x.room_code,x.room_id),'[]'::jsonb) from shown x),
 jsonb_build_object('rooms',count(*),'blocked',count(*) filter(where state='blocked'),'urgentReview',count(*) filter(where state='urgentReview'),'allocated',count(*) filter(where state='allocated'),'occupied',count(*) filter(where state='occupied'),'notReady',count(*) filter(where state='notReady'),'readyVacant',count(*) filter(where state='readyVacant'),'unallocated',count(*) filter(where state='unallocated'),
 'actualOccupied',count(*) filter(where occupant_id is not null),'departureReview',count(*) filter(where departure_review),'scheduledArrivals',coalesce(sum(scheduled_arrivals),0),'scheduledDepartures',coalesce(sum(scheduled_departures),0)),
 (select case when (select count(*) from page)>100 then (select jsonb_build_object('code',x.room_code,'id',x.room_id) from shown x order by x.room_code desc,x.room_id desc limit 1) else null end)
 into rows,totals,next_cursor from classified;
 return jsonb_build_object('businessDate',today,'date',day,'totals',totals,'items',rows,'nextCursor',next_cursor);
end $$;

commit;

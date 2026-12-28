begin;
-- Scoped offboarding; retain compensation and all historic operating records.
create table hotel_private.staff_departure_limited_grants(
 company_id uuid not null,property_id uuid not null,request_id uuid not null,
 grant_id uuid not null references public.hotel_limited_grants(id),
 role text not null check(role in ('employee','maintenance')),
 primary key(company_id,property_id,request_id,grant_id),
 foreign key(company_id,property_id,request_id) references hotel_private.workforce_departures(company_id,property_id,request_id)
);
alter table hotel_private.staff_departure_limited_grants enable row level security;
revoke all on hotel_private.staff_departure_limited_grants from public,anon,authenticated,service_role;
create function hotel_private.employee_departure_blocker(c uuid,p uuid,w uuid) returns text
language sql stable security invoker set search_path='' as $$
 select case
 when w=auth.uid() then 'self'
 when exists(select from public.hotel_platform_grants g where g.user_id=w and g.revoked_at is null and (g.ends_at is null or g.ends_at>now()))
 or exists(select from public.hotel_company_grants g where g.company_id=c and g.user_id=w and g.revoked_at is null and (g.ends_at is null or g.ends_at>now()))
 or exists(select from public.hotel_group_grants g join public.hotel_group_properties gp on gp.company_id=g.company_id and gp.group_id=g.group_id where gp.company_id=c and gp.property_id=p and g.user_id=w and g.revoked_at is null and (g.ends_at is null or g.ends_at>now()))
 or exists(select from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=w and g.revoked_at is null and (g.ends_at is null or g.ends_at>now()))
 or exists(select from public.hotel_department_grants g where g.company_id=c and g.property_id=p and g.user_id=w and g.revoked_at is null and (g.ends_at is null or g.ends_at>now()) and (g.starts_at>now() or g.role not in ('frontDesk','housekeeping','foodBeverageStaff','guestRelations'))) then 'elevated'
 when not hotel_private.workforce_grant_eligible(c,p,w) then 'inactive'
 when exists(select from hotel_private.cashier_shifts s where s.company_id=c and s.property_id=p and s.actor=w and s.closed_at is null) then 'drawer'
 when exists(select from hotel_private.workforce_shifts s where s.company_id=c and s.property_id=p and s.worker_id=w and not s.cancelled and
 (s.ends_at>clock_timestamp() or (exists(select from hotel_private.effective_workforce_attendance a where a.shift_id=s.id and a.kind='checkIn') and not exists(select from hotel_private.effective_workforce_attendance a where a.shift_id=s.id and a.kind='checkOut')))) then 'shift'
 when exists(select from hotel_private.cleaning_tasks t where t.company_id=c and t.property_id=p and t.status in ('assigned','inProgress') and (t.assignee_id=w or w=any(hotel_private.current_cleaning_roster(t.id)))) then 'cleaning'
 when exists(select from hotel_private.maintenance_assignments a join hotel_private.maintenance_tickets t on t.id=a.ticket_id where a.company_id=c and a.property_id=p and a.technician_id=w and t.status in ('reported','inProgress')) then 'maintenance'
 when exists(select from hotel_private.room_service_jobs j where j.company_id=c and j.property_id=p and j.assignee=w and j.status in ('assigned','inProgress')) then 'roomTasks'
 else null end
$$;
revoke all on function hotel_private.employee_departure_blocker(uuid,uuid,uuid) from public,anon,authenticated,service_role;

create or replace function hotel_private.depart_workforce_staff(c uuid,p uuid,w uuid,req uuid,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare prior hotel_private.workforce_departures%rowtype;g record;clean text:=nullif(btrim(why),'');n int:=0; limited_count int:=0;
begin
 if not hotel_private.workforce_manager(c,p) or w=auth.uid() then raise exception 'scope_forbidden' using errcode='42501';end if;
 if w is null or req is null or clean is null or length(clean)>500 then raise exception 'invalid_departure' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-departure:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.workforce_departures x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if prior.worker_id<>w or prior.actor_id<>auth.uid() or prior.reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;return w;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 if hotel_private.employee_departure_blocker(c,p,w) is not null then raise exception 'departure_requires_review' using errcode='22023';end if;
 for g in select x.department_id,x.role from public.hotel_department_grants x where x.company_id=c and x.property_id=p and x.user_id=w and x.revoked_at is null and x.starts_at<=now() and (x.ends_at is null or x.ends_at>now()) order by x.department_id,x.role loop
  perform hotel_private.revoke_workforce_department_grant(c,p,g.department_id,w,g.role,gen_random_uuid(),clean);n:=n+1;
 end loop;
 -- Preserve the scoped audit even for limited workers without a department grant.
 insert into hotel_private.workforce_departures(company_id,property_id,worker_id,request_id,actor_id,reason) values(c,p,w,req,auth.uid(),clean);
 with revoked as (
 update public.hotel_limited_grants lg set revoked_at=clock_timestamp()
 where lg.company_id=c and lg.property_id=p and lg.user_id=w and lg.subject_id=w and lg.role in ('employee','maintenance')
 and lg.revoked_at is null and (lg.ends_at is null or lg.ends_at>now()) returning lg.id,lg.role
 )
 insert into hotel_private.staff_departure_limited_grants(company_id,property_id,request_id,grant_id,role)
 select c,p,req,x.id,x.role from revoked x;
 get diagnostics limited_count=row_count;
 if n+limited_count=0 or hotel_private.workforce_grant_eligible(c,p,w) then raise exception 'departure_requires_review' using errcode='22023';end if;
 with cancelled as (update hotel_private.employee_invitations i set revoked_at=clock_timestamp() where i.company_id=c and i.property_id=p and i.accepted_at is null and i.revoked_at is null and i.recipient_email=(select lower(btrim(u.email)) from auth.users u where u.id=w) returning i.id)
 insert into hotel_private.security_events(company_id,property_id,actor_id,invitation_id,event_type) select c,p,auth.uid(),x.id,'invitation_revoked' from cancelled x;
 update hotel_private.push_devices d set active=false where d.company_id=c and d.property_id=p and d.user_id=w and d.hr_enabled;
 return w;
end $$;
create or replace function hotel_private.employee_records(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); cur text; prior integer; worker uuid:=(d->>'workerId')::uuid;
 label text:=btrim(d->>'name'); amount bigint:=(d->>'monthlyMinor')::bigint; op text:=d->>'op';
begin
 if coalesce(hotel_private.portal_session(null),'') not in ('platform','management','staff') or not coalesce(hotel_private.workforce_manager(c,p),false) then raise insufficient_privilege;end if;
 select h.currency into strict cur from public.hotel_properties h where h.company_id=c and h.id=p and h.active;
 if op='save' then
  if worker is null then raise invalid_parameter_value;end if;
  perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||worker::text,0));
  if worker is null or not coalesce(hotel_private.workforce_grant_eligible(c,p,worker),false) or label is null or length(label) not between 1 and 120 or label ~ '[[:cntrl:]]' or amount is null or amount not between 0 and 100000000000 then raise invalid_parameter_value;end if;
  perform pg_advisory_xact_lock(hashtextextended('employee-record:'||c::text||':'||p::text||':'||worker::text,0));
  select e.version into prior from hotel_private.employee_compensation e where e.company_id=c and e.property_id=p and e.worker_id=worker;
  if coalesce(prior,0) is distinct from (d->>'version')::integer then raise invalid_parameter_value;end if;
  insert into hotel_private.employee_compensation(company_id,property_id,worker_id,monthly_minor,currency,version,updated_by)
  values(c,p,worker,amount,cur,coalesce(prior,0)+1,actor)
  on conflict(company_id,property_id,worker_id) do update set monthly_minor=excluded.monthly_minor,currency=excluded.currency,version=excluded.version,updated_by=excluded.updated_by,updated_at=clock_timestamp();
  insert into hotel_private.operational_staff_labels(company_id,property_id,user_id,display_name,registered_by)
  values(c,p,worker,label,actor) on conflict(company_id,property_id,user_id) do update set display_name=excluded.display_name;
  insert into hotel_private.employee_compensation_history(company_id,property_id,worker_id,version,display_name,monthly_minor,currency,actor) values(c,p,worker,coalesce(prior,0)+1,label,amount,cur,actor);
 elsif op='deactivate' then
  if (d-array['op','workerId','requestId','reason'])<>'{}'::jsonb then raise invalid_parameter_value;end if;
  perform hotel_private.depart_workforce_staff(c,p,worker,(d->>'requestId')::uuid,d->>'reason');
 elsif op is distinct from 'read' then raise invalid_parameter_value;end if;
 return jsonb_build_object('currency',cur,'items',coalesce((select jsonb_agg(to_jsonb(x) order by x.name,x.id) from (
  select m.user_id as id,coalesce(l.display_name,'Employee '||left(m.user_id::text,8)) as name,
   case when e.currency=cur then e.monthly_minor end as "monthlyMinor",coalesce(e.version,0) as version,
   hotel_private.workforce_grant_eligible(c,p,m.user_id) as active,
   hotel_private.employee_departure_blocker(c,p,m.user_id) as "departureBlocker"
  from public.hotel_memberships m
  left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=m.user_id
  left join hotel_private.employee_compensation e on e.company_id=c and e.property_id=p and e.worker_id=m.user_id
  where m.company_id=c and (hotel_private.workforce_grant_eligible(c,p,m.user_id) or e.worker_id is not null or exists(select from hotel_private.workforce_departures f where f.company_id=c and f.property_id=p and f.worker_id=m.user_id))
  order by hotel_private.workforce_grant_eligible(c,p,m.user_id) desc,coalesce(l.display_name,''),m.user_id limit 500
 ) x),'[]'::jsonb));
end $$;
-- Serialize new room/maintenance assignments and drawer opening with scoped offboarding.
create or replace function hotel_private.room_work(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); audience text:=hotel_private.portal_session(null); op text:=d->>'op';
 rid uuid:=(d->>'roomId')::uuid; worker uuid:=(d->>'workerId')::uuid; booking uuid:=(d->>'reservationId')::uuid;
 req uuid:=(d->>'requestId')::uuid; k text:=d->>'kind'; msg text:=btrim(d->>'instruction');
 dispatch boolean; j hotel_private.room_service_jobs; r hotel_private.rooms; today date; result jsonb; sender text; recipient text;
begin
 if audience is null or audience not in ('platform','management','staff') or not coalesce(hotel_private.branch_session(c,p,null),false)
 then raise insufficient_privilege;end if;
 dispatch:=coalesce(hotel_private.can_manage_stays(c,p),false);
 select (now() at time zone h.time_zone)::date into strict today
 from public.hotel_properties h join public.hotel_companies co on co.id=h.company_id where h.company_id=c and h.id=p and h.active and co.active;
 if op='mine' then
  if not hotel_private.workforce_eligible(c,p,actor) then raise insufficient_privilege;end if;
  return jsonb_build_object('tasks',coalesce((select jsonb_agg(hotel_private.room_service_json(x, (select code from hotel_private.rooms where id=x.room_id)) order by x.assigned_at desc)
   from (select t.* from hotel_private.room_service_jobs t where t.company_id=c and t.property_id=p and t.assignee=actor
   order by (t.status in ('assigned','inProgress')) desc,t.assigned_at desc limit 100) x),'[]'::jsonb));
 elsif op in ('start','complete','cancel') then
  select * into strict j from hotel_private.room_service_jobs t where t.id=(d->>'id')::uuid and t.company_id=c and t.property_id=p for update;
  if op='cancel' then
   if not dispatch then raise insufficient_privilege;end if;
  elsif j.assignee<>actor or not coalesce(hotel_private.room_service_eligible(c,p,actor,j.kind),false) then raise insufficient_privilege;end if;
  if (d->>'version')::integer is distinct from j.version or j.status not in ('assigned','inProgress') then raise invalid_parameter_value;end if;
  if op='start' and j.status='assigned' then
   if j.reservation_id is not null and not exists(select from hotel_private.reservation_stays s where s.reservation_id=j.reservation_id and s.room_id=j.room_id and s.checked_out_at is null) then raise invalid_parameter_value;end if;
   update hotel_private.room_service_jobs set status='inProgress',started_at=clock_timestamp(),version=version+1 where id=j.id;
  elsif op='complete' and j.status='inProgress' then
   update hotel_private.room_service_jobs set status='completed',completed_at=clock_timestamp(),version=version+1 where id=j.id;
  elsif op='cancel' then
   update hotel_private.room_service_jobs set status='cancelled',cancelled_at=clock_timestamp(),cancelled_by=actor,version=version+1 where id=j.id;
  else raise invalid_parameter_value;end if;
  return jsonb_build_object('id',j.id);
 end if;
 if not dispatch then raise insufficient_privilege;end if;
 select * into strict r from hotel_private.rooms where company_id=c and property_id=p and id=rid;
 if op='room' then
  return jsonb_build_object('roomId',r.id,
   'bookings',coalesce((select jsonb_agg(to_jsonb(x) order by x."inHouse" desc,x.arrival,x.id) from (
    select b.id,b.guest_name as guest,b.status,a.arrival,a.departure,
     s.reservation_id is not null as "inHouse",exists(select from hotel_private.reservation_group_members g where g.reservation_id=b.id) as grouped
    from hotel_private.reservations b join hotel_private.room_allocations a on a.id=b.allocation_id
    left join hotel_private.reservation_stays s on s.reservation_id=b.id
    where b.company_id=c and b.property_id=p and b.status in ('hold','confirmed')
     and ((s.room_id=rid and s.checked_out_at is null) or (s.reservation_id is null and b.room_id=rid and a.departure>=today))
    order by (s.reservation_id is not null) desc,a.arrival,b.id limit 50) x),'[]'::jsonb),
   'workers',coalesce((select jsonb_agg(to_jsonb(x) order by x.name,x.id) from (
    select m.user_id as id,coalesce(l.display_name,'Employee '||left(m.user_id::text,8)) as name,
     array(select kind from unnest(array['cleaning','repair','delivery','other']) kind where hotel_private.room_service_eligible(c,p,m.user_id,kind)) as kinds
    from public.hotel_memberships m left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=m.user_id
    where m.company_id=c and m.active and hotel_private.workforce_grant_eligible(c,p,m.user_id) limit 200) x),'[]'::jsonb),
   'tasks',coalesce((select jsonb_agg(hotel_private.room_service_json(x,r.code) order by x.assigned_at desc)
    from (select t.* from hotel_private.room_service_jobs t where t.company_id=c and t.property_id=p and t.room_id=rid order by (t.status in ('assigned','inProgress')) desc,t.assigned_at desc limit 50) x),'[]'::jsonb));
 elsif op='assign' then
  if worker is null then raise invalid_parameter_value;end if;
  perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||worker::text,0));
  if req is null or worker is null or not coalesce(hotel_private.room_service_eligible(c,p,worker,k),false)
   or msg is null or length(msg) not between 1 and 500 then raise invalid_parameter_value;end if;
  perform pg_advisory_xact_lock(hashtextextended('room-service:'||c::text||':'||p::text||':'||req::text,0));
  select * into j from hotel_private.room_service_jobs where company_id=c and property_id=p and request_id=req;
  if found then
   if (j.room_id,j.reservation_id,j.assignee,j.kind,j.instruction,j.assigned_by) is distinct from (rid,booking,worker,k,msg,actor) then raise invalid_parameter_value;end if;
   return jsonb_build_object('id',j.id);
  end if;
  if booking is not null then
   perform 1 from hotel_private.reservation_stays s where s.reservation_id=booking and s.company_id=c and s.property_id=p and s.room_id=rid and s.checked_out_at is null for update;
   if not found then raise invalid_parameter_value;end if;
  end if;
  select display_name into sender from hotel_private.operational_staff_labels where company_id=c and property_id=p and user_id=actor;
  select display_name into recipient from hotel_private.operational_staff_labels where company_id=c and property_id=p and user_id=worker;
  insert into hotel_private.room_service_jobs(company_id,property_id,room_id,reservation_id,kind,instruction,assignee,assigned_by,assigned_label,worker_label,request_id)
  values(c,p,rid,booking,k,msg,worker,actor,coalesce(sender,case audience when 'platform' then 'Platform owner' when 'management' then 'Hotel management' else 'Reception' end),coalesce(recipient,'Employee '||left(worker::text,8)),req) returning * into j;
  return jsonb_build_object('id',j.id);
 end if;
 raise invalid_parameter_value;
end $$;
create or replace function hotel_private.assign_maintenance_ticket(c uuid,p uuid,ticket uuid,req uuid,expected_ticket_version bigint,expected_assignment_version bigint,worker uuid,target_hours integer,why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare prior hotel_private.maintenance_assignment_events%rowtype;t hotel_private.maintenance_tickets%rowtype;a hotel_private.maintenance_assignments%rowtype;clean text:=nullif(btrim(why),'');assigned timestamptz;deadline timestamptz;
begin
 if not hotel_private.can_manage_maintenance(c,p,false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if ticket is null or req is null or worker is null or expected_ticket_version is null or expected_ticket_version<1 or expected_assignment_version is null or expected_assignment_version<0 or target_hours is null or target_hours not between 1 and 168 or clean is null or length(clean)>500 then raise exception 'invalid_assignment' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||worker::text,0));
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
create or replace function hotel_private.operational_finance(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare a uuid:=auth.uid(); op text:=d->>'op'; mgr boolean:=hotel_private.operational_finance_manager(c,p);
 cur text; tz text; dy date; start_at timestamptz; end_at timestamptz; sid uuid; req uuid; prior jsonb; t jsonb; sh hotel_private.cashier_shifts;
 res uuid; amount bigint; price bigint; qty int; title text; why text; method text; ref text; ex hotel_private.reservation_extra_entries; summary jsonb;
begin
 if op='openShift' and a is not null then perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||a::text,0));end if;
 if not hotel_private.branch_session(c,p,null) or not (mgr or hotel_private.can_manage_stays(c,p)) then raise insufficient_privilege;end if;
 select pr.currency,pr.time_zone into strict cur,tz from public.hotel_properties pr where pr.company_id=c and pr.id=p and pr.active;
 if op='read' then
 dy:=coalesce((nullif(d->>'day',''))::date,(now() at time zone tz)::date);
 start_at:=dy::timestamp at time zone tz; end_at:=(dy+1)::timestamp at time zone tz;
 return jsonb_build_object('manager',mgr,'currency',cur,'day',dy,'actor',a,
 'totals',hotel_private.operational_totals(c,p,cur,case when mgr then null else a end,null,start_at,end_at),
 'shifts',coalesce((select jsonb_agg(to_jsonb(q) order by q.opened_at desc) from (
 select s.id,s.actor,coalesce(u.email,s.actor::text) as employee,s.opened_at,s.closed_at,s.opening_minor,s.counted_minor,s.expected_minor,s.close_reason,
 coalesce(s.closing_totals,hotel_private.operational_totals(c,p,cur,s.actor,s.id,null,null)) as totals,
 (case when s.closed_at is not null then s.expected_minor else s.opening_minor+(hotel_private.operational_totals(c,p,cur,s.actor,s.id,null,null)->>'cash')::bigint end) as expected
 from hotel_private.cashier_shifts s left join auth.users u on u.id=s.actor where s.company_id=c and s.property_id=p and s.currency=cur and (mgr or s.actor=a)
 and (s.closed_at is null or (s.opened_at<end_at and s.closed_at>=start_at)) order by s.opened_at desc limit 100) q),'[]'::jsonb),
 'expenses',case when mgr then coalesce((select jsonb_agg(to_jsonb(q) order by q.recorded_at desc) from (
 select e.id,e.category,e.description,e.payee,e.amount_minor,e.method,e.reference,e.recorded_at,e.cashier_shift_id is not null as drawer,v.reason as void_reason
 from hotel_private.operating_expenses e left join hotel_private.operating_expense_voids v on v.expense_id=e.id
 where e.company_id=c and e.property_id=p and e.currency=cur and e.recorded_at>=start_at and e.recorded_at<end_at order by e.recorded_at desc limit 200) q),'[]'::jsonb) else '[]'::jsonb end,
 'stays',coalesce((select jsonb_agg(to_jsonb(q)) from (select b.id,b.guest_name,b.status,
 exists(select 1 from hotel_private.reservation_stays s where s.reservation_id=b.id and s.checked_out_at is null) as in_house,
 not exists(select 1 from hotel_private.reservation_group_members g where g.reservation_id=b.id) as individual,
 hotel_private.guest_folio_snapshot(c,p,b.id) as folio
 from hotel_private.reservations b join hotel_private.reservation_prices pr on pr.reservation_id=b.id
 where b.company_id=c and b.property_id=p and pr.currency=cur
 order by exists(select 1 from hotel_private.reservation_stays s where s.reservation_id=b.id and s.checked_out_at is null) desc,b.created_at desc limit 100) q),'[]'::jsonb),
 'unassigned',coalesce((select sum(m.amount_minor) from hotel_private.operational_money_rows m where m.company_id=c and m.property_id=p and m.currency=cur and m.kind<>'expense' and m.cashier_shift_id is null and (mgr or m.actor=a) and m.recorded_at>=start_at and m.recorded_at<end_at),0),
 'entries',coalesce((select jsonb_agg(to_jsonb(q) order by q.recorded_at desc) from (
 select m.id,m.kind,m.method,m.amount_minor,m.reference,m.recorded_at,m.cashier_shift_id,coalesce(u.email,m.actor::text) as employee,b.guest_name
 from hotel_private.operational_money_rows m left join auth.users u on u.id=m.actor left join hotel_private.reservations b on b.id=m.reservation_id
 where m.company_id=c and m.property_id=p and m.currency=cur and (mgr or m.actor=a) and m.recorded_at>=start_at and m.recorded_at<end_at
 order by m.recorded_at desc limit 200) q),'[]'::jsonb));
 end if;
 req:=(d->>'requestId')::uuid;if req is null then raise invalid_parameter_value;end if;
 perform pg_advisory_xact_lock(hashtextextended('operational-finance:'||c||':'||p||':'||a||':'||req,0));
 select r.command into prior from hotel_private.operational_finance_requests r where r.company_id=c and r.property_id=p and r.actor=a and r.request_id=req;
 if found then if prior is distinct from d then raise exception 'idempotency_conflict' using errcode='22023';end if;return jsonb_build_object('ok',true);end if;
 amount:=(d->>'amountMinor')::bigint;why:=nullif(btrim(d->>'reason'),'');method:=d->>'method';ref:=d->>'reference';
 if op='openShift' then
 insert into hotel_private.cashier_shifts(id,company_id,property_id,actor,currency,opening_minor) values(req,c,p,a,cur,amount);
 elsif op='closeShift' then
 select * into strict sh from hotel_private.cashier_shifts s where s.company_id=c and s.property_id=p and s.actor=a and s.id=(d->>'shiftId')::uuid and s.closed_at is null for update;
 t:=hotel_private.operational_totals(c,p,cur,a,sh.id,null,null);
 if amount is null or amount not between 0 and 28000000000 or (amount<>sh.opening_minor+(t->>'cash')::bigint and why is null) then raise exception 'cash_count_or_reason_required' using errcode='22023';end if;
 update hotel_private.cashier_shifts set closed_at=clock_timestamp(),counted_minor=amount,expected_minor=sh.opening_minor+(t->>'cash')::bigint,close_reason=why,closing_totals=t where id=sh.id;
 elsif op='expense' then
 if not mgr then raise insufficient_privilege;end if;
 if coalesce((d->>'drawer')::boolean,false) then
 if method<>'cash' then raise invalid_parameter_value;end if; sid:=hotel_private.lock_cashier_shift(c,p,a,cur);
 end if;
 insert into hotel_private.payment_reference_claims values(c,p,method,ref);
 insert into hotel_private.operating_expenses(id,company_id,property_id,actor,category,description,payee,amount_minor,currency,method,reference,cashier_shift_id)
 values(req,c,p,a,d->>'category',d->>'description',d->>'payee',amount,cur,method,ref,sid);
 elsif op='voidExpense' then
 if not mgr then raise insufficient_privilege;end if;
 -- A corrected drawer expense is only editable while the original shift is open.
 select e.cashier_shift_id into sid from hotel_private.operating_expenses e where e.company_id=c and e.property_id=p and e.id=(d->>'expenseId')::uuid;
 if not found then raise invalid_parameter_value;end if;
 if sid is not null then perform 1 from hotel_private.cashier_shifts s where s.id=sid and s.closed_at is null for update;if not found then raise invalid_parameter_value;end if;end if;
 insert into hotel_private.operating_expense_voids(id,expense_id,actor,reason) values(req,(d->>'expenseId')::uuid,a,why);
 elsif op in ('addExtra','creditExtra') then
 res:=(d->>'reservationId')::uuid;
 perform 1 from hotel_private.reservations b where b.company_id=c and b.property_id=p and b.id=res and b.status='confirmed' for update;
 if not found or exists(select 1 from hotel_private.reservation_group_members g where g.reservation_id=res) then raise invalid_parameter_value;end if;
 summary:=hotel_private.settlement_summary_internal(c,p,res);
 if summary is null or summary->>'currency'<>cur then raise invalid_parameter_value;end if;
 if op='addExtra' then
 if not exists(select 1 from hotel_private.reservation_stays s where s.company_id=c and s.property_id=p and s.reservation_id=res and s.checked_out_at is null) then raise invalid_parameter_value;end if;
 qty:=(d->>'quantity')::int;price:=(d->>'unitMinor')::bigint;title:=btrim(d->>'title');
 if qty is null or qty not between 1 and 999 or price is null or price not between 1 and 28000000000 or (summary->>'totalMinor')::bigint+qty*price>28000000000 then raise invalid_parameter_value;end if;
 insert into hotel_private.reservation_extra_entries(id,company_id,property_id,reservation_id,actor,title,quantity,unit_minor,currency,kind) values(req,c,p,res,a,title,qty,price,cur,'extra_charge');
 else
 if not mgr or why is null then raise insufficient_privilege;end if;
 select * into strict ex from hotel_private.reservation_extra_entries e where e.company_id=c and e.property_id=p and e.reservation_id=res and e.id=(d->>'extraId')::uuid and e.kind='extra_charge';
 insert into hotel_private.reservation_extra_entries(id,company_id,property_id,reservation_id,actor,title,quantity,unit_minor,currency,kind,original_id) values(req,c,p,res,a,ex.title,ex.quantity,ex.unit_minor,cur,'extra_credit',ex.id);
 end if;
 elsif op in ('receipt','refund') then
 if op='refund' and not mgr then raise insufficient_privilege;end if;
 perform hotel_private.record_reservation_settlement(c,p,(d->>'reservationId')::uuid,req,op,amount,cur,method,ref);
 else raise invalid_parameter_value;end if;
 insert into hotel_private.operational_finance_requests values(c,p,a,req,d);
 return jsonb_build_object('ok',true);
end $$;
notify pgrst,'reload schema';
commit;

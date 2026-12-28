begin;
-- Structured supply delivery follows the existing guest-ticket lifecycle and stock source ledger.
alter table hotel_private.room_service_jobs
 add column supply_ticket uuid references hotel_private.guest_tickets(id),
 add column supply_title text,
 add column supply_qty integer,
 add column supply_returnable boolean,
 add constraint room_supply_snapshot check(
 (supply_ticket is null and supply_title is null and supply_qty is null and supply_returnable is null)
 or (supply_ticket is not null and reservation_id is not null and kind='delivery' and supply_title is not null
 and supply_qty is not null and supply_qty>0 and supply_returnable is not null)
 );
create unique index room_service_one_live_supply_ticket on hotel_private.room_service_jobs(supply_ticket)
 where supply_ticket is not null and status<>'cancelled';
create or replace function hotel_private.room_service_json(j hotel_private.room_service_jobs, code text)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('id',j.id,'room',code,'kind',j.kind,'instruction',j.instruction,'worker',j.worker_label,
 'sender',j.assigned_label,'status',j.status,'version',j.version,'assignedAt',j.assigned_at,'startedAt',j.started_at,
 'completedAt',j.completed_at,'cancelledAt',j.cancelled_at,'supply',case when j.supply_ticket is not null then
 jsonb_build_object('title',j.supply_title,'qty',j.supply_qty,'returnable',j.supply_returnable) end)
$$;
create or replace function hotel_private.room_work(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); audience text:=hotel_private.portal_session(null); op text:=d->>'op';
 rid uuid:=(d->>'roomId')::uuid; worker uuid:=(d->>'workerId')::uuid; booking uuid:=(d->>'reservationId')::uuid;
 req uuid:=(d->>'requestId')::uuid; ticket uuid:=(d->>'ticketId')::uuid; supply hotel_private.guest_tickets; title text; k text:=d->>'kind'; msg text:=btrim(d->>'instruction');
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
   if j.supply_ticket is not null then
    perform 1 from hotel_private.reservation_stays s where s.company_id=c and s.property_id=p and s.reservation_id=j.reservation_id and s.room_id=j.room_id and s.checked_out_at is null for update;
    if not found then raise invalid_parameter_value;end if;
    update hotel_private.guest_tickets gt set state='done' where gt.id=j.supply_ticket and gt.res=j.reservation_id and gt.kind='supply' and gt.state='sent';
    if not found then raise invalid_parameter_value;end if;
    insert into hotel_private.guest_actions(ticket,actor,action,details) values(j.supply_ticket,actor,'roomDeliveryCompleted',jsonb_build_object('job',j.id,'qty',j.supply_qty));
   end if;
   update hotel_private.room_service_jobs set status='completed',completed_at=clock_timestamp(),version=version+1 where id=j.id;
  elsif op='cancel' then
   if j.supply_ticket is not null then
    update hotel_private.guest_tickets gt set state='open',worker=null where gt.id=j.supply_ticket and gt.res=j.reservation_id and gt.kind='supply' and gt.state='sent';
    if not found then raise invalid_parameter_value;end if;
    insert into hotel_private.guest_actions(ticket,actor,action,details) values(j.supply_ticket,actor,'roomDeliveryCancelled',jsonb_build_object('job',j.id));
   end if;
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
   'supplyRequests',coalesce((select jsonb_agg(to_jsonb(q) order by q.title,q.id) from (
    select gt.id,gt.res as "reservationId",gm.title,gt.qty,gt.returnable
    from hotel_private.guest_tickets gt join hotel_private.reservation_stays st on st.reservation_id=gt.res
    join hotel_private.guest_menu gm on gm.id=gt.item and gm.company_id=c and gm.property_id=p
    where st.company_id=c and st.property_id=p and st.room_id=rid and st.checked_out_at is null
    and gt.kind='supply' and gt.state='open' order by gt.created,gt.id limit 100
   ) q),'[]'::jsonb),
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
   if (j.room_id,j.reservation_id,j.assignee,j.kind,j.instruction,j.assigned_by,j.supply_ticket) is distinct from (rid,booking,worker,k,msg,actor,ticket) then raise invalid_parameter_value;end if;
   return jsonb_build_object('id',j.id);
  end if;
  if booking is not null then
   perform 1 from hotel_private.reservation_stays s where s.reservation_id=booking and s.company_id=c and s.property_id=p and s.room_id=rid and s.checked_out_at is null for update;
   if not found then raise invalid_parameter_value;end if;
  end if;
  if ticket is not null then
   if k is distinct from 'delivery' or booking is null then raise invalid_parameter_value;end if;
   select gt.* into strict supply from hotel_private.guest_tickets gt where gt.id=ticket and gt.res=booking and gt.kind='supply' and gt.state='open' for update;
   select gm.title into strict title from hotel_private.guest_menu gm where gm.id=supply.item and gm.company_id=c and gm.property_id=p and gm.kind='supply';
  end if;
  select display_name into sender from hotel_private.operational_staff_labels where company_id=c and property_id=p and user_id=actor;
  select display_name into recipient from hotel_private.operational_staff_labels where company_id=c and property_id=p and user_id=worker;
  insert into hotel_private.room_service_jobs(company_id,property_id,room_id,reservation_id,kind,instruction,assignee,assigned_by,assigned_label,worker_label,request_id,supply_ticket,supply_title,supply_qty,supply_returnable)
  values(c,p,rid,booking,k,msg,worker,actor,coalesce(sender,case audience when 'platform' then 'Platform owner' when 'management' then 'Hotel management' else 'Reception' end),coalesce(recipient,'Employee '||left(worker::text,8)),req,ticket,title,supply.qty,supply.returnable) returning * into j;
  if ticket is not null then
   update hotel_private.guest_tickets gt set state='sent',worker=left(j.worker_label,80) where gt.id=ticket and gt.state='open';
   if not found then raise invalid_parameter_value;end if;
   insert into hotel_private.guest_actions(ticket,actor,action,details) values(ticket,actor,'roomDeliveryAssigned',jsonb_build_object('job',j.id,'qty',j.supply_qty));
  end if;
  return jsonb_build_object('id',j.id);
 end if;
 raise invalid_parameter_value;
end $$;
notify pgrst,'reload schema';
commit;

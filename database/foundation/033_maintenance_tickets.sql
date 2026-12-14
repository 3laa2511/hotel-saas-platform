-- B1.4d: scoped maintenance incidents and conservative inventory suspension.
begin;
create table hotel_private.maintenance_tickets(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,room_id uuid not null,
 description text not null check(length(btrim(description)) between 1 and 500),
 severity text not null check(severity in ('routine','urgent')),
 status text not null check(status in ('reported','inProgress','repaired','closed')),
 inventory_block text check(inventory_block in ('outOfService','outOfOrder')),
 version bigint not null default 1 check(version>0),reported_by uuid not null,
 created_at timestamptz not null default clock_timestamp(),updated_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,id),
 foreign key(company_id,property_id,room_id) references hotel_private.rooms(company_id,property_id,id),
 check(status<>'closed' or inventory_block is null)
);
create unique index one_open_maintenance_ticket on hotel_private.maintenance_tickets(company_id,property_id,room_id) where status<>'closed';
create table hotel_private.maintenance_ticket_events(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,ticket_id uuid not null,
 request_id uuid not null,actor_id uuid not null,action text not null check(action in ('report','start','repair','block','close')),
 previous_version bigint not null,next_version bigint not null check(next_version=previous_version+1),
 reason text not null check(length(btrim(reason)) between 1 and 500),block_target text,severity text,
 occurred_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,request_id),unique(ticket_id,next_version),
 foreign key(company_id,property_id,ticket_id) references hotel_private.maintenance_tickets(company_id,property_id,id)
);
alter table hotel_private.maintenance_tickets enable row level security;
alter table hotel_private.maintenance_ticket_events enable row level security;
revoke all on hotel_private.maintenance_tickets,hotel_private.maintenance_ticket_events from public,anon,authenticated;

create function hotel_private.can_manage_maintenance(c uuid,p uuid,inventory boolean)
returns boolean language sql stable security invoker set search_path='' as $$
 select hotel_private.current_session_exists()
 and exists(select 1 from public.hotel_companies co join public.hotel_properties pr on pr.company_id=co.id where co.id=c and pr.id=p and co.active and pr.active)
 and exists(select 1 from public.hotel_memberships m where m.company_id=c and m.user_id=auth.uid() and m.active)
 and (exists(select 1 from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=auth.uid() and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
 or (not inventory and exists(select 1 from public.hotel_department_grants g join public.hotel_departments d on d.company_id=g.company_id and d.property_id=g.property_id and d.id=g.department_id
 where g.company_id=c and g.property_id=p and g.user_id=auth.uid() and g.role='maintenanceManager' and d.code='maintenance' and d.active and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))))
$$;
revoke all on function hotel_private.can_manage_maintenance(uuid,uuid,boolean) from public,anon,authenticated;
create function hotel_private.maintenance_action(c uuid,p uuid,r uuid,req uuid,expected_ticket uuid,expected_version bigint,op text,why text,severity text,block_target text)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();clean text:=nullif(btrim(why),''); prior hotel_private.maintenance_ticket_events%rowtype;t hotel_private.maintenance_tickets%rowtype;room hotel_private.rooms%rowtype;today date;next_status text;next_block text;readiness text;
begin
 if op is null or op not in ('report','start','repair','block','close') or r is null or req is null or expected_version is null or expected_version<0 or (expected_ticket is null)<>(op='report') or (expected_version=0)<>(op='report') or clean is null or length(clean)>500
 or (op='report' and (severity is null or severity not in ('routine','urgent'))) or (op<>'report' and severity is not null)
 or (op='block' and (block_target is null or block_target not in ('outOfService','outOfOrder'))) or (op<>'block' and block_target is not null) then raise exception 'invalid_maintenance_action' using errcode='22023';end if;
 if not (hotel_private.can_manage_maintenance(c,p,op in ('block','close')) or (op='report' and (hotel_private.can_manage_readiness(c,p,false) or hotel_private.can_manage_stays(c,p)))) then raise exception 'scope_forbidden' using errcode='42501';end if;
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

create function hotel_private.maintenance_worklist(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare manager boolean; inventory boolean; items jsonb; rooms jsonb; total bigint;
begin
 manager:=hotel_private.can_manage_maintenance(c,p,false);inventory:=hotel_private.can_manage_maintenance(c,p,true);
 if not manager and not hotel_private.can_manage_readiness(c,p,false) and not hotel_private.can_manage_stays(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select count(*) into total from hotel_private.maintenance_tickets t where t.company_id=c and t.property_id=p and (t.status<>'closed' or t.updated_at>=now()-interval '7 days');
 select coalesce(jsonb_agg(to_jsonb(x) order by x.priority,x.updated_at desc,x.id),'[]'::jsonb) into items from (
 select t.id,t.room_id,r.code as room_code,r.inventory_status,t.description,t.severity,t.status,t.inventory_block,t.version,t.updated_at,
 case when t.status='closed' then 2 when t.severity='urgent' then 0 else 1 end as priority
 from hotel_private.maintenance_tickets t join hotel_private.rooms r on r.company_id=t.company_id and r.property_id=t.property_id and r.id=t.room_id
 where t.company_id=c and t.property_id=p and (t.status<>'closed' or t.updated_at>=now()-interval '7 days') order by priority,t.updated_at desc,t.id limit 200) x;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.room_code,x.room_id),'[]'::jsonb) into rooms from (
 select r.id as room_id,r.code as room_code from hotel_private.rooms r where r.company_id=c and r.property_id=p and not exists(select 1 from hotel_private.maintenance_tickets t where t.room_id=r.id and t.status<>'closed') order by r.code,r.id limit 200) x;
 return jsonb_build_object('items',items,'rooms',rooms,'canManage',manager,'canControlInventory',inventory,'ticketCount',total);
end $$;
revoke all on function hotel_private.maintenance_action(uuid,uuid,uuid,uuid,uuid,bigint,text,text,text,text),hotel_private.maintenance_worklist(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.maintenance_action(uuid,uuid,uuid,uuid,uuid,bigint,text,text,text,text),hotel_private.maintenance_worklist(uuid,uuid) to authenticated;
create function public.hotel_maintenance_action(c uuid,p uuid,r uuid,req uuid,expected_ticket uuid,expected_version bigint,op text,why text,severity text,block_target text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.maintenance_action(c,p,r,req,expected_ticket,expected_version,op,why,severity,block_target) $$;
create function public.hotel_maintenance_worklist(c uuid,p uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.maintenance_worklist(c,p) $$;
revoke all on function public.hotel_maintenance_action(uuid,uuid,uuid,uuid,uuid,bigint,text,text,text,text),public.hotel_maintenance_worklist(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_maintenance_action(uuid,uuid,uuid,uuid,uuid,bigint,text,text,text,text),public.hotel_maintenance_worklist(uuid,uuid) to authenticated;
-- An urgent unresolved incident blocks admission even if there is a pre-existing booking.
create function hotel_private.guard_urgent_maintenance_arrival()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform 1 from hotel_private.rooms r where r.company_id=new.company_id and r.property_id=new.property_id and r.id=new.room_id for update;
 if exists(select 1 from hotel_private.maintenance_tickets t where t.company_id=new.company_id and t.property_id=new.property_id and t.room_id=new.room_id and t.severity='urgent' and t.status<>'closed') then
  raise exception 'urgent_maintenance_review_required' using errcode='22023';
 end if;
 return new;
end $$;
revoke all on function hotel_private.guard_urgent_maintenance_arrival() from public,anon,authenticated;
create trigger guard_urgent_maintenance_arrival before insert on hotel_private.reservation_stays for each row execute function hotel_private.guard_urgent_maintenance_arrival();
commit;

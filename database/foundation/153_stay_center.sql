-- Existing hotels keep midnight until a manager chooses a service-day boundary.
create table hotel_private.stay_center_log(
 id bigint generated always as identity primary key,company_id uuid not null,property_id uuid not null,
 res uuid, actor uuid not null, at_time timestamptz not null default clock_timestamp(),
 reason text not null check(length(btrim(reason)) between 3 and 500), previous jsonb not null, revised jsonb not null,
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 foreign key(company_id,property_id,res) references hotel_private.reservations(company_id,property_id,id)
);
create index stay_center_history on hotel_private.stay_center_log(company_id,property_id,res,id desc);
alter table hotel_private.stay_center_log enable row level security;
revoke all on hotel_private.stay_center_log from public,anon,authenticated;
create function hotel_private.service_cutoff(c uuid,p uuid) returns interval language sql stable security invoker set search_path='' as $$
 select coalesce((select (l.revised->>'start')::time-time '00:00' from hotel_private.stay_center_log l
 where l.company_id=c and l.property_id=p and l.res is null order by l.id desc limit 1),interval '0')
$$;
revoke all on function hotel_private.service_cutoff(uuid,uuid) from public,anon,authenticated;
create or replace function hotel_private.limit_guest_request() returns trigger
language plpgsql security definer set search_path='' as $$
declare lim hotel_private.guest_menu; zone_name text; cut interval;
begin
 select m.* into strict lim from hotel_private.guest_menu m where m.id=new.item;
 select pr.time_zone into strict zone_name from public.hotel_properties pr
 join hotel_private.reservation_stays s on s.company_id=pr.company_id and s.property_id=pr.id
 where s.reservation_id=new.res and s.checked_out_at is null and pr.id=lim.property_id and pr.company_id=lim.company_id for update of s;
 cut:=hotel_private.service_cutoff(lim.company_id,lim.property_id);
 if new.qty>lim.per_order or (lim.per_day is not null and new.qty+(
   select coalesce(sum(t.qty-t.returned_qty),0) from hotel_private.guest_tickets t
   where t.res=new.res and t.item=new.item and t.state not in ('rejected','returned')
   and ((t.created at time zone zone_name)-cut)::date=((new.created at time zone zone_name)-cut)::date
 )>lim.per_day) then new.state:='exception'; end if;
 return new;
end $$;
create function hotel_private.stay_center(c uuid,p uuid,d jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid(); op text:=d->>'op'; mgr boolean; tz text; cut interval; today date; hotel_day date; start_day date; end_day date;
 entry jsonb; result jsonb; line jsonb; sid uuid; previous_data jsonb; revised_data jsonb; stamp text; page_offset integer;
begin
 if actor is null or not hotel_private.branch_session(c,p,null) then raise insufficient_privilege; end if;
 if (hotel_private.portal_session(null)='guest') is distinct from coalesce(op='batch' and d->>'staff'='false',false) then raise insufficient_privilege;end if;
 select h.time_zone into strict tz from public.hotel_properties h join public.hotel_companies co on co.id=h.company_id where h.id=p and h.company_id=c and h.active and co.active;
 cut:=hotel_private.service_cutoff(c,p);
 today:=(now() at time zone tz)::date;
 hotel_day:=((now() at time zone tz)-cut)::date;
 stamp:=to_char(time '00:00'+cut,'HH24:MI');
 if op='batch' then
  if jsonb_typeof(d->'staff') is distinct from 'boolean' or jsonb_typeof(d->'lines') is distinct from 'array'
    or jsonb_array_length(d->'lines') not between 1 and 12
    or (select count(distinct (j->>'item')::uuid) from jsonb_array_elements(d->'lines') j)<>jsonb_array_length(d->'lines')
    or (select count(distinct (j->>'requestId')::uuid) from jsonb_array_elements(d->'lines') j)<>jsonb_array_length(d->'lines')
    then raise invalid_parameter_value; end if;
  result:='[]';
  for line in select * from jsonb_array_elements(d->'lines') loop
    if (line->>'kind') not in ('supply','cafe') or line->>'kind' is null or (line->>'qty')::int not between 1 and 999 then raise invalid_parameter_value; end if;
    entry:=hotel_private.guest_services(c,p,jsonb_build_object('op','request','staff',d->'staff','stay',d->'stay',
      'item',line->'item','kind',line->'kind','qty',line->'qty','price',line->'price','currency',d->'currency',
      'note',d->'note','requestId',line->'requestId','method',case when line->>'kind'='cafe' then d->'method' end));
    result:=result||jsonb_build_array(entry);
  end loop;
  return jsonb_build_object('tickets',result);
 end if;
 if not hotel_private.can_manage_stays(c,p) then raise insufficient_privilege;end if;
 mgr:=exists(select from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=actor and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()));
 if op in ('correct','setDay') then
  if not mgr then raise insufficient_privilege;end if;
  if op='setDay' then
   if coalesce(d->>'start','') !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise invalid_parameter_value;end if;
   perform pg_advisory_xact_lock(hashtextextended('service-day:'||p::text,0));
   previous_data:=jsonb_build_object('start',to_char(time '00:00'+hotel_private.service_cutoff(c,p),'HH24:MI'));
   revised_data:=jsonb_build_object('start',d->>'start');
  else
   sid:=(d->>'stay')::uuid;
   select jsonb_build_object('name',b.guest_name,'phone',coalesce(b.guest_phone,'')) into strict previous_data
   from hotel_private.reservations b join hotel_private.reservation_stays s on s.reservation_id=b.id
   where b.company_id=c and b.property_id=p and b.id=sid for update of b;
   if previous_data is distinct from (d->'before') or coalesce(length(btrim(d->>'name')),0) not between 1 and 160
    or (coalesce(d->>'phone','')<>'' and d->>'phone' !~ '^[+]?[0-9]{7,15}$') then raise invalid_parameter_value; end if;
   update hotel_private.reservations set guest_name=btrim(d->>'name'),guest_phone=nullif(d->>'phone','')
    where company_id=c and property_id=p and id=sid returning jsonb_build_object('name',guest_name,'phone',coalesce(guest_phone,'')) into revised_data;
  end if;
  insert into hotel_private.stay_center_log(company_id,property_id,res,actor,reason,previous,revised)
   values(c,p,sid,actor,d->>'reason',previous_data,revised_data);
  return jsonb_build_object('saved',true);
 end if;
 result:=jsonb_build_object('zone',tz,'start',stamp,'day',hotel_day,'today',today,'now',now(),'manager',mgr);
 if op='pulse' then
  return result||jsonb_build_object('rooms',coalesce((select jsonb_agg(jsonb_build_object(
   'id',s.room_id,'room',r.code,'guest',b.guest_name,'stay',s.reservation_id,'departure',a.departure,
   'expected',(a.departure+coalesce(pol.check_out,time '12:00')) at time zone tz,
   'open',q.n,'approval',q.approval,'oldest',q.oldest))
   from hotel_private.reservation_stays s join hotel_private.reservations b on b.id=s.reservation_id
   join hotel_private.room_allocations a on a.id=s.allocation_id join hotel_private.rooms r on r.id=s.room_id
   left join hotel_private.property_stay_policy pol on pol.company_id=c and pol.property_id=p
   cross join lateral (select count(*) n,count(*) filter(where t.state='exception') approval,min(t.created) oldest from hotel_private.guest_tickets t
    where t.res=s.reservation_id and t.state in ('open','sent','exception','delivered')) q
   where s.company_id=c and s.property_id=p and s.checked_out_at is null),'[]'));
 elsif op='file' then
  sid:=(d->>'stay')::uuid;
  select jsonb_build_object('name',b.guest_name,'phone',coalesce(b.guest_phone,''),'room',r.code,'arrival',s.checked_in_at,'out',s.checked_out_at,'due',a.departure,
  'events',coalesce((select jsonb_agg(jsonb_build_object('event',e.event,'info',e.info,'at_time',e.at_time,'staff',coalesce(lab.display_name,left(e.staff::text,8))) order by e.at_time desc) from (
    select s.checked_in_at at_time,'arrival' event,s.checked_in_by staff,'' info
    union all select s.checked_out_at,'departure',s.checked_out_by,'' where s.checked_out_at is not null
    union all select l.at_time,'correction',l.actor,l.reason from hotel_private.stay_center_log l where l.company_id=c and l.property_id=p and l.res=sid
    union all select v.changed_at,case when v.in_house_extension then 'extension' else 'dates' end,v.actor_id,
      old.departure::text||' → '||n.departure::text||' · '||v.reason from hotel_private.reservation_date_changes v join hotel_private.room_allocations old on old.id=v.previous_allocation_id join hotel_private.room_allocations n on n.id=v.next_allocation_id where v.reservation_id=sid
    union all select g.at_time,g.action,g.actor,coalesce(m.title,t.kind)||' × '||t.qty::text from hotel_private.guest_actions g join hotel_private.guest_tickets t on t.id=g.ticket left join hotel_private.guest_menu m on m.id=t.item where t.res=sid
    union all select mv.changed_at,'move',mv.actor_id,src.code||' → '||dst.code||' · '||mv.reason from hotel_private.reservation_room_changes mv join hotel_private.rooms src on src.id=mv.previous_room_id join hotel_private.rooms dst on dst.id=mv.next_room_id where mv.company_id=c and mv.property_id=p and mv.reservation_id=sid
    union all select step.at_time,step.action,step.person,j.worker_label||' · '||j.instruction from hotel_private.room_service_jobs j
    cross join lateral (values (j.assigned_at,'assigned',j.assigned_by),(j.started_at,'started',j.assignee),(j.completed_at,'completed',j.assignee),(j.cancelled_at,'cancelled',j.cancelled_by)) step(at_time,action,person)
    where j.company_id=c and j.property_id=p and j.reservation_id=sid and step.at_time is not null
  ) e left join hotel_private.operational_staff_labels lab on lab.user_id=e.staff and lab.company_id=c and lab.property_id=p),'[]')) into strict entry from hotel_private.reservation_stays s join hotel_private.reservations b on b.id=s.reservation_id
  join hotel_private.rooms r on r.id=s.room_id join hotel_private.room_allocations a on a.id=s.allocation_id
  where s.company_id=c and s.property_id=p and s.reservation_id=sid;
  return result||entry;
 elsif op in ('history','consumption','orders') then
  start_day:=coalesce((d->>'from')::date,hotel_day);end_day:=coalesce((d->>'to')::date,start_day);
  page_offset:=coalesce((d->>'offset')::int,0);
  if end_day-start_day not between 0 and 365 or page_offset<0 then raise invalid_parameter_value;end if;
  if op='history' then
   select jsonb_agg(q) into entry from (
    select s.reservation_id id,r.code room,b.guest_name guest,s.checked_in_at arrival,s.checked_out_at actual,a.departure due,
     exists(select from hotel_private.reservation_date_changes v join hotel_private.room_allocations prior on prior.id=v.previous_allocation_id where v.reservation_id=s.reservation_id and v.in_house_extension and prior.departure between start_day and end_day) extended
    from hotel_private.reservation_stays s join hotel_private.rooms r on r.id=s.room_id join hotel_private.reservations b on b.id=s.reservation_id join hotel_private.room_allocations a on a.id=s.allocation_id
    where s.company_id=c and s.property_id=p and (a.departure between start_day and end_day or ((s.checked_out_at at time zone tz)-cut)::date between start_day and end_day or exists(select from hotel_private.reservation_date_changes v join hotel_private.room_allocations prior on prior.id=v.previous_allocation_id where v.reservation_id=s.reservation_id and v.in_house_extension and prior.departure between start_day and end_day))
    order by a.departure,s.reservation_id limit 101 offset page_offset) q;
  elsif op='consumption' then
   if not mgr then raise insufficient_privilege;end if;
   select jsonb_agg(q) into entry from (
    select case d->>'group' when 'hour' then to_char(e.occurred_at at time zone tz,'YYYY-MM-DD HH24:00') when 'month' then to_char((e.occurred_at at time zone tz)-cut,'YYYY-MM') else to_char((e.occurred_at at time zone tz)-cut,'YYYY-MM-DD') end period,
    m.title,sum(e.qty) qty,count(*) orders,count(distinct s.room_id) rooms
    from hotel_private.guest_consumption_events e join hotel_private.guest_menu m on m.id=e.menu_item join hotel_private.reservation_stays s on s.reservation_id=e.reservation_id
    where e.company_id=c and e.property_id=p and ((e.occurred_at at time zone tz)-cut)::date between start_day and end_day
    group by 1,2 order by 1 desc,2 limit 101 offset page_offset) q;
  else
   select jsonb_agg(q) into entry from (
    select t.id,t.res stay,t.created,r.code room,b.guest_name guest,m.title,t.qty,t.state
    from hotel_private.guest_tickets t join hotel_private.reservation_stays s on s.reservation_id=t.res join hotel_private.reservations b on b.id=t.res join hotel_private.rooms r on r.id=s.room_id join hotel_private.guest_menu m on m.id=t.item
    where s.company_id=c and s.property_id=p and ((t.created at time zone tz)-cut)::date between start_day and end_day order by t.created desc,t.id limit 101 offset page_offset) q;
  end if;
  return result||jsonb_build_object('rows',coalesce(entry,'[]'));
 end if;
 raise invalid_parameter_value;
end $$;
create function public.hotel_stay_center(c uuid,p uuid,d jsonb) returns jsonb language sql security invoker set search_path='' as $$select hotel_private.stay_center(c,p,d)$$;
revoke all on function hotel_private.stay_center(uuid,uuid,jsonb),public.hotel_stay_center(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function hotel_private.stay_center(uuid,uuid,jsonb),public.hotel_stay_center(uuid,uuid,jsonb) to authenticated;
create or replace function hotel_private.guest_services(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare result jsonb;
begin
 result:=hotel_private.guest_services_v151(c,p,d-'orderCap'-'dayCap');
 if d->>'op'='menu' and (d?'orderCap' or d?'dayCap') then
  update hotel_private.guest_menu set
   per_order=case when d?'orderCap' then (d->>'orderCap')::int else per_order end,
   per_day=case when d?'dayCap' then (d->>'dayCap')::int else per_day end
  where company_id=c and property_id=p and id=(result->>'id')::uuid;
  if not found then raise insufficient_privilege; end if;
 elsif d->>'op'='view' then
  return result||jsonb_build_object('dayStart',to_char(time '00:00'+hotel_private.service_cutoff(c,p),'HH24:MI'),'hotelZone',(select time_zone from public.hotel_properties where company_id=c and id=p),'serverTime',now(),'menu',coalesce((select jsonb_agg(j||jsonb_build_object(
   'orderCap',m.per_order,'dayCap',m.per_day) order by ord)
   from jsonb_array_elements(result->'menu') with ordinality as a(j,ord)
   join hotel_private.guest_menu m on m.id=(j->>'id')::uuid and m.company_id=c and m.property_id=p),'[]'));
 end if;
 return result;
end $$;

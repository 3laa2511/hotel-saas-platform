-- B1.4i: room usage and maintenance history, management-only read model.
begin;
create index room_move_history_report_idx on hotel_private.reservation_room_changes(company_id,property_id,next_room_id,changed_at) where in_house_effective_date is not null;
create index room_maintenance_history_report_idx on hotel_private.maintenance_tickets(company_id,property_id,room_id,created_at desc,id desc);
create index room_stay_report_idx on hotel_private.reservation_stays(company_id,property_id,checked_in_at);
create function hotel_private.room_history_report(c uuid,p uuid,from_day date,to_day date,after_code text,after_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare today date;tz text;lo timestamptz;hi timestamptz;items jsonb;totals jsonb;next_cursor jsonb;
begin
 if not hotel_private.can_manage_maintenance(c,p,false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select pr.time_zone,(now() at time zone pr.time_zone)::date into tz,today from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 from_day:=coalesce(from_day,today-29);to_day:=coalesce(to_day,today);
 if not isfinite(from_day) or not isfinite(to_day) or to_day<from_day or to_day>today or to_day-from_day>365 or (after_code is null)<>(after_id is null) or length(after_code)>32 then raise exception 'invalid_report_range' using errcode='22023';end if;
 lo:=from_day::timestamp at time zone tz;hi:=(to_day+1)::timestamp at time zone tz;
 with entries as (
  select a.room_id,s.reservation_id,s.checked_in_at as entered_at from hotel_private.reservation_stays s join hotel_private.room_allocations a on a.company_id=s.company_id and a.property_id=s.property_id and a.id=s.check_in_allocation_id
  where s.company_id=c and s.property_id=p
  union all
  select m.next_room_id,m.reservation_id,m.changed_at from hotel_private.reservation_room_changes m where m.company_id=c and m.property_id=p and m.in_house_effective_date is not null
 ), usage as (
  select e.room_id,count(*) as entries_all,count(*) filter(where e.entered_at>=lo and e.entered_at<hi) as entries_period,
  count(distinct e.reservation_id) filter(where e.entered_at>=lo and e.entered_at<hi) as bookings_period,max(e.entered_at) as last_entry_at from entries e group by e.room_id
 ), tickets as (
  select t.room_id,count(*) as faults_all,count(*) filter(where t.created_at>=lo and t.created_at<hi) as faults_period,
  count(*) filter(where t.status in ('reported','inProgress')) as unrepaired_now,
  count(*) filter(where t.status='repaired') as awaiting_approval_now,
  count(*) filter(where t.status<>'closed') as open_now,
  count(*) filter(where t.status<>'closed' and t.severity='urgent') as urgent_now
  from hotel_private.maintenance_tickets t where t.company_id=c and t.property_id=p group by t.room_id
 ), repairs as (
  select t.room_id,count(*) as repairs_all,count(*) filter(where e.occurred_at>=lo and e.occurred_at<hi) as repairs_period,max(e.occurred_at) as last_repair_at
  from hotel_private.maintenance_ticket_events e join hotel_private.maintenance_tickets t on t.company_id=e.company_id and t.property_id=e.property_id and t.id=e.ticket_id
  where e.company_id=c and e.property_id=p and e.action='repair' group by t.room_id
 ), classified as (
  select r.id as room_id,r.code as room_code,r.inventory_status,
  coalesce(u.entries_all,0) as entries_all,coalesce(u.entries_period,0) as entries_period,coalesce(u.bookings_period,0) as bookings_period,u.last_entry_at,
  coalesce(t.faults_all,0) as faults_all,coalesce(t.faults_period,0) as faults_period,coalesce(t.unrepaired_now,0) as unrepaired_now,coalesce(t.awaiting_approval_now,0) as awaiting_approval_now,coalesce(t.open_now,0) as open_now,coalesce(t.urgent_now,0) as urgent_now,
  coalesce(f.repairs_all,0) as repairs_all,coalesce(f.repairs_period,0) as repairs_period,f.last_repair_at
  from hotel_private.rooms r left join usage u on u.room_id=r.id left join tickets t on t.room_id=r.id left join repairs f on f.room_id=r.id where r.company_id=c and r.property_id=p
 ), page as (select * from classified x where after_code is null or (x.room_code,x.room_id)>(after_code,after_id) order by x.room_code,x.room_id limit 101),
 shown as (select * from page order by room_code,room_id limit 100)
 select (select coalesce(jsonb_agg(to_jsonb(x) order by x.room_code,x.room_id),'[]'::jsonb) from shown x),
 jsonb_build_object('rooms',count(*),'neverUsed',count(*) filter(where entries_all=0),'unusedInPeriod',count(*) filter(where entries_period=0),'roomsRepairedInPeriod',count(*) filter(where repairs_period>0),'roomsRepeatedRepair',count(*) filter(where repairs_all>1),'roomsWithUnrepaired',count(*) filter(where unrepaired_now>0),'roomsAwaitingApproval',count(*) filter(where awaiting_approval_now>0),'entriesPeriod',coalesce(sum(entries_period),0),'faultsPeriod',coalesce(sum(faults_period),0),'repairsPeriod',coalesce(sum(repairs_period),0)),
 (select case when (select count(*) from page)>100 then (select jsonb_build_object('code',x.room_code,'id',x.room_id) from shown x order by x.room_code desc,x.room_id desc limit 1) else null end)
 into items,totals,next_cursor from classified;
 return jsonb_build_object('businessDate',today,'from',from_day,'to',to_day,'totals',totals,'items',items,'nextCursor',next_cursor);
end $$;
create function hotel_private.room_maintenance_history(c uuid,p uuid,r uuid,after_time timestamptz,after_id uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare items jsonb;next_cursor jsonb;room_code text;
begin
 if not hotel_private.can_manage_maintenance(c,p,false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if (after_time is null)<>(after_id is null) or (after_time is not null and not isfinite(after_time)) then raise exception 'invalid_history_cursor' using errcode='22023';end if;
 select x.code into room_code from hotel_private.rooms x where x.company_id=c and x.property_id=p and x.id=r;
 if not found then raise exception 'room_unavailable' using errcode='22023';end if;
 with page as (
  select t.id,t.description,t.severity,t.status,t.created_at,t.updated_at from hotel_private.maintenance_tickets t where t.company_id=c and t.property_id=p and t.room_id=r
  and (after_time is null or (t.created_at,t.id)<(after_time,after_id)) order by t.created_at desc,t.id desc limit 51
 ), shown as (select * from page order by created_at desc,id desc limit 50)
 select (select coalesce(jsonb_agg(to_jsonb(x)||jsonb_build_object('events',(select coalesce(jsonb_agg(jsonb_build_object('action',e.action,'reason',e.reason,'occurred_at',e.occurred_at) order by e.next_version),'[]'::jsonb) from hotel_private.maintenance_ticket_events e where e.company_id=c and e.property_id=p and e.ticket_id=x.id)) order by x.created_at desc,x.id desc),'[]'::jsonb) from shown x),
 (select case when (select count(*) from page)>50 then (select jsonb_build_object('time',x.created_at,'id',x.id) from shown x order by x.created_at,x.id limit 1) else null end)
 into items,next_cursor;
 return jsonb_build_object('roomId',r,'roomCode',room_code,'items',items,'nextCursor',next_cursor);
end $$;
revoke all on function hotel_private.room_history_report(uuid,uuid,date,date,text,uuid),hotel_private.room_maintenance_history(uuid,uuid,uuid,timestamptz,uuid) from public,anon,authenticated;
grant execute on function hotel_private.room_history_report(uuid,uuid,date,date,text,uuid),hotel_private.room_maintenance_history(uuid,uuid,uuid,timestamptz,uuid) to authenticated;
create function public.hotel_room_history_report(c uuid,p uuid,from_day date,to_day date,after_code text,after_id uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.room_history_report(c,p,from_day,to_day,after_code,after_id) $$;
create function public.hotel_room_maintenance_history(c uuid,p uuid,r uuid,after_time timestamptz,after_id uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.room_maintenance_history(c,p,r,after_time,after_id) $$;
revoke all on function public.hotel_room_history_report(uuid,uuid,date,date,text,uuid),public.hotel_room_maintenance_history(uuid,uuid,uuid,timestamptz,uuid) from public,anon,authenticated;
grant execute on function public.hotel_room_history_report(uuid,uuid,date,date,text,uuid),public.hotel_room_maintenance_history(uuid,uuid,uuid,timestamptz,uuid) to authenticated;
commit;

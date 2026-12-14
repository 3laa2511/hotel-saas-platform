-- B1.5h: discover only currently authorized HR properties.
begin;
create function hotel_private.workforce_scopes() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare items jsonb;total bigint;
begin
 if not hotel_private.current_session_exists() then raise exception 'scope_forbidden' using errcode='42501';end if;
 with selected as (
 select p.company_id,p.id as property_id,c.name as company_name,p.name as property_name,p.code as property_code,
 hotel_private.workforce_manager(p.company_id,p.id) as can_manage,
 hotel_private.workforce_eligible(p.company_id,p.id,auth.uid()) as can_self
 from public.hotel_memberships m join public.hotel_companies c on c.id=m.company_id join public.hotel_properties p on p.company_id=c.id
 where m.user_id=auth.uid() and m.active and c.active and p.active
 ), eligible as (select * from selected where can_manage or can_self)
 select (select coalesce(jsonb_agg(to_jsonb(x) order by x.company_name,x.property_name,x.property_id),'[]') from (select * from eligible order by company_name,property_name,property_id limit 200) x),count(*) into items,total from eligible;
 return jsonb_build_object('items',items,'count',total);
end $$;
revoke all on function hotel_private.workforce_scopes() from public,anon,authenticated;
grant execute on function hotel_private.workforce_scopes() to authenticated;
create function public.hotel_workforce_scopes() returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.workforce_scopes() $$;
revoke all on function public.hotel_workforce_scopes() from public,anon,authenticated;
grant execute on function public.hotel_workforce_scopes() to authenticated;
create or replace function hotel_private.cleaning_dispatch_plan(c uuid,p uuid)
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
 select distinct g.user_id from public.hotel_department_grants g where g.company_id=c and g.property_id=p and hotel_private.eligible_cleaner(c,p,g.user_id) and not exists(select 1 from hotel_private.workforce_time_off x where x.worker_id=g.user_id and x.status='approved' and x.starts_at<=statement_timestamp() and x.ends_at>statement_timestamp())
 ), ranked as (
 select u.user_id,l.display_name,coalesce(w.active_tasks,0) as active_tasks,coalesce(w.planned_minutes,0) as planned_minutes,exists(select 1 from hotel_private.workforce_shifts sh join hotel_private.effective_workforce_attendance a on a.shift_id=sh.id and a.kind='checkIn' where sh.company_id=c and sh.property_id=p and sh.worker_id=u.user_id and sh.starts_at<=statement_timestamp() and sh.ends_at>statement_timestamp() and a.occurred_at<=statement_timestamp() and not exists(select 1 from hotel_private.effective_workforce_attendance o where o.shift_id=sh.id and o.kind='checkOut')) as checked_in_on_shift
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
 (select coalesce(jsonb_agg(to_jsonb(y) order by y.checked_in_on_shift desc,y.planned_minutes,y.active_tasks,y.user_id),'[]') from (select * from ranked order by checked_in_on_shift desc,planned_minutes,active_tasks,user_id limit 200) y),
 (select coalesce(jsonb_agg(to_jsonb(y) order by y.type_code,y.room_type_id),'[]') from (select * from type_rows order by type_code,room_type_id limit 100) y),
 (select count(*) from priority),(select count(*) from ranked),(select count(*) from type_rows)
 into items,workers,types,room_count,worker_count,type_count;
 return jsonb_build_object('businessDate',today,'items',items,'workers',workers,'roomTypes',types,'roomCount',room_count,'workerCount',worker_count,'roomTypeCount',type_count);
end $$;


commit;

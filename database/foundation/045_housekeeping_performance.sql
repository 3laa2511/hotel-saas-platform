-- B1.4p: evidence-based housekeeping metrics; no payroll or employee scoring.
begin;
create index cleaning_completion_report_idx on hotel_private.cleaning_task_events(company_id,property_id,occurred_at,task_id) where action='cleaned';
create function hotel_private.housekeeping_performance(c uuid,p uuid,from_day date,to_day date)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare today date;tz text;lo timestamptz;hi timestamptz;totals jsonb;workers jsonb;types jsonb;worker_count bigint;type_count bigint;
begin
 if not hotel_private.can_manage_readiness(c,p,true) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select pr.time_zone,(now() at time zone pr.time_zone)::date into tz,today from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 from_day:=coalesce(from_day,today-29);to_day:=coalesce(to_day,today);
 if not isfinite(from_day) or not isfinite(to_day) or from_day>to_day or to_day>today or to_day-from_day>365 then raise exception 'invalid_report_range' using errcode='22023';end if;
 lo:=from_day::timestamp at time zone tz;hi:=(to_day+1)::timestamp at time zone tz;
 with attempts as (
 select e.id,e.task_id,t.room_id,r.room_type_id,rt.code as type_code,e.actor_id as lead,
 coalesce(a.actual_members,array[e.actor_id]) as members,
 extract(epoch from e.occurred_at-st.occurred_at)/60 as elapsed,
 ins.action as result,
 not exists(select 1 from hotel_private.cleaning_task_events v where v.task_id=e.task_id and v.action='cleaned' and v.next_version<e.next_version) as first_attempt
 from hotel_private.cleaning_task_events e join hotel_private.cleaning_tasks t on t.id=e.task_id
 join hotel_private.rooms r on r.id=t.room_id join hotel_private.room_types rt on rt.id=r.room_type_id
 join hotel_private.cleaning_task_events st on st.task_id=e.task_id and st.action='started' and st.next_version=e.previous_version
 left join hotel_private.cleaning_team_attestations a on a.start_event_id=st.id
 left join hotel_private.cleaning_task_events ins on ins.task_id=e.task_id and ins.previous_version=e.next_version and ins.action in ('inspected','rework')
 where e.company_id=c and e.property_id=p and e.action='cleaned' and e.occurred_at>=lo and e.occurred_at<hi
 ), participation as (
 select a.*,u.worker_id from attempts a cross join lateral unnest(a.members) u(worker_id)
 ), worker_metrics as (
 select worker_id,count(*) as attempts,count(distinct room_id) as rooms,count(*) filter(where cardinality(members)=1) as solo_attempts,
 count(*) filter(where cardinality(members)>1) as team_attempts,count(*) filter(where lead=worker_id) as lead_attempts,
 count(*) filter(where first_attempt and result is not null) as first_inspected,count(*) filter(where first_attempt and result='inspected') as first_passed,
 count(*) filter(where result='rework') as rework_attempts,count(*) filter(where result is null) as pending_inspection,
 round(avg(elapsed) filter(where cardinality(members)=1 and elapsed>=0),2) as avg_solo_minutes,
 round(avg(elapsed) filter(where cardinality(members)>1 and elapsed>=0),2) as avg_team_elapsed_minutes
 from participation group by worker_id
 ), workload as (
 select u.worker_id,count(*) filter(where t.status='assigned') as assigned_now,count(*) filter(where t.status='inProgress') as in_progress_now,count(*) filter(where t.status='inspection') as inspection_now
 from hotel_private.cleaning_tasks t cross join lateral unnest(hotel_private.current_cleaning_roster(t.id)) u(worker_id)
 where t.company_id=c and t.property_id=p and t.status in ('assigned','inProgress','inspection') group by u.worker_id
 ), eligible as (
 select distinct g.user_id as worker_id from public.hotel_department_grants g where g.company_id=c and g.property_id=p and hotel_private.eligible_cleaner(c,p,g.user_id)
 ), ids as (select worker_id from eligible union select worker_id from worker_metrics union select worker_id from workload),
 worker_rows as (
 select i.worker_id,l.display_name,(el.worker_id is not null) as eligible_now,
 coalesce(m.attempts,0) as attempts,coalesce(m.rooms,0) as rooms,coalesce(m.solo_attempts,0) as solo_attempts,coalesce(m.team_attempts,0) as team_attempts,coalesce(m.lead_attempts,0) as lead_attempts,
 coalesce(m.first_inspected,0) as first_inspected,coalesce(m.first_passed,0) as first_passed,coalesce(m.rework_attempts,0) as rework_attempts,coalesce(m.pending_inspection,0) as pending_inspection,
 m.avg_solo_minutes,m.avg_team_elapsed_minutes,coalesce(w.assigned_now,0) as assigned_now,coalesce(w.in_progress_now,0) as in_progress_now,coalesce(w.inspection_now,0) as inspection_now
 from ids i left join eligible el using(worker_id) left join worker_metrics m using(worker_id) left join workload w using(worker_id)
 left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=i.worker_id
 ), type_rows as (
 select room_type_id,type_code,count(*) as attempts,count(*) filter(where cardinality(members)=1) as solo_attempts,count(*) filter(where cardinality(members)>1) as team_attempts,
 round(avg(elapsed) filter(where cardinality(members)=1 and elapsed>=0),2) as avg_solo_minutes,
 round(avg(elapsed) filter(where cardinality(members)>1 and elapsed>=0),2) as avg_team_elapsed_minutes
 from attempts group by room_type_id,type_code
 )
 select (select jsonb_build_object('attempts',count(*),'rooms',count(distinct room_id),'soloAttempts',count(*) filter(where cardinality(members)=1),'teamAttempts',count(*) filter(where cardinality(members)>1),'firstInspected',count(*) filter(where first_attempt and result is not null),'firstPassed',count(*) filter(where first_attempt and result='inspected'),'reworkAttempts',count(*) filter(where result='rework'),'pendingInspection',count(*) filter(where result is null),'approvedAttempts',count(*) filter(where result='inspected'),'queuedNow',(select count(*) from hotel_private.cleaning_tasks t where t.company_id=c and t.property_id=p and t.status='queued')) from attempts),
 (select coalesce(jsonb_agg(to_jsonb(x) order by x.worker_id),'[]') from (select * from worker_rows order by worker_id limit 200) x),
 (select count(*) from worker_rows),
 (select coalesce(jsonb_agg(to_jsonb(x) order by x.type_code,x.room_type_id),'[]') from (select * from type_rows order by type_code,room_type_id limit 100) x),
 (select count(*) from type_rows)
 into totals,workers,worker_count,types,type_count;
 return jsonb_build_object('businessDate',today,'from',from_day,'to',to_day,'totals',totals,'workers',workers,'workerCount',worker_count,'roomTypes',types,'roomTypeCount',type_count);
end $$;
revoke all on function hotel_private.housekeeping_performance(uuid,uuid,date,date) from public,anon,authenticated;
grant execute on function hotel_private.housekeeping_performance(uuid,uuid,date,date) to authenticated;
create function public.hotel_housekeeping_performance(c uuid,p uuid,from_day date,to_day date) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.housekeeping_performance(c,p,from_day,to_day) $$;
revoke all on function public.hotel_housekeeping_performance(uuid,uuid,date,date) from public,anon,authenticated;
grant execute on function public.hotel_housekeeping_performance(uuid,uuid,date,date) to authenticated;
commit;

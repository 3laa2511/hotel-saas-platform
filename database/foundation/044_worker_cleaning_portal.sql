-- B1.4o: self-only worker read boundaries, independent of management grants.
begin;
create function hotel_private.worker_cleaning_worklist(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare supervisor boolean; items jsonb; workers jsonb; candidates jsonb:='[]'::jsonb; total bigint;
begin
 if not hotel_private.can_manage_readiness(c,p,false) or not hotel_private.eligible_cleaner(c,p,auth.uid()) then raise exception 'scope_forbidden' using errcode='42501';end if;
 supervisor:=false;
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
create function hotel_private.worker_cleaning_alerts(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare manager boolean;items jsonb;totals jsonb;stamp timestamptz:=now();
begin
 if not hotel_private.can_manage_readiness(c,p,false) or not hotel_private.eligible_cleaner(c,p,auth.uid()) then raise exception 'scope_forbidden' using errcode='42501';end if;
 manager:=false;
 with current_tasks as (
 select t.id as task_id,t.room_id,r.code as room_code,t.status,t.version,t.assignee_id,
 e.id as assignment_id,e.occurred_at as assigned_at,
 receipt.acknowledged_at,
 started.occurred_at as started_at
 from hotel_private.cleaning_tasks t join hotel_private.rooms r on r.company_id=t.company_id and r.property_id=t.property_id and r.id=t.room_id
 join hotel_private.cleaning_task_events e on e.id=hotel_private.current_cleaning_assignment(t.id)
 left join hotel_private.cleaning_task_receipts receipt on receipt.assignment_event_id=e.id and receipt.worker_id=case when manager then t.assignee_id else auth.uid() end
 left join hotel_private.cleaning_task_events started on started.task_id=t.id and started.action='started' and started.next_version=t.version
 where t.company_id=c and t.property_id=p and t.status in ('assigned','inProgress')
 and (manager or (hotel_private.eligible_cleaner(c,p,auth.uid()) and auth.uid()=any(hotel_private.current_cleaning_roster(t.id))))
 ), alerts as (
 select x.*,case when x.status='assigned' and x.acknowledged_at is null and stamp>=x.assigned_at+interval '15 minutes' then 'receiptOverdue'
 when x.status='assigned' and x.acknowledged_at is null then 'newAssignment'
 when x.status='assigned' and x.assignee_id=auth.uid() and stamp>=x.acknowledged_at+interval '15 minutes' then 'startOverdue'
 when x.status='inProgress' and stamp>=x.started_at+interval '60 minutes' then 'cleaningOverdue' end as kind
 from current_tasks x
 ), filtered as (select * from alerts where kind is not null)
 select (select coalesce(jsonb_agg(to_jsonb(x) order by x.assigned_at,x.task_id),'[]') from (select * from filtered order by assigned_at,task_id limit 100) x),
 jsonb_build_object('total',count(*),'newAssignment',count(*) filter(where kind='newAssignment'),'receiptOverdue',count(*) filter(where kind='receiptOverdue'),'startOverdue',count(*) filter(where kind='startOverdue'),'cleaningOverdue',count(*) filter(where kind='cleaningOverdue'))
 into items,totals from filtered;
 return jsonb_build_object('asOf',stamp,'managerView',manager,'items',items,'totals',totals);
end $$;
revoke all on function hotel_private.worker_cleaning_worklist(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.worker_cleaning_worklist(uuid,uuid) to authenticated;
create function public.hotel_worker_cleaning_worklist(c uuid,p uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.worker_cleaning_worklist(c,p) $$;
revoke all on function public.hotel_worker_cleaning_worklist(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_worker_cleaning_worklist(uuid,uuid) to authenticated;
revoke all on function hotel_private.worker_cleaning_alerts(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.worker_cleaning_alerts(uuid,uuid) to authenticated;
create function public.hotel_worker_cleaning_alerts(c uuid,p uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.worker_cleaning_alerts(c,p) $$;
revoke all on function public.hotel_worker_cleaning_alerts(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_worker_cleaning_alerts(uuid,uuid) to authenticated;
commit;

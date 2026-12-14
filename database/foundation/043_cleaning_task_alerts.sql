-- B1.4n: scoped in-app cleaning alerts, based on authoritative assignments.
begin;
create function hotel_private.cleaning_task_alerts(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare manager boolean;items jsonb;totals jsonb;stamp timestamptz:=now();
begin
 if not hotel_private.can_manage_readiness(c,p,false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 manager:=hotel_private.can_manage_readiness(c,p,true);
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
 when x.status='assigned' and stamp>=x.acknowledged_at+interval '15 minutes' then 'startOverdue'
 when x.status='inProgress' and stamp>=x.started_at+interval '60 minutes' then 'cleaningOverdue' end as kind
 from current_tasks x
 ), filtered as (select * from alerts where kind is not null)
 select (select coalesce(jsonb_agg(to_jsonb(x) order by x.assigned_at,x.task_id),'[]') from (select * from filtered order by assigned_at,task_id limit 100) x),
 jsonb_build_object('total',count(*),'newAssignment',count(*) filter(where kind='newAssignment'),'receiptOverdue',count(*) filter(where kind='receiptOverdue'),'startOverdue',count(*) filter(where kind='startOverdue'),'cleaningOverdue',count(*) filter(where kind='cleaningOverdue'))
 into items,totals from filtered;
 return jsonb_build_object('asOf',stamp,'managerView',manager,'items',items,'totals',totals);
end $$;
revoke all on function hotel_private.cleaning_task_alerts(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.cleaning_task_alerts(uuid,uuid) to authenticated;
create function public.hotel_cleaning_task_alerts(c uuid,p uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.cleaning_task_alerts(c,p) $$;
revoke all on function public.hotel_cleaning_task_alerts(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_cleaning_task_alerts(uuid,uuid) to authenticated;
commit;

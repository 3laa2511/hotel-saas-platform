begin;
-- Access requires an active hotel mandate, even for a platform administrator.
create function hotel_private.operations_inbox(skip_rows integer, include_closed boolean)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid(); result jsonb;
begin
 if not hotel_private.current_session_exists() or u is null then raise insufficient_privilege;end if;
 if skip_rows is null or skip_rows<0 or include_closed is null then raise invalid_parameter_value;end if;
 with scope as materialized (
  select h.company_id,h.id,co.name||' / '||h.name||' · '||h.code as hotel
  from public.hotel_properties h join public.hotel_companies co on co.id=h.company_id
  join public.hotel_memberships m on m.company_id=co.id and m.user_id=u and m.active
  where co.active and h.active and hotel_private.branch_session(co.id,h.id,null)
  and (exists(select from public.hotel_company_grants g where g.company_id=co.id and g.user_id=u and g.role='companyOwner'
   and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
   or exists(select from public.hotel_property_grants g where g.company_id=co.id and g.property_id=h.id and g.user_id=u and g.role='propertyManager'
   and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())))
 ), issues as (
  select t.id,t.property_id,t.room_id,'maintenance' as kind,t.status,t.created_at,t.status='closed' as resolved,t.severity='urgent' as urgent
  from hotel_private.maintenance_tickets t join scope s on s.company_id=t.company_id and s.id=t.property_id
  union all
  select t.id,t.property_id,t.room_id,'cleaning',t.status,t.created_at,t.status='completed',false
  from hotel_private.cleaning_tasks t join scope s on s.company_id=t.company_id and s.id=t.property_id
  union all
  select t.id,v.property_id,v.room_id,t.kind,t.state,t.created,t.state in ('done','returned','rejected'),t.state='exception'
  from hotel_private.guest_tickets t join hotel_private.reservation_stays v on v.reservation_id=t.res
  join scope s on s.company_id=v.company_id and s.id=v.property_id
 ), page as materialized (
  select * from issues where include_closed or not resolved order by resolved,urgent desc,created_at desc,id limit 51 offset skip_rows
 )
 select coalesce(jsonb_agg(jsonb_build_object('id',i.id,'propertyId',s.id,'hotel',s.hotel,'room',r.code,'kind',i.kind,
  'status',i.status,'created',i.created_at,'urgent',i.urgent,'resolved',i.resolved,
  'owner',coalesce(x.technician_name,ma.technician_id::text,c.assignee_id::text,g.worker,reply.actor::text),
  'response',case i.kind
    when 'maintenance' then (select min(e.occurred_at) from hotel_private.maintenance_ticket_events e where e.ticket_id=i.id and e.action='start')
    when 'cleaning' then (select min(e.occurred_at) from hotel_private.cleaning_task_events e where e.task_id=i.id and e.action='started')
    else reply.sent_at end,
  'detail',coalesce(t.description,g.note),
  'last',coalesce(g.reply,(select e.reason from hotel_private.maintenance_ticket_events e where e.ticket_id=t.id order by next_version desc limit 1),
  (select e.reason from hotel_private.cleaning_task_events e where e.task_id=c.id order by next_version desc limit 1)))
  order by i.resolved,i.urgent desc,i.created_at desc,i.id),'[]'::jsonb) into result
 from page i join scope s on s.id=i.property_id join hotel_private.rooms r on r.id=i.room_id and r.property_id=s.id and r.company_id=s.company_id
 left join hotel_private.maintenance_tickets t on i.kind='maintenance' and t.id=i.id and t.property_id=s.id
 left join hotel_private.maintenance_assignments ma on ma.ticket_id=t.id
 left join hotel_private.external_maintenance_assignments x on x.ticket_id=t.id
 left join hotel_private.cleaning_tasks c on i.kind='cleaning' and c.id=i.id and c.property_id=s.id
 left join hotel_private.guest_tickets g on i.kind not in ('cleaning','maintenance') and g.id=i.id
 left join lateral (select sent_at,actor from hotel_private.guest_messages where ticket=g.id and from_staff order by sent_at,id limit 1) reply on true;
 return result;
end $$;
create function public.hotel_operations_inbox(skip_rows integer,include_closed boolean)
returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.operations_inbox(skip_rows,include_closed) $$;
revoke all on function public.hotel_operations_inbox(integer,boolean),hotel_private.operations_inbox(integer,boolean) from public,anon,service_role;
grant execute on function public.hotel_operations_inbox(integer,boolean),hotel_private.operations_inbox(integer,boolean) to authenticated;
commit;

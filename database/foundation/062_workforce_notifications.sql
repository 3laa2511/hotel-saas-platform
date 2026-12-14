-- B1.5l: scoped in-app HR inbox derived from durable workflow events.
begin;
create table hotel_private.workforce_notification_reads(
 company_id uuid not null,property_id uuid not null,user_id uuid not null,event_key text not null,
 read_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,user_id,event_key),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 foreign key(company_id,user_id) references public.hotel_memberships(company_id,user_id),
 check(length(event_key) between 1 and 120)
);
alter table hotel_private.workforce_notification_reads enable row level security;
revoke all on hotel_private.workforce_notification_reads from public,anon,authenticated;
create function hotel_private.workforce_notification_events(c uuid,p uuid,self_only boolean)
returns table(event_key text,kind text,item_id uuid,occurred_at timestamptz) language plpgsql stable security definer set search_path='' as $$
declare manager boolean:=self_only is false and hotel_private.workforce_manager(c,p);
begin
 if not hotel_private.current_session_exists() or (not manager and (self_only is distinct from true or not hotel_private.workforce_eligible(c,p,auth.uid()))) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if manager then
  return query
   select 'timeOffReview:'||x.id::text,'timeOffReview'::text,x.id,x.created_at from hotel_private.workforce_time_off x where x.company_id=c and x.property_id=p and x.status='pending' and x.worker_id<>auth.uid()
   union all select 'swapReview:'||x.id::text,'swapReview',x.id,x.peer_at from hotel_private.workforce_swaps x where x.company_id=c and x.property_id=p and x.status='pendingManager' and auth.uid() not in (x.requester_id,x.peer_id)
   union all select 'correctionReview:'||x.id::text,'correctionReview',x.id,x.created_at from hotel_private.workforce_corrections x where x.company_id=c and x.property_id=p and x.status='pending' and x.worker_id<>auth.uid();
 else
  return query
   select 'shiftPublished:'||s.id::text,'shiftPublished'::text,s.id,s.created_at from hotel_private.workforce_shifts s where s.company_id=c and s.property_id=p and s.worker_id=auth.uid() and s.version=1 and not s.cancelled and s.ends_at>=now()-interval '7 days'
   union all select 'shiftChanged:'||s.id::text||':'||e.next_version::text,'shiftChanged',s.id,e.occurred_at from hotel_private.workforce_shifts s join hotel_private.workforce_shift_changes e on e.shift_id=s.id and e.next_version=s.version where s.company_id=c and s.property_id=p and s.worker_id=auth.uid() and e.occurred_at>=now()-interval '90 days'
   union all select 'timeOff:'||x.id::text||':'||x.status,'timeOff'||initcap(x.status),x.id,coalesce(x.cancelled_at,x.decided_at) from hotel_private.workforce_time_off x where x.company_id=c and x.property_id=p and x.worker_id=auth.uid() and x.status in ('approved','rejected','cancelled') and coalesce(x.cancelled_at,x.decided_at)>=now()-interval '90 days'
   union all select 'swapPeer:'||x.id::text,'swapPeer',x.id,x.created_at from hotel_private.workforce_swaps x where x.company_id=c and x.property_id=p and x.peer_id=auth.uid() and x.status='pendingPeer'
   union all select 'swap:'||x.id::text||':'||x.status,'swap'||initcap(x.status),x.id,coalesce(x.manager_at,x.peer_at) from hotel_private.workforce_swaps x where x.company_id=c and x.property_id=p and auth.uid() in (x.requester_id,x.peer_id) and x.status in ('approved','rejected') and coalesce(x.manager_at,x.peer_at)>=now()-interval '90 days'
   union all select 'correction:'||x.id::text||':'||x.status,'correction'||initcap(x.status),x.id,x.decided_at from hotel_private.workforce_corrections x where x.company_id=c and x.property_id=p and x.worker_id=auth.uid() and x.status in ('approved','rejected') and x.decided_at>=now()-interval '90 days';
 end if;
end $$;
revoke all on function hotel_private.workforce_notification_events(uuid,uuid,boolean) from public,anon,authenticated;
create function hotel_private.workforce_notification_register(c uuid,p uuid,self_only boolean) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare items jsonb;total bigint;unread bigint;
begin
 with selected as (select e.event_key,e.kind,e.item_id,e.occurred_at,r.read_at from hotel_private.workforce_notification_events(c,p,self_only) e left join hotel_private.workforce_notification_reads r on r.company_id=c and r.property_id=p and r.user_id=auth.uid() and r.event_key=e.event_key)
 select (select coalesce(jsonb_agg(to_jsonb(y) order by (y.read_at is null) desc,y.occurred_at desc,y.event_key),'[]') from (select * from selected order by (read_at is null) desc,occurred_at desc,event_key limit 100) y),count(*),count(*) filter(where read_at is null) into items,total,unread from selected;
 return jsonb_build_object('managerView',not self_only,'items',items,'count',total,'unread',unread);
end $$;
create function hotel_private.read_workforce_notification(c uuid,p uuid,self_only boolean,key text) returns uuid language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 if key is null or length(key) not between 1 and 120 then raise exception 'invalid_notification' using errcode='22023';end if;
 select e.item_id into target from hotel_private.workforce_notification_events(c,p,self_only) e where e.event_key=key;
 if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
 insert into hotel_private.workforce_notification_reads(company_id,property_id,user_id,event_key) values(c,p,auth.uid(),key) on conflict do nothing;
 return target;
end $$;
revoke all on function hotel_private.workforce_notification_register(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function hotel_private.workforce_notification_register(uuid,uuid,boolean) to authenticated;
create function public.hotel_workforce_notification_register(c uuid,p uuid,self_only boolean) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.workforce_notification_register(c,p,self_only) $$;
revoke all on function public.hotel_workforce_notification_register(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.hotel_workforce_notification_register(uuid,uuid,boolean) to authenticated;
revoke all on function hotel_private.read_workforce_notification(uuid,uuid,boolean,text) from public,anon,authenticated;
grant execute on function hotel_private.read_workforce_notification(uuid,uuid,boolean,text) to authenticated;
create function public.hotel_read_workforce_notification(c uuid,p uuid,self_only boolean,key text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.read_workforce_notification(c,p,self_only,key) $$;
revoke all on function public.hotel_read_workforce_notification(uuid,uuid,boolean,text) from public,anon,authenticated;
grant execute on function public.hotel_read_workforce_notification(uuid,uuid,boolean,text) to authenticated;
commit;

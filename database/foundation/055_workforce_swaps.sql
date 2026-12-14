-- B1.5f: two-party consent and independent atomic approval of shift swaps.
begin;
create table hotel_private.workforce_swaps(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,request_id uuid not null,
 first_shift uuid not null,second_shift uuid not null,requester_id uuid not null,peer_id uuid not null,first_version bigint not null,second_version bigint not null,
 first_start timestamptz not null,first_end timestamptz not null,second_start timestamptz not null,second_end timestamptz not null,
 reason text not null check(length(btrim(reason)) between 1 and 500),created_at timestamptz not null default clock_timestamp(),
 status text not null default 'pendingPeer' check(status in ('pendingPeer','pendingManager','approved','rejected')),
 peer_request uuid,peer_decision text check(peer_decision in ('approved','rejected')),peer_at timestamptz,peer_reason text,
 manager_request uuid,manager_id uuid,manager_decision text check(manager_decision in ('approved','rejected')),manager_at timestamptz,manager_reason text,
 unique(company_id,property_id,request_id),unique(company_id,property_id,peer_request),unique(company_id,property_id,manager_request),
 foreign key(company_id,property_id,first_shift) references hotel_private.workforce_shifts(company_id,property_id,id),
 foreign key(company_id,property_id,second_shift) references hotel_private.workforce_shifts(company_id,property_id,id),
 check(first_shift<>second_shift and requester_id<>peer_id),check(manager_id is null or manager_id not in (requester_id,peer_id))
);
alter table hotel_private.workforce_swaps enable row level security;
revoke all on hotel_private.workforce_swaps from public,anon,authenticated;
create function hotel_private.submit_workforce_swap(c uuid,p uuid,req uuid,own_shift uuid,other_shift uuid,expected_version bigint,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare a hotel_private.workforce_shifts%rowtype;b hotel_private.workforce_shifts%rowtype;r hotel_private.workforce_swaps%rowtype;w uuid;clean text:=nullif(btrim(why),'');stamp timestamptz;
begin
 if not hotel_private.current_session_exists() or not hotel_private.workforce_eligible(c,p,auth.uid()) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if req is null or own_shift is null or other_shift is null or own_shift=other_shift or expected_version is null or expected_version<1 or clean is null or length(clean)>500 then raise exception 'invalid_swap' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('swap-submit:'||c::text||':'||p::text||':'||req::text,0));
 select * into r from hotel_private.workforce_swaps x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if r.requester_id<>auth.uid() or r.first_shift<>own_shift or r.second_shift<>other_shift or r.first_version<>expected_version or r.reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return r.id;
 end if;
 select * into a from hotel_private.workforce_shifts x where x.company_id=c and x.property_id=p and x.id=own_shift and x.worker_id=auth.uid();
 if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
 select * into b from hotel_private.workforce_shifts x where x.company_id=c and x.property_id=p and x.id=other_shift and x.worker_id<>auth.uid();
 if not found then raise exception 'shift_unavailable' using errcode='22023';end if;
 for w in select u from unnest(array[a.worker_id,b.worker_id]) u order by u loop perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));end loop;
 select * into a from hotel_private.workforce_shifts x where x.id=own_shift for update;
 select * into b from hotel_private.workforce_shifts x where x.id=other_shift for update;
 stamp:=clock_timestamp();
 if a.worker_id<>auth.uid() or a.worker_id=b.worker_id or a.version<>expected_version or a.cancelled or b.cancelled or least(a.starts_at,b.starts_at)<=stamp or not hotel_private.workforce_eligible(c,p,b.worker_id) or exists(select 1 from hotel_private.workforce_attendance x where x.shift_id in (a.id,b.id)) or exists(select 1 from hotel_private.workforce_swaps x where x.status in ('pendingPeer','pendingManager') and (x.first_shift in (a.id,b.id) or x.second_shift in (a.id,b.id))) then raise exception 'swap_requires_review' using errcode='22023';end if;
 insert into hotel_private.workforce_swaps(company_id,property_id,request_id,first_shift,second_shift,requester_id,peer_id,first_version,second_version,first_start,first_end,second_start,second_end,reason) values(c,p,req,a.id,b.id,a.worker_id,b.worker_id,a.version,b.version,a.starts_at,a.ends_at,b.starts_at,b.ends_at,clean) returning id into r.id;
 return r.id;
end $$;
create function hotel_private.decide_workforce_swap(c uuid,p uuid,item uuid,req uuid,stage text,decision text,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare r hotel_private.workforce_swaps%rowtype;a hotel_private.workforce_shifts%rowtype;b hotel_private.workforce_shifts%rowtype;w uuid;clean text:=nullif(btrim(why),'');stamp timestamptz;note text;
begin
 if not hotel_private.current_session_exists() then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or stage is null or stage not in ('peer','manager') or decision is null or decision not in ('approved','rejected') or clean is null or length(clean)>500 then raise exception 'invalid_swap_decision' using errcode='22023';end if;
 if stage='manager' and not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended('swap-decision:'||stage||':'||c::text||':'||p::text||':'||req::text,0));
 select * into r from hotel_private.workforce_swaps x where x.company_id=c and x.property_id=p and x.id=item for update;
 if not found or (stage='peer' and (r.peer_id<>auth.uid() or not hotel_private.workforce_eligible(c,p,auth.uid()))) or (stage='manager' and auth.uid() in (r.requester_id,r.peer_id)) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if stage='peer' and r.peer_request=req then
  if r.peer_decision<>decision or r.peer_reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;return item;
 elsif stage='manager' and r.manager_request=req then
  if r.manager_id<>auth.uid() or r.manager_decision<>decision or r.manager_reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;return item;
 end if;
 if (stage='peer' and r.status<>'pendingPeer') or (stage='manager' and r.status<>'pendingManager') then raise exception 'swap_requires_review' using errcode='22023';end if;
 if decision='approved' then
  for w in select u from unnest(array[r.requester_id,r.peer_id]) u order by u loop perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));end loop;
  select * into a from hotel_private.workforce_shifts x where x.id=r.first_shift for update;
  select * into b from hotel_private.workforce_shifts x where x.id=r.second_shift for update;
  stamp:=clock_timestamp();
  if a.worker_id<>r.requester_id or b.worker_id<>r.peer_id or a.version<>r.first_version or b.version<>r.second_version or a.cancelled or b.cancelled or least(a.starts_at,b.starts_at)<=stamp or not hotel_private.workforce_eligible(c,p,a.worker_id) or not hotel_private.workforce_eligible(c,p,b.worker_id) or exists(select 1 from hotel_private.workforce_attendance x where x.shift_id in (a.id,b.id))
  or exists(select 1 from hotel_private.workforce_shifts x where not x.cancelled and x.id not in (a.id,b.id) and ((x.worker_id=a.worker_id and x.starts_at<b.ends_at and x.ends_at>b.starts_at) or (x.worker_id=b.worker_id and x.starts_at<a.ends_at and x.ends_at>a.starts_at)))
  or exists(select 1 from hotel_private.workforce_time_off x where x.status='approved' and ((x.worker_id=a.worker_id and x.starts_at<b.ends_at and x.ends_at>b.starts_at) or (x.worker_id=b.worker_id and x.starts_at<a.ends_at and x.ends_at>a.starts_at))) then raise exception 'swap_requires_review' using errcode='22023';end if;
  if stage='manager' then
   note:=left('Shift swap '||item::text||': '||clean,500);
   insert into hotel_private.workforce_shift_changes(company_id,property_id,shift_id,request_id,actor_id,previous_version,next_version,action,old_start,old_end,new_start,new_end,reason) values
   (c,p,a.id,gen_random_uuid(),auth.uid(),a.version,a.version+1,'reschedule',a.starts_at,a.ends_at,b.starts_at,b.ends_at,note),
   (c,p,b.id,gen_random_uuid(),auth.uid(),b.version,b.version+1,'reschedule',b.starts_at,b.ends_at,a.starts_at,a.ends_at,note);
   update hotel_private.workforce_shifts x set starts_at=b.starts_at,ends_at=b.ends_at,version=a.version+1 where x.id=a.id;
   update hotel_private.workforce_shifts x set starts_at=a.starts_at,ends_at=a.ends_at,version=b.version+1 where x.id=b.id;
  end if;
 end if;
 if stage='peer' then update hotel_private.workforce_swaps x set status=case when decision='approved' then 'pendingManager' else 'rejected' end,peer_request=req,peer_decision=decision,peer_at=clock_timestamp(),peer_reason=clean where x.id=item;
 else update hotel_private.workforce_swaps x set status=decision,manager_request=req,manager_id=auth.uid(),manager_decision=decision,manager_at=clock_timestamp(),manager_reason=clean where x.id=item;end if;
 return item;
end $$;
create function hotel_private.workforce_swap_register(c uuid,p uuid,self_only boolean) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare manager boolean:=self_only is false and hotel_private.workforce_manager(c,p);items jsonb;total bigint;
begin
 if not hotel_private.current_session_exists() or (not manager and (self_only is distinct from true or not hotel_private.workforce_eligible(c,p,auth.uid()))) then raise exception 'scope_forbidden' using errcode='42501';end if;
 with selected as (select x.id,x.first_shift,x.second_shift,x.requester_id,x.peer_id,x.first_start,x.first_end,x.second_start,x.second_end,x.reason,x.status,x.created_at,x.peer_at,x.peer_reason,x.manager_at,x.manager_reason,(x.peer_id=auth.uid()) as is_peer from hotel_private.workforce_swaps x where x.company_id=c and x.property_id=p and (manager or auth.uid() in (x.requester_id,x.peer_id)))
 select (select coalesce(jsonb_agg(to_jsonb(y) order by y.created_at desc,y.id),'[]') from (select * from selected order by created_at desc,id limit 200) y),count(*) into items,total from selected;
 return jsonb_build_object('managerView',manager,'items',items,'count',total);
end $$;
revoke all on function hotel_private.submit_workforce_swap(uuid,uuid,uuid,uuid,uuid,bigint,text) from public,anon,authenticated;
grant execute on function hotel_private.submit_workforce_swap(uuid,uuid,uuid,uuid,uuid,bigint,text) to authenticated;
create function public.hotel_submit_workforce_swap(c uuid,p uuid,req uuid,own_shift uuid,other_shift uuid,expected_version bigint,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.submit_workforce_swap(c,p,req,own_shift,other_shift,expected_version,why) $$;
revoke all on function public.hotel_submit_workforce_swap(uuid,uuid,uuid,uuid,uuid,bigint,text) from public,anon,authenticated;
grant execute on function public.hotel_submit_workforce_swap(uuid,uuid,uuid,uuid,uuid,bigint,text) to authenticated;
revoke all on function hotel_private.decide_workforce_swap(uuid,uuid,uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function hotel_private.decide_workforce_swap(uuid,uuid,uuid,uuid,text,text,text) to authenticated;
create function public.hotel_decide_workforce_swap(c uuid,p uuid,item uuid,req uuid,stage text,decision text,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.decide_workforce_swap(c,p,item,req,stage,decision,why) $$;
revoke all on function public.hotel_decide_workforce_swap(uuid,uuid,uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.hotel_decide_workforce_swap(uuid,uuid,uuid,uuid,text,text,text) to authenticated;
revoke all on function hotel_private.workforce_swap_register(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function hotel_private.workforce_swap_register(uuid,uuid,boolean) to authenticated;
create function public.hotel_workforce_swap_register(c uuid,p uuid,self_only boolean) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.workforce_swap_register(c,p,self_only) $$;
revoke all on function public.hotel_workforce_swap_register(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.hotel_workforce_swap_register(uuid,uuid,boolean) to authenticated;
commit;

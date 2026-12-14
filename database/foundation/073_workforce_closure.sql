-- Close stale swap blockers and expose the full eligible correction window.
begin;
alter table hotel_private.workforce_swaps drop constraint workforce_swaps_status_check,
 add constraint workforce_swaps_status_check check(status in ('pendingPeer','pendingManager','approved','rejected','withdrawn')),
 add column withdrawal_request uuid,add column withdrawn_at timestamptz,add column withdrawal_reason text,
 add unique(company_id,property_id,withdrawal_request),
 add constraint workforce_swap_withdrawal_check check((status='withdrawn' and withdrawal_request is not null and withdrawn_at is not null and withdrawal_reason is not null and length(btrim(withdrawal_reason)) between 1 and 500) or (status<>'withdrawn' and withdrawal_request is null and withdrawn_at is null and withdrawal_reason is null));
create function hotel_private.workforce_swap_stale(item uuid,as_of timestamptz) returns boolean language sql stable security definer set search_path='' as $$
 select coalesce((select a.cancelled or b.cancelled or a.version<>x.first_version or b.version<>x.second_version or least(a.starts_at,b.starts_at)<=as_of or not hotel_private.workforce_eligible(x.company_id,x.property_id,x.requester_id) or not hotel_private.workforce_eligible(x.company_id,x.property_id,x.peer_id)
 from hotel_private.workforce_swaps x join hotel_private.workforce_shifts a on a.id=x.first_shift join hotel_private.workforce_shifts b on b.id=x.second_shift where x.id=item),true)
$$;
revoke all on function hotel_private.workforce_swap_stale(uuid,timestamptz) from public,anon,authenticated;
create or replace function hotel_private.submit_workforce_swap(c uuid,p uuid,req uuid,own_shift uuid,other_shift uuid,expected_version bigint,why text) returns uuid language plpgsql security definer set search_path='' as $$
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
 if a.worker_id<>auth.uid() or a.worker_id=b.worker_id or a.version<>expected_version or a.cancelled or b.cancelled or least(a.starts_at,b.starts_at)<=stamp or not hotel_private.workforce_eligible(c,p,b.worker_id) or exists(select 1 from hotel_private.workforce_attendance x where x.shift_id in (a.id,b.id)) or exists(select 1 from hotel_private.workforce_swaps x where x.status in ('pendingPeer','pendingManager') and not hotel_private.workforce_swap_stale(x.id,stamp) and (x.first_shift in (a.id,b.id) or x.second_shift in (a.id,b.id))) then raise exception 'swap_requires_review' using errcode='22023';end if;
 insert into hotel_private.workforce_swaps(company_id,property_id,request_id,first_shift,second_shift,requester_id,peer_id,first_version,second_version,first_start,first_end,second_start,second_end,reason) values(c,p,req,a.id,b.id,a.worker_id,b.worker_id,a.version,b.version,a.starts_at,a.ends_at,b.starts_at,b.ends_at,clean) returning id into r.id;
 return r.id;
end $$;

create or replace function hotel_private.workforce_swap_register(c uuid,p uuid,self_only boolean) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare manager boolean:=self_only is false and hotel_private.workforce_manager(c,p);items jsonb;total bigint;
begin
 if not hotel_private.current_session_exists() or (not manager and (self_only is distinct from true or not hotel_private.workforce_eligible(c,p,auth.uid()))) then raise exception 'scope_forbidden' using errcode='42501';end if;
 with selected as (select x.id,x.first_shift,x.second_shift,x.requester_id,x.peer_id,x.first_start,x.first_end,x.second_start,x.second_end,x.reason,case when x.status in ('pendingPeer','pendingManager') and hotel_private.workforce_swap_stale(x.id,now()) then 'expired' else x.status end as status,x.created_at,x.peer_at,x.peer_reason,x.manager_at,x.manager_reason,x.withdrawn_at,x.withdrawal_reason,(x.peer_id=auth.uid()) as is_peer from hotel_private.workforce_swaps x where x.company_id=c and x.property_id=p and (manager or auth.uid() in (x.requester_id,x.peer_id)))
 select (select coalesce(jsonb_agg(to_jsonb(y) order by y.created_at desc,y.id),'[]') from (select * from selected order by created_at desc,id limit 200) y),count(*) into items,total from selected;
 return jsonb_build_object('managerView',manager,'items',items,'count',total);
end $$;

create function hotel_private.withdraw_workforce_swap(c uuid,p uuid,item uuid,req uuid,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare x hotel_private.workforce_swaps%rowtype;note text:=nullif(btrim(why),'');
begin
 if not hotel_private.current_session_exists() or not hotel_private.workforce_eligible(c,p,auth.uid()) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or note is null or length(note)>500 then raise exception 'invalid_withdrawal' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('swap-withdraw:'||c::text||':'||p::text||':'||req::text,0));
 select * into x from hotel_private.workforce_swaps r where r.company_id=c and r.property_id=p and r.id=item for update;
 if not found or x.requester_id<>auth.uid() then raise exception 'scope_forbidden' using errcode='42501';end if;
 if x.withdrawal_request=req then
  if x.withdrawal_reason<>note then raise exception 'idempotency_conflict' using errcode='22023';end if;return item;
 end if;
 if x.status not in ('pendingPeer','pendingManager') then raise exception 'swap_requires_review' using errcode='22023';end if;
 update hotel_private.workforce_swaps r set status='withdrawn',withdrawal_request=req,withdrawn_at=clock_timestamp(),withdrawal_reason=note where r.id=item;
 return item;
end $$;
create or replace function hotel_private.workforce_notification_events(c uuid,p uuid,self_only boolean)
returns table(event_key text,kind text,item_id uuid,occurred_at timestamptz) language plpgsql stable security definer set search_path='' as $$
declare manager boolean:=self_only is false and hotel_private.workforce_manager(c,p);
begin
 if not hotel_private.current_session_exists() or (not manager and (self_only is distinct from true or not hotel_private.workforce_eligible(c,p,auth.uid()))) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if manager then
  return query
   select 'timeOffReview:'||x.id::text,'timeOffReview'::text,x.id,x.created_at from hotel_private.workforce_time_off x where x.company_id=c and x.property_id=p and x.status='pending' and x.worker_id<>auth.uid()
   union all select 'swapReview:'||x.id::text,'swapReview',x.id,x.peer_at from hotel_private.workforce_swaps x where x.company_id=c and x.property_id=p and x.status='pendingManager' and not hotel_private.workforce_swap_stale(x.id,now()) and auth.uid() not in (x.requester_id,x.peer_id)
   union all select 'correctionReview:'||x.id::text,'correctionReview',x.id,x.created_at from hotel_private.workforce_corrections x where x.company_id=c and x.property_id=p and x.status='pending' and x.worker_id<>auth.uid();
 else
  return query
   select 'shiftPublished:'||s.id::text,'shiftPublished'::text,s.id,s.created_at from hotel_private.workforce_shifts s where s.company_id=c and s.property_id=p and s.worker_id=auth.uid() and s.version=1 and not s.cancelled and s.ends_at>=now()-interval '7 days'
   union all select 'shiftChanged:'||s.id::text||':'||e.next_version::text,'shiftChanged',s.id,e.occurred_at from hotel_private.workforce_shifts s join hotel_private.workforce_shift_changes e on e.shift_id=s.id and e.next_version=s.version where s.company_id=c and s.property_id=p and s.worker_id=auth.uid() and e.occurred_at>=now()-interval '90 days'
   union all select 'timeOff:'||x.id::text||':'||x.status,'timeOff'||initcap(x.status),x.id,coalesce(x.cancelled_at,x.decided_at) from hotel_private.workforce_time_off x where x.company_id=c and x.property_id=p and x.worker_id=auth.uid() and x.status in ('approved','rejected','cancelled') and coalesce(x.cancelled_at,x.decided_at)>=now()-interval '90 days'
   union all select 'swapPeer:'||x.id::text,'swapPeer',x.id,x.created_at from hotel_private.workforce_swaps x where x.company_id=c and x.property_id=p and x.peer_id=auth.uid() and x.status='pendingPeer' and not hotel_private.workforce_swap_stale(x.id,now())
   union all select 'swap:'||x.id::text||':'||x.status,'swap'||initcap(x.status),x.id,coalesce(x.manager_at,x.peer_at) from hotel_private.workforce_swaps x where x.company_id=c and x.property_id=p and auth.uid() in (x.requester_id,x.peer_id) and x.status in ('approved','rejected') and coalesce(x.manager_at,x.peer_at)>=now()-interval '90 days'
   union all select 'swapWithdrawn:'||x.id::text,'swapWithdrawn',x.id,x.withdrawn_at from hotel_private.workforce_swaps x where x.company_id=c and x.property_id=p and auth.uid() in (x.requester_id,x.peer_id) and x.status='withdrawn' and x.withdrawn_at>=now()-interval '90 days'
   union all select 'correction:'||x.id::text||':'||x.status,'correction'||initcap(x.status),x.id,x.decided_at from hotel_private.workforce_corrections x where x.company_id=c and x.property_id=p and x.worker_id=auth.uid() and x.status in ('approved','rejected') and x.decided_at>=now()-interval '90 days';
 end if;
end $$;

create or replace function hotel_push_delivery.take_one()
returns table(attempt_id uuid,endpoint text) language plpgsql security definer set search_path='' as $$
begin
 update hotel_private.push_attempts a set status='uncertain',finished_at=clock_timestamp() where a.status='attempted' and a.attempted_at<clock_timestamp()-interval '2 minutes';
 return query with candidates as (
 select d.id as device_id,e.event_key,e.event_at
 from hotel_private.push_devices d
 join hotel_private.customer_reservation_links l on l.company_id=d.company_id and l.property_id=d.property_id and l.user_id=d.user_id and l.revoked_at is null
 join hotel_private.customer_booking_events e on e.company_id=l.company_id and e.property_id=l.property_id and e.reservation_id=l.reservation_id
 where d.booking_enabled and e.event_at>=greatest(d.registered_at,l.linked_at) and e.event_at>=clock_timestamp()-interval '1 day'
 and e.kind in ('confirmed','cancelled','expired','room_changed','dates_changed','date_request_approved','date_request_rejected')
 union all
 select d.id,'offer:'||o.id::text,o.published_at
 from hotel_private.push_devices d join hotel_private.offer_subscriptions s on s.company_id=d.company_id and s.property_id=d.property_id and s.user_id=d.user_id
 join hotel_private.special_offers o on o.company_id=d.company_id and o.property_id=d.property_id
 join hotel_private.rate_plans rp on rp.company_id=o.company_id and rp.property_id=o.property_id and rp.id=o.rate_plan_id
 join public.hotel_properties pr on pr.company_id=d.company_id and pr.id=d.property_id
 where d.offer_enabled and o.published_at>=greatest(d.registered_at,s.subscribed_at) and o.published_at>=clock_timestamp()-interval '1 day'
 and o.withdrawn_at is null and o.ends_at>clock_timestamp() and rp.active and rp.currency=pr.currency and rp.valid_to>=(now() at time zone pr.time_zone)::date
 union all
 select d.id,'hr:shiftPublished:'||s.id::text,s.created_at from hotel_private.push_devices d join hotel_private.workforce_shifts s on s.company_id=d.company_id and s.property_id=d.property_id and s.worker_id=d.user_id
 where d.hr_enabled and s.version=1 and not s.cancelled and s.ends_at>clock_timestamp() and s.created_at>=greatest(d.registered_at,clock_timestamp()-interval '1 day') and hotel_private.workforce_eligible(d.company_id,d.property_id,d.user_id)
 union all
 select d.id,'hr:shiftChanged:'||s.id::text||':'||e.next_version::text,e.occurred_at from hotel_private.push_devices d join hotel_private.workforce_shifts s on s.company_id=d.company_id and s.property_id=d.property_id and s.worker_id=d.user_id join hotel_private.workforce_shift_changes e on e.shift_id=s.id and e.next_version=s.version
 where d.hr_enabled and e.occurred_at>=greatest(d.registered_at,clock_timestamp()-interval '1 day') and hotel_private.workforce_eligible(d.company_id,d.property_id,d.user_id)
 union all
 select d.id,'hr:timeOff:'||x.id::text||':'||x.status,coalesce(x.cancelled_at,x.decided_at) from hotel_private.push_devices d join hotel_private.workforce_time_off x on x.company_id=d.company_id and x.property_id=d.property_id and x.worker_id=d.user_id
 where d.hr_enabled and x.status in ('approved','rejected','cancelled') and coalesce(x.cancelled_at,x.decided_at)>=greatest(d.registered_at,clock_timestamp()-interval '1 day') and hotel_private.workforce_eligible(d.company_id,d.property_id,d.user_id)
 union all
 select d.id,'hr:swapPeer:'||x.id::text,x.created_at from hotel_private.push_devices d join hotel_private.workforce_swaps x on x.company_id=d.company_id and x.property_id=d.property_id and x.peer_id=d.user_id
 where d.hr_enabled and x.status='pendingPeer' and not hotel_private.workforce_swap_stale(x.id,clock_timestamp()) and x.created_at>=greatest(d.registered_at,clock_timestamp()-interval '1 day') and hotel_private.workforce_eligible(d.company_id,d.property_id,d.user_id)
 union all
 select d.id,'hr:swap:'||x.id::text||':'||x.status,coalesce(x.manager_at,x.peer_at) from hotel_private.push_devices d join hotel_private.workforce_swaps x on x.company_id=d.company_id and x.property_id=d.property_id and d.user_id in (x.requester_id,x.peer_id)
 where d.hr_enabled and x.status in ('approved','rejected') and coalesce(x.manager_at,x.peer_at)>=greatest(d.registered_at,clock_timestamp()-interval '1 day') and hotel_private.workforce_eligible(d.company_id,d.property_id,d.user_id)
 union all
 select d.id,'hr:correction:'||x.id::text||':'||x.status,x.decided_at from hotel_private.push_devices d join hotel_private.workforce_corrections x on x.company_id=d.company_id and x.property_id=d.property_id and x.worker_id=d.user_id
 where d.hr_enabled and x.status in ('approved','rejected') and x.decided_at>=greatest(d.registered_at,clock_timestamp()-interval '1 day') and hotel_private.workforce_eligible(d.company_id,d.property_id,d.user_id)
 ), picked as (
 select x.device_id,x.event_key from candidates x join hotel_private.push_devices d on d.id=x.device_id
 join auth.users u on u.id=d.user_id and u.email_confirmed_at is not null
 join public.hotel_properties pr on pr.company_id=d.company_id and pr.id=d.property_id and pr.active
 join public.hotel_companies co on co.id=d.company_id and co.active
 where d.active and d.expires_at>clock_timestamp() and hotel_private.valid_push_endpoint(d.endpoint)
 and not exists(select 1 from hotel_private.push_attempts a where a.device_id=x.device_id and a.event_key=x.event_key)
 order by x.event_at,x.event_key,x.device_id limit 1 for update of d skip locked
 ), inserted as (
 insert into hotel_private.push_attempts(device_id,event_key) select x.device_id,x.event_key from picked x on conflict do nothing returning push_attempts.attempt_id,push_attempts.device_id
 )
 select i.attempt_id,d.endpoint from inserted i join hotel_private.push_devices d on d.id=i.device_id;
end $$;


create function hotel_private.workforce_correction_candidates(c uuid,p uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare items jsonb;total bigint;
begin
 if not hotel_private.current_session_exists() or not hotel_private.workforce_eligible(c,p,auth.uid()) then raise exception 'scope_forbidden' using errcode='42501';end if;
 with selected as (select s.id,s.worker_id,s.starts_at,s.ends_at from hotel_private.workforce_shifts s where s.company_id=c and s.property_id=p and s.worker_id=auth.uid() and not s.cancelled and s.ends_at<=now() and s.ends_at>=now()-interval '30 days' and not exists(select 1 from hotel_private.workforce_corrections r where r.shift_id=s.id and r.status in ('pending','approved')))
 select (select coalesce(jsonb_agg(to_jsonb(x) order by x.ends_at desc,x.id),'[]') from (select * from selected order by ends_at desc,id limit 200) x),count(*) into items,total from selected;
 return jsonb_build_object('items',items,'count',total);
end $$;
revoke all on function hotel_private.withdraw_workforce_swap(uuid,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function hotel_private.withdraw_workforce_swap(uuid,uuid,uuid,uuid,text) to authenticated;
create function public.hotel_withdraw_workforce_swap(c uuid,p uuid,item uuid,req uuid,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.withdraw_workforce_swap(c,p,item,req,why) $$;
revoke all on function public.hotel_withdraw_workforce_swap(uuid,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.hotel_withdraw_workforce_swap(uuid,uuid,uuid,uuid,text) to authenticated;
revoke all on function hotel_private.workforce_correction_candidates(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.workforce_correction_candidates(uuid,uuid) to authenticated;
create function public.hotel_workforce_correction_candidates(c uuid,p uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.workforce_correction_candidates(c,p) $$;
revoke all on function public.hotel_workforce_correction_candidates(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_workforce_correction_candidates(uuid,uuid) to authenticated;
commit;

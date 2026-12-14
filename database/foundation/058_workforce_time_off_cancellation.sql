-- B1.5i: independently authorized cancellation of future approved time off.
begin;
alter table hotel_private.workforce_time_off drop constraint workforce_time_off_status_check;
alter table hotel_private.workforce_time_off add constraint workforce_time_off_status_check check(status in ('pending','approved','rejected','cancelled')),
 add column cancelled_by uuid,add column cancelled_at timestamptz,add column cancellation_reason text,add column cancellation_request uuid,
 add constraint workforce_time_off_cancellation_request_unique unique(company_id,property_id,cancellation_request),
 add constraint workforce_time_off_cancellation_consistency check(
 (status='cancelled' and cancelled_by is not null and cancelled_by<>worker_id and cancelled_at is not null and cancellation_request is not null and cancellation_reason is not null and length(btrim(cancellation_reason)) between 1 and 500)
 or (status<>'cancelled' and cancelled_by is null and cancelled_at is null and cancellation_request is null and cancellation_reason is null));
create function hotel_private.cancel_workforce_time_off(c uuid,p uuid,item uuid,req uuid,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare r hotel_private.workforce_time_off%rowtype;w uuid;clean text:=nullif(btrim(why),'');
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or clean is null or length(clean)>500 then raise exception 'invalid_cancellation' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-time-off-cancel:'||c::text||':'||p::text||':'||req::text,0));
 select * into r from hotel_private.workforce_time_off x where x.company_id=c and x.property_id=p and x.cancellation_request=req;
 if found then
  if r.id<>item or r.cancelled_by<>auth.uid() or r.cancellation_reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;return item;
 end if;
 select x.worker_id into w from hotel_private.workforce_time_off x where x.company_id=c and x.property_id=p and x.id=item;
 if not found or w=auth.uid() then raise exception 'scope_forbidden' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 select * into r from hotel_private.workforce_time_off x where x.company_id=c and x.property_id=p and x.id=item for update;
 if r.status<>'approved' or r.starts_at<=clock_timestamp() then raise exception 'time_off_requires_review' using errcode='22023';end if;
 update hotel_private.workforce_time_off x set status='cancelled',cancelled_by=auth.uid(),cancelled_at=clock_timestamp(),cancellation_reason=clean,cancellation_request=req where x.id=item;
 return item;
end $$;
revoke all on function hotel_private.cancel_workforce_time_off(uuid,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function hotel_private.cancel_workforce_time_off(uuid,uuid,uuid,uuid,text) to authenticated;
create function public.hotel_cancel_workforce_time_off(c uuid,p uuid,item uuid,req uuid,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.cancel_workforce_time_off(c,p,item,req,why) $$;
revoke all on function public.hotel_cancel_workforce_time_off(uuid,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.hotel_cancel_workforce_time_off(uuid,uuid,uuid,uuid,text) to authenticated;
create or replace function hotel_private.workforce_time_off_register(c uuid,p uuid,self_only boolean)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare manager boolean:=self_only is false and hotel_private.workforce_manager(c,p);items jsonb;total bigint;
begin
 if not hotel_private.current_session_exists() or (not manager and (self_only is distinct from true or not hotel_private.workforce_eligible(c,p,auth.uid()))) then raise exception 'scope_forbidden' using errcode='42501';end if;
 with selected as (select x.id,x.worker_id,x.kind,x.starts_at,x.ends_at,x.reason,x.status,x.created_at,x.decided_by,x.decided_at,x.decision_reason,x.cancelled_by,x.cancelled_at,x.cancellation_reason from hotel_private.workforce_time_off x where x.company_id=c and x.property_id=p and (manager or x.worker_id=auth.uid()))
 select (select coalesce(jsonb_agg(to_jsonb(y) order by (y.status='pending') desc,y.created_at desc,y.id),'[]') from (select * from selected order by (status='pending') desc,created_at desc,id limit 200) y),count(*) into items,total from selected;
 return jsonb_build_object('managerView',manager,'items',items,'count',total);
end $$;

commit;

-- Allow employee-only withdrawal of a pending correction; never change raw attendance.
begin;
alter table hotel_private.workforce_corrections drop constraint workforce_corrections_status_check;
alter table hotel_private.workforce_corrections
 add column withdrawn_at timestamptz,add column withdrawal_reason text,add column withdrawal_request uuid,
 add constraint workforce_corrections_status_check check(status in ('pending','approved','rejected','withdrawn')),
 add constraint workforce_correction_withdrawal_request unique(company_id,property_id,withdrawal_request),
 add constraint workforce_correction_withdrawal_evidence check(
 (status='withdrawn' and withdrawn_at is not null and withdrawal_request is not null and withdrawal_reason is not null and length(btrim(withdrawal_reason)) between 1 and 500 and decided_by is null and decided_at is null and decision_reason is null and decision_request is null)
 or (status<>'withdrawn' and withdrawn_at is null and withdrawal_request is null and withdrawal_reason is null));
create function hotel_private.withdraw_workforce_correction(c uuid,p uuid,item uuid,req uuid,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare r hotel_private.workforce_corrections%rowtype;w uuid:=auth.uid();clean text:=nullif(btrim(why),'');
begin
 if not hotel_private.current_session_exists() or not hotel_private.workforce_eligible(c,p,w) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or clean is null or length(clean)>500 then raise exception 'invalid_withdrawal' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('correction-withdraw:'||c::text||':'||p::text||':'||req::text,0));
 select * into r from hotel_private.workforce_corrections x where x.company_id=c and x.property_id=p and x.withdrawal_request=req;
 if found then
  if r.worker_id<>w or r.id<>item or r.withdrawal_reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;return item;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 select * into r from hotel_private.workforce_corrections x where x.company_id=c and x.property_id=p and x.id=item and x.worker_id=w for update;
 if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
 if r.status<>'pending' then raise exception 'correction_requires_review' using errcode='22023';end if;
 update hotel_private.workforce_corrections set status='withdrawn',withdrawn_at=clock_timestamp(),withdrawal_reason=clean,withdrawal_request=req where id=item;
 return item;
end $$;
revoke all on function hotel_private.withdraw_workforce_correction(uuid,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function hotel_private.withdraw_workforce_correction(uuid,uuid,uuid,uuid,text) to authenticated;
create function public.hotel_withdraw_workforce_correction(c uuid,p uuid,item uuid,req uuid,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.withdraw_workforce_correction(c,p,item,req,why) $$;
revoke all on function public.hotel_withdraw_workforce_correction(uuid,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.hotel_withdraw_workforce_correction(uuid,uuid,uuid,uuid,text) to authenticated;
create or replace function hotel_private.workforce_correction_register(c uuid,p uuid,self_only boolean) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare manager boolean:=self_only is false and hotel_private.workforce_manager(c,p);items jsonb;total bigint;
begin
 if not hotel_private.current_session_exists() or (not manager and (self_only is distinct from true or not hotel_private.workforce_eligible(c,p,auth.uid()))) then raise exception 'scope_forbidden' using errcode='42501';end if;
 with selected as (select x.id,x.shift_id,x.worker_id,x.old_in,x.old_out,x.new_in,x.new_out,x.reason,x.status,x.created_at,x.decided_by,x.decided_at,x.decision_reason,x.withdrawn_at,x.withdrawal_reason from hotel_private.workforce_corrections x where x.company_id=c and x.property_id=p and (manager or x.worker_id=auth.uid()))
 select (select coalesce(jsonb_agg(to_jsonb(y) order by (y.status='pending') desc,y.created_at desc,y.id),'[]') from (select * from selected order by (status='pending') desc,created_at desc,id limit 200) y),count(*) into items,total from selected;
 return jsonb_build_object('managerView',manager,'items',items,'count',total);
end $$;
commit;

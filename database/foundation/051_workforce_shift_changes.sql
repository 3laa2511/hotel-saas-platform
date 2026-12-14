-- B1.5c: audited pre-start shift changes.
begin;
alter table hotel_private.workforce_shifts add column version bigint not null default 1 check(version>0),add column cancelled boolean not null default false;
create table hotel_private.workforce_shift_changes(
 company_id uuid not null,property_id uuid not null,shift_id uuid not null,request_id uuid not null,actor_id uuid not null,
 previous_version bigint not null,next_version bigint not null check(next_version=previous_version+1),
 action text not null check(action in ('reschedule','cancel')),old_start timestamptz not null,old_end timestamptz not null,new_start timestamptz,new_end timestamptz,
 reason text not null check(length(btrim(reason)) between 1 and 500),occurred_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,request_id),unique(shift_id,next_version),
 foreign key(company_id,property_id,shift_id) references hotel_private.workforce_shifts(company_id,property_id,id),
 check((action='cancel' and new_start is null and new_end is null) or (action='reschedule' and new_start is not null and new_end is not null and new_end>new_start and new_end<=new_start+interval '24 hours'))
);
alter table hotel_private.workforce_shift_changes enable row level security;
revoke all on hotel_private.workforce_shift_changes from public,anon,authenticated;
create function hotel_private.change_workforce_shift(c uuid,p uuid,shift uuid,req uuid,expected_version bigint,op text,start_at timestamptz,end_at timestamptz,why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare s hotel_private.workforce_shifts%rowtype;e hotel_private.workforce_shift_changes%rowtype;w uuid;clean text:=nullif(btrim(why),'');stamp timestamptz;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if shift is null or req is null or expected_version is null or expected_version<1 or op is null or op not in ('reschedule','cancel') or clean is null or length(clean)>500
 or (op='cancel' and (start_at is not null or end_at is not null)) or (op='reschedule' and (start_at is null or end_at is null or not isfinite(start_at) or not isfinite(end_at) or end_at<=start_at or end_at>start_at+interval '24 hours')) then raise exception 'invalid_shift_change' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-change:'||c::text||':'||p::text||':'||req::text,0));
 select * into e from hotel_private.workforce_shift_changes x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if e.shift_id<>shift or e.actor_id<>auth.uid() or e.previous_version<>expected_version or e.action<>op or e.new_start is distinct from start_at or e.new_end is distinct from end_at or e.reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return shift;
 end if;
 select x.worker_id into w from hotel_private.workforce_shifts x where x.company_id=c and x.property_id=p and x.id=shift;
 if not found then raise exception 'shift_unavailable' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 select * into s from hotel_private.workforce_shifts x where x.company_id=c and x.property_id=p and x.id=shift for update;
 stamp:=clock_timestamp();
 if s.cancelled or s.version<>expected_version or s.starts_at<=stamp or exists(select 1 from hotel_private.workforce_attendance a where a.shift_id=shift) then raise exception 'shift_requires_review' using errcode='22023';end if;
 if op='reschedule' and (start_at<=stamp or start_at>stamp+interval '90 days' or not hotel_private.workforce_eligible(c,p,w) or exists(select 1 from hotel_private.workforce_shifts x where x.worker_id=w and x.id<>shift and not x.cancelled and x.starts_at<end_at and x.ends_at>start_at)) then raise exception 'shift_requires_review' using errcode='22023';end if;
 insert into hotel_private.workforce_shift_changes(company_id,property_id,shift_id,request_id,actor_id,previous_version,next_version,action,old_start,old_end,new_start,new_end,reason) values(c,p,shift,req,auth.uid(),expected_version,expected_version+1,op,s.starts_at,s.ends_at,start_at,end_at,clean);
 update hotel_private.workforce_shifts x set version=expected_version+1,cancelled=(op='cancel'),starts_at=coalesce(start_at,s.starts_at),ends_at=coalesce(end_at,s.ends_at) where x.id=shift;
 return shift;
end $$;
create function hotel_private.workforce_shift_history(c uuid,p uuid,shift uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare items jsonb;total bigint;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if not exists(select 1 from hotel_private.workforce_shifts s where s.company_id=c and s.property_id=p and s.id=shift) then raise exception 'shift_unavailable' using errcode='22023';end if;
 select count(*) into total from hotel_private.workforce_shift_changes e where e.company_id=c and e.property_id=p and e.shift_id=shift;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.next_version desc),'[]') into items from (select e.action,e.old_start,e.old_end,e.new_start,e.new_end,e.reason,e.actor_id,e.occurred_at,e.previous_version,e.next_version from hotel_private.workforce_shift_changes e where e.company_id=c and e.property_id=p and e.shift_id=shift order by e.next_version desc limit 100) x;
 return jsonb_build_object('shiftId',shift,'items',items,'changeCount',total);
end $$;
create or replace function hotel_private.publish_workforce_shift(c uuid,p uuid,w uuid,req uuid,start_at timestamptz,end_at timestamptz,why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare s hotel_private.workforce_shifts%rowtype;clean text:=nullif(btrim(why),'');new_id uuid;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if w is null or req is null or start_at is null or end_at is null or not isfinite(start_at) or not isfinite(end_at) or end_at<=start_at or end_at>start_at+interval '24 hours' or clean is null or length(clean)>500 then raise exception 'invalid_shift' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-request:'||c::text||':'||p::text||':'||req::text,0));
 select * into s from hotel_private.workforce_shifts x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if s.worker_id<>w or s.created_by<>auth.uid() or coalesce((select e.old_start from hotel_private.workforce_shift_changes e where e.shift_id=s.id and e.previous_version=1),s.starts_at)<>start_at or coalesce((select e.old_end from hotel_private.workforce_shift_changes e where e.shift_id=s.id and e.previous_version=1),s.ends_at)<>end_at or s.reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return s.id;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 if start_at<now()-interval '15 minutes' or start_at>now()+interval '90 days' or not hotel_private.workforce_eligible(c,p,w) or exists(select 1 from hotel_private.workforce_shifts x where x.worker_id=w and not x.cancelled and x.starts_at<end_at and x.ends_at>start_at) then raise exception 'shift_requires_review' using errcode='22023';end if;
 insert into hotel_private.workforce_shifts(company_id,property_id,worker_id,request_id,starts_at,ends_at,created_by,reason) values(c,p,w,req,start_at,end_at,auth.uid(),clean) returning id into new_id;
 return new_id;
end $$;
create or replace function hotel_private.record_workforce_punch(c uuid,p uuid,shift uuid,req uuid,op text)
returns uuid language plpgsql security definer set search_path='' as $$
declare s hotel_private.workforce_shifts%rowtype;a hotel_private.workforce_attendance%rowtype;stamp timestamptz:=clock_timestamp();
begin
 if not hotel_private.current_session_exists() or not hotel_private.workforce_eligible(c,p,auth.uid()) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if shift is null or req is null or op is null or op not in ('checkIn','checkOut') then raise exception 'invalid_punch' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-punch:'||c::text||':'||p::text||':'||req::text,0));
 select * into a from hotel_private.workforce_attendance x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if a.shift_id<>shift or a.actor_id<>auth.uid() or a.kind<>op then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return shift;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||auth.uid()::text,0));
 select * into s from hotel_private.workforce_shifts x where x.company_id=c and x.property_id=p and x.id=shift and x.worker_id=auth.uid() for update;
 if not found or s.cancelled then raise exception 'scope_forbidden' using errcode='42501';end if;
 if exists(select 1 from hotel_private.workforce_attendance x where x.shift_id=shift and x.kind=op) then raise exception 'punch_already_recorded' using errcode='22023';end if;
 stamp:=clock_timestamp();
 if op='checkIn' then
  if stamp<s.starts_at-interval '30 minutes' or stamp>=s.ends_at or exists(select 1 from hotel_private.workforce_attendance i join hotel_private.workforce_shifts sh on sh.id=i.shift_id where sh.worker_id=auth.uid() and i.kind='checkIn' and not exists(select 1 from hotel_private.workforce_attendance o where o.shift_id=i.shift_id and o.kind='checkOut')) then raise exception 'check_in_requires_review' using errcode='22023';end if;
 else
  if not exists(select 1 from hotel_private.workforce_attendance x where x.shift_id=shift and x.kind='checkIn' and x.occurred_at<=stamp) then raise exception 'check_in_required' using errcode='22023';end if;
 end if;
 insert into hotel_private.workforce_attendance(company_id,property_id,shift_id,kind,request_id,actor_id,occurred_at) values(c,p,shift,op,req,auth.uid(),stamp);
 return shift;
end $$;
create or replace function hotel_private.workforce_register(c uuid,p uuid,self_only boolean)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare manager boolean;items jsonb;workers jsonb:='[]';total bigint;worker_total bigint:=0;tz text;
begin
 manager:=not coalesce(self_only,true) and hotel_private.workforce_manager(c,p);
 if not hotel_private.current_session_exists() or (not manager and not hotel_private.workforce_eligible(c,p,auth.uid())) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if self_only is distinct from true and not manager then raise exception 'scope_forbidden' using errcode='42501';end if;
 select pr.time_zone into tz from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 with selected as (
 select s.id,s.worker_id,l.display_name,s.starts_at,s.ends_at,s.version,s.cancelled,i.occurred_at as checked_in_at,o.occurred_at as checked_out_at,
 case when s.cancelled then 'cancelled' when o.occurred_at is not null then 'finished' when i.occurred_at is not null then 'checkedIn' when s.ends_at<=now() then 'missed' else 'scheduled' end as state
 from hotel_private.workforce_shifts s left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=s.worker_id
 left join hotel_private.workforce_attendance i on i.shift_id=s.id and i.kind='checkIn' left join hotel_private.workforce_attendance o on o.shift_id=s.id and o.kind='checkOut'
 where s.company_id=c and s.property_id=p and (manager or s.worker_id=auth.uid()) and (s.ends_at>=now()-interval '7 days' or (i.occurred_at is not null and o.occurred_at is null))
 )
 select (select coalesce(jsonb_agg(to_jsonb(x) order by x.starts_at,x.id),'[]') from (select * from selected order by starts_at,id limit 200) x),count(*) into items,total from selected;
 if manager then
 with eligible as (select m.user_id,l.display_name from public.hotel_memberships m left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=m.user_id where m.company_id=c and hotel_private.workforce_eligible(c,p,m.user_id))
 select (select coalesce(jsonb_agg(to_jsonb(x) order by x.user_id),'[]') from (select * from eligible order by user_id limit 200) x),count(*) into workers,worker_total from eligible;
 end if;
 return jsonb_build_object('asOf',now(),'timeZone',tz,'managerView',manager,'items',items,'shiftCount',total,'workers',workers,'workerCount',worker_total);
end $$;
revoke all on function hotel_private.change_workforce_shift(uuid,uuid,uuid,uuid,bigint,text,timestamptz,timestamptz,text) from public,anon,authenticated;
grant execute on function hotel_private.change_workforce_shift(uuid,uuid,uuid,uuid,bigint,text,timestamptz,timestamptz,text) to authenticated;
create function public.hotel_change_workforce_shift(c uuid,p uuid,shift uuid,req uuid,expected_version bigint,op text,start_at timestamptz,end_at timestamptz,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.change_workforce_shift(c,p,shift,req,expected_version,op,start_at,end_at,why) $$;
revoke all on function public.hotel_change_workforce_shift(uuid,uuid,uuid,uuid,bigint,text,timestamptz,timestamptz,text) from public,anon,authenticated;
grant execute on function public.hotel_change_workforce_shift(uuid,uuid,uuid,uuid,bigint,text,timestamptz,timestamptz,text) to authenticated;
revoke all on function hotel_private.workforce_shift_history(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.workforce_shift_history(uuid,uuid,uuid) to authenticated;
create function public.hotel_workforce_shift_history(c uuid,p uuid,shift uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.workforce_shift_history(c,p,shift) $$;
revoke all on function public.hotel_workforce_shift_history(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_workforce_shift_history(uuid,uuid,uuid) to authenticated;
commit;

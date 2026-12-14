-- B1.5g: immutable punch evidence, independent correction and bounded reports.
begin;
create table hotel_private.workforce_corrections(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,shift_id uuid not null,worker_id uuid not null,request_id uuid not null,
 old_in timestamptz,old_out timestamptz,new_in timestamptz not null,new_out timestamptz not null,
 reason text not null check(length(btrim(reason)) between 1 and 500),created_at timestamptz not null default clock_timestamp(),
 status text not null default 'pending' check(status in ('pending','approved','rejected')),decided_by uuid,decided_at timestamptz,decision_reason text,decision_request uuid,
 unique(company_id,property_id,request_id),unique(company_id,property_id,decision_request),
 foreign key(company_id,property_id,shift_id) references hotel_private.workforce_shifts(company_id,property_id,id),
 check(new_out>new_in and new_out<=new_in+interval '24 hours'),check(decided_by is null or decided_by<>worker_id)
);
create unique index workforce_one_active_correction on hotel_private.workforce_corrections(shift_id) where status in ('pending','approved');
alter table hotel_private.workforce_corrections enable row level security;
revoke all on hotel_private.workforce_corrections from public,anon,authenticated;
create view hotel_private.effective_workforce_attendance as
 select a.company_id,a.property_id,a.shift_id,a.kind,a.occurred_at from hotel_private.workforce_attendance a where not exists(select 1 from hotel_private.workforce_corrections c where c.shift_id=a.shift_id and c.status='approved')
 union all select c.company_id,c.property_id,c.shift_id,'checkIn'::text,c.new_in from hotel_private.workforce_corrections c where c.status='approved'
 union all select c.company_id,c.property_id,c.shift_id,'checkOut'::text,c.new_out from hotel_private.workforce_corrections c where c.status='approved';
revoke all on hotel_private.effective_workforce_attendance from public,anon,authenticated;
create function hotel_private.submit_workforce_correction(c uuid,p uuid,req uuid,shift uuid,a timestamptz,b timestamptz,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare s hotel_private.workforce_shifts%rowtype;r hotel_private.workforce_corrections%rowtype;clean text:=nullif(btrim(why),'');i timestamptz;o timestamptz;stamp timestamptz;
begin
 if not hotel_private.current_session_exists() or not hotel_private.workforce_eligible(c,p,auth.uid()) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if req is null or shift is null or a is null or b is null or not isfinite(a) or not isfinite(b) or b<=a or b>a+interval '24 hours' or clean is null or length(clean)>500 then raise exception 'invalid_correction' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('correction-request:'||c::text||':'||p::text||':'||req::text,0));
 select * into r from hotel_private.workforce_corrections x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if r.worker_id<>auth.uid() or r.shift_id<>shift or r.new_in<>a or r.new_out<>b or r.reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;return r.id;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||auth.uid()::text,0));
 select * into s from hotel_private.workforce_shifts x where x.company_id=c and x.property_id=p and x.id=shift and x.worker_id=auth.uid() for update;
 if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
 stamp:=clock_timestamp();
 if s.cancelled or s.ends_at>stamp or s.ends_at<stamp-interval '30 days' or a<s.starts_at-interval '2 hours' or a>=s.ends_at or b>s.ends_at+interval '12 hours' or b>stamp or exists(select 1 from hotel_private.workforce_corrections x where x.shift_id=shift and x.status in ('pending','approved')) then raise exception 'correction_requires_review' using errcode='22023';end if;
 select x.occurred_at into i from hotel_private.workforce_attendance x where x.shift_id=shift and x.kind='checkIn';
 select x.occurred_at into o from hotel_private.workforce_attendance x where x.shift_id=shift and x.kind='checkOut';
 if i is not distinct from a and o is not distinct from b then raise exception 'no_correction_needed' using errcode='22023';end if;
 insert into hotel_private.workforce_corrections(company_id,property_id,shift_id,worker_id,request_id,old_in,old_out,new_in,new_out,reason) values(c,p,shift,auth.uid(),req,i,o,a,b,clean) returning id into r.id;
 return r.id;
end $$;
create function hotel_private.decide_workforce_correction(c uuid,p uuid,item uuid,req uuid,decision text,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare r hotel_private.workforce_corrections%rowtype;w uuid;i timestamptz;o timestamptz;clean text:=nullif(btrim(why),'');
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or decision is null or decision not in ('approved','rejected') or clean is null or length(clean)>500 then raise exception 'invalid_correction_decision' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('correction-decision:'||c::text||':'||p::text||':'||req::text,0));
 select * into r from hotel_private.workforce_corrections x where x.company_id=c and x.property_id=p and x.decision_request=req;
 if found then
  if r.id<>item or r.decided_by<>auth.uid() or r.status<>decision or r.decision_reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;return item;
 end if;
 select x.worker_id into w from hotel_private.workforce_corrections x where x.company_id=c and x.property_id=p and x.id=item;
 if not found or w=auth.uid() then raise exception 'scope_forbidden' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 select * into r from hotel_private.workforce_corrections x where x.company_id=c and x.property_id=p and x.id=item for update;
 if r.status<>'pending' then raise exception 'correction_requires_review' using errcode='22023';end if;
 if decision='approved' then
  select x.occurred_at into i from hotel_private.workforce_attendance x where x.shift_id=r.shift_id and x.kind='checkIn';
  select x.occurred_at into o from hotel_private.workforce_attendance x where x.shift_id=r.shift_id and x.kind='checkOut';
  if i is distinct from r.old_in or o is distinct from r.old_out or not hotel_private.workforce_eligible(c,p,w)
   or exists(select 1 from hotel_private.workforce_time_off x where x.worker_id=w and x.status='approved' and x.starts_at<r.new_out and x.ends_at>r.new_in)
   or exists(select 1 from hotel_private.workforce_shifts sh join hotel_private.effective_workforce_attendance a on a.shift_id=sh.id and a.kind='checkIn' left join hotel_private.effective_workforce_attendance z on z.shift_id=sh.id and z.kind='checkOut' where sh.worker_id=w and sh.id<>r.shift_id and a.occurred_at<r.new_out and coalesce(z.occurred_at,'infinity'::timestamptz)>r.new_in)
  then raise exception 'correction_requires_review' using errcode='22023';end if;
 end if;
 update hotel_private.workforce_corrections x set status=decision,decided_by=auth.uid(),decided_at=clock_timestamp(),decision_reason=clean,decision_request=req where x.id=item;
 return item;
end $$;
create function hotel_private.workforce_correction_register(c uuid,p uuid,self_only boolean) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare manager boolean:=self_only is false and hotel_private.workforce_manager(c,p);items jsonb;total bigint;
begin
 if not hotel_private.current_session_exists() or (not manager and (self_only is distinct from true or not hotel_private.workforce_eligible(c,p,auth.uid()))) then raise exception 'scope_forbidden' using errcode='42501';end if;
 with selected as (select x.id,x.shift_id,x.worker_id,x.old_in,x.old_out,x.new_in,x.new_out,x.reason,x.status,x.created_at,x.decided_by,x.decided_at,x.decision_reason from hotel_private.workforce_corrections x where x.company_id=c and x.property_id=p and (manager or x.worker_id=auth.uid()))
 select (select coalesce(jsonb_agg(to_jsonb(y) order by (y.status='pending') desc,y.created_at desc,y.id),'[]') from (select * from selected order by (status='pending') desc,created_at desc,id limit 200) y),count(*) into items,total from selected;
 return jsonb_build_object('managerView',manager,'items',items,'count',total);
end $$;
create function hotel_private.workforce_hours_report(c uuid,p uuid,from_day date,to_day date) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare tz text;items jsonb;total bigint;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if from_day is null or to_day is null or not isfinite(from_day) or not isfinite(to_day) or to_day<from_day or to_day-from_day>30 then raise exception 'invalid_report_range' using errcode='22023';end if;
 select pr.time_zone into tz from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 with rows as (
 select s.worker_id,l.display_name,count(*) as shift_count,
 count(*) filter(where o.occurred_at is not null) as completed_count,
 count(*) filter(where i.occurred_at is not null and o.occurred_at is null) as open_count,
 count(*) filter(where i.occurred_at is null and s.ends_at<=now()) as missing_count,
 count(*) filter(where i.occurred_at>s.starts_at) as late_count,
 coalesce(sum(floor(extract(epoch from (o.occurred_at-i.occurred_at))/60)) filter(where o.occurred_at is not null),0)::bigint as worked_minutes,
 coalesce(sum(floor(extract(epoch from (i.occurred_at-s.starts_at))/60)) filter(where i.occurred_at>s.starts_at),0)::bigint as late_minutes
 from hotel_private.workforce_shifts s left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=s.worker_id
 left join hotel_private.effective_workforce_attendance i on i.shift_id=s.id and i.kind='checkIn' left join hotel_private.effective_workforce_attendance o on o.shift_id=s.id and o.kind='checkOut'
 where s.company_id=c and s.property_id=p and not s.cancelled and s.starts_at>=from_day::timestamp at time zone tz and s.starts_at<(to_day+1)::timestamp at time zone tz group by s.worker_id,l.display_name
 )
 select (select coalesce(jsonb_agg(to_jsonb(x) order by x.worker_id),'[]') from (select * from rows order by worker_id limit 200) x),count(*) into items,total from rows;
 return jsonb_build_object('fromDay',from_day,'toDay',to_day,'timeZone',tz,'items',items,'count',total);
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
 if exists(select 1 from hotel_private.effective_workforce_attendance x where x.shift_id=shift and x.kind=op) then raise exception 'punch_already_recorded' using errcode='22023';end if;
 stamp:=clock_timestamp();
 if op='checkIn' then
  if stamp<s.starts_at-interval '30 minutes' or stamp>=s.ends_at or exists(select 1 from hotel_private.effective_workforce_attendance i join hotel_private.workforce_shifts sh on sh.id=i.shift_id where sh.worker_id=auth.uid() and i.kind='checkIn' and not exists(select 1 from hotel_private.effective_workforce_attendance o where o.shift_id=i.shift_id and o.kind='checkOut')) then raise exception 'check_in_requires_review' using errcode='22023';end if;
 else
  if not exists(select 1 from hotel_private.effective_workforce_attendance x where x.shift_id=shift and x.kind='checkIn' and x.occurred_at<=stamp) then raise exception 'check_in_required' using errcode='22023';end if;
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
 select s.id,s.worker_id,l.display_name,s.starts_at,s.ends_at,s.version,s.cancelled,ack.acknowledged_at,i.occurred_at as checked_in_at,o.occurred_at as checked_out_at,
 case when s.cancelled then 'cancelled' when o.occurred_at is not null then 'finished' when i.occurred_at is not null then 'checkedIn' when s.ends_at<=now() then 'missed' else 'scheduled' end as state
 from hotel_private.workforce_shifts s left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=s.worker_id
 left join hotel_private.workforce_shift_acknowledgements ack on ack.shift_id=s.id and ack.version=s.version
 left join hotel_private.effective_workforce_attendance i on i.shift_id=s.id and i.kind='checkIn' left join hotel_private.effective_workforce_attendance o on o.shift_id=s.id and o.kind='checkOut'
 where s.company_id=c and s.property_id=p and (manager or s.worker_id=auth.uid()) and (s.ends_at>=now()-interval '7 days' or (i.occurred_at is not null and o.occurred_at is null))
 )
 select (select coalesce(jsonb_agg(to_jsonb(x) order by x.starts_at,x.id),'[]') from (select * from selected order by starts_at,id limit 200) x),count(*) into items,total from selected;
 if manager then
 with eligible as (select m.user_id,l.display_name from public.hotel_memberships m left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=m.user_id where m.company_id=c and hotel_private.workforce_eligible(c,p,m.user_id))
 select (select coalesce(jsonb_agg(to_jsonb(x) order by x.user_id),'[]') from (select * from eligible order by user_id limit 200) x),count(*) into workers,worker_total from eligible;
 end if;
 return jsonb_build_object('asOf',now(),'timeZone',tz,'managerView',manager,'items',items,'shiftCount',total,'workers',workers,'workerCount',worker_total);
end $$;


create or replace function hotel_private.decide_workforce_time_off(c uuid,p uuid,item uuid,req uuid,decision text,why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare r hotel_private.workforce_time_off%rowtype;w uuid;clean text:=nullif(btrim(why),'');stamp timestamptz;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or decision is null or decision not in ('approved','rejected') or clean is null or length(clean)>500 then raise exception 'invalid_decision' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-time-off-decision:'||c::text||':'||p::text||':'||req::text,0));
 select * into r from hotel_private.workforce_time_off x where x.company_id=c and x.property_id=p and x.decision_request=req;
 if found then
  if r.id<>item or r.decided_by<>auth.uid() or r.status<>decision or r.decision_reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return item;
 end if;
 select x.worker_id into w from hotel_private.workforce_time_off x where x.company_id=c and x.property_id=p and x.id=item;
 if not found or w=auth.uid() then raise exception 'scope_forbidden' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 select * into r from hotel_private.workforce_time_off x where x.company_id=c and x.property_id=p and x.id=item for update;
 if r.status<>'pending' then raise exception 'time_off_already_decided' using errcode='22023';end if;
 stamp:=clock_timestamp();
 if decision='approved' then
  if not hotel_private.workforce_eligible(c,p,w) or (r.kind<>'absence' and r.starts_at<=stamp)
   or exists(select 1 from hotel_private.workforce_time_off x where x.worker_id=w and x.id<>item and x.status='approved' and x.starts_at<r.ends_at and x.ends_at>r.starts_at)
   or exists(select 1 from hotel_private.workforce_shifts s where s.worker_id=w and not s.cancelled and s.starts_at<r.ends_at and s.ends_at>r.starts_at and (r.kind<>'absence' or s.ends_at>stamp or exists(select 1 from hotel_private.effective_workforce_attendance a where a.shift_id=s.id)))
  then raise exception 'time_off_requires_review' using errcode='22023';end if;
 end if;
 update hotel_private.workforce_time_off x set status=decision,decided_by=auth.uid(),decided_at=stamp,decision_reason=clean,decision_request=req where x.id=item;
 return item;
end $$;

revoke all on function hotel_private.submit_workforce_correction(uuid,uuid,uuid,uuid,timestamptz,timestamptz,text) from public,anon,authenticated;
grant execute on function hotel_private.submit_workforce_correction(uuid,uuid,uuid,uuid,timestamptz,timestamptz,text) to authenticated;
create function public.hotel_submit_workforce_correction(c uuid,p uuid,req uuid,shift uuid,a timestamptz,b timestamptz,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.submit_workforce_correction(c,p,req,shift,a,b,why) $$;
revoke all on function public.hotel_submit_workforce_correction(uuid,uuid,uuid,uuid,timestamptz,timestamptz,text) from public,anon,authenticated;
grant execute on function public.hotel_submit_workforce_correction(uuid,uuid,uuid,uuid,timestamptz,timestamptz,text) to authenticated;
revoke all on function hotel_private.decide_workforce_correction(uuid,uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function hotel_private.decide_workforce_correction(uuid,uuid,uuid,uuid,text,text) to authenticated;
create function public.hotel_decide_workforce_correction(c uuid,p uuid,item uuid,req uuid,decision text,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.decide_workforce_correction(c,p,item,req,decision,why) $$;
revoke all on function public.hotel_decide_workforce_correction(uuid,uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.hotel_decide_workforce_correction(uuid,uuid,uuid,uuid,text,text) to authenticated;
revoke all on function hotel_private.workforce_correction_register(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function hotel_private.workforce_correction_register(uuid,uuid,boolean) to authenticated;
create function public.hotel_workforce_correction_register(c uuid,p uuid,self_only boolean) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.workforce_correction_register(c,p,self_only) $$;
revoke all on function public.hotel_workforce_correction_register(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.hotel_workforce_correction_register(uuid,uuid,boolean) to authenticated;
revoke all on function hotel_private.workforce_hours_report(uuid,uuid,date,date) from public,anon,authenticated;
grant execute on function hotel_private.workforce_hours_report(uuid,uuid,date,date) to authenticated;
create function public.hotel_workforce_hours_report(c uuid,p uuid,from_day date,to_day date) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.workforce_hours_report(c,p,from_day,to_day) $$;
revoke all on function public.hotel_workforce_hours_report(uuid,uuid,date,date) from public,anon,authenticated;
grant execute on function public.hotel_workforce_hours_report(uuid,uuid,date,date) to authenticated;
commit;

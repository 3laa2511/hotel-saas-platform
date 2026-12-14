-- B1.5a: authenticated workforce shifts and self-attested attendance.
begin;
create table hotel_private.workforce_shifts(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,worker_id uuid not null,
 starts_at timestamptz not null,ends_at timestamptz not null,request_id uuid not null,created_by uuid not null,
 reason text not null check(length(btrim(reason)) between 1 and 500),created_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,id),unique(company_id,property_id,request_id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 foreign key(company_id,worker_id) references public.hotel_memberships(company_id,user_id),
 check(isfinite(starts_at) and isfinite(ends_at) and ends_at>starts_at and ends_at<=starts_at+interval '24 hours')
);
create index workforce_shift_worker_time on hotel_private.workforce_shifts(worker_id,starts_at,ends_at);
create table hotel_private.workforce_attendance(
 company_id uuid not null,property_id uuid not null,shift_id uuid not null,
 kind text not null check(kind in ('checkIn','checkOut')),request_id uuid not null,actor_id uuid not null,
 occurred_at timestamptz not null default clock_timestamp(),
 primary key(shift_id,kind),unique(company_id,property_id,request_id),
 foreign key(company_id,property_id,shift_id) references hotel_private.workforce_shifts(company_id,property_id,id)
);
alter table hotel_private.workforce_shifts enable row level security;
alter table hotel_private.workforce_attendance enable row level security;
revoke all on hotel_private.workforce_shifts,hotel_private.workforce_attendance from public,anon,authenticated;
create function hotel_private.workforce_manager(c uuid,p uuid)
returns boolean language sql stable security invoker set search_path='' as $$
 select hotel_private.current_session_exists() and exists(select 1 from public.hotel_companies co join public.hotel_properties pr on pr.company_id=co.id join public.hotel_memberships m on m.company_id=co.id where co.id=c and pr.id=p and co.active and pr.active and m.user_id=auth.uid() and m.active)
 and (exists(select 1 from public.hotel_company_grants g where g.company_id=c and g.user_id=auth.uid() and g.role='hrManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
 or exists(select 1 from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=auth.uid() and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())))
$$;
create function hotel_private.workforce_eligible(c uuid,p uuid,u uuid)
returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from public.hotel_companies co join public.hotel_properties pr on pr.company_id=co.id join public.hotel_memberships m on m.company_id=co.id where co.id=c and pr.id=p and co.active and pr.active and m.user_id=u and m.active)
 and (exists(select 1 from public.hotel_department_grants g join public.hotel_departments d on d.id=g.department_id and d.company_id=g.company_id and d.property_id=g.property_id where g.company_id=c and g.property_id=p and g.user_id=u and d.active and public.hotel_department_role_matches(d.code,g.role) and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
 or exists(select 1 from public.hotel_limited_grants g where g.company_id=c and g.property_id=p and g.user_id=u and g.subject_id=u and g.role in ('maintenance','employee') and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
 or exists(select 1 from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=u and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())))
$$;
revoke all on function hotel_private.workforce_manager(uuid,uuid),hotel_private.workforce_eligible(uuid,uuid,uuid) from public,anon,authenticated;
create function hotel_private.publish_workforce_shift(c uuid,p uuid,w uuid,req uuid,start_at timestamptz,end_at timestamptz,why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare s hotel_private.workforce_shifts%rowtype;clean text:=nullif(btrim(why),'');new_id uuid;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if w is null or req is null or start_at is null or end_at is null or not isfinite(start_at) or not isfinite(end_at) or end_at<=start_at or end_at>start_at+interval '24 hours' or clean is null or length(clean)>500 then raise exception 'invalid_shift' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-request:'||c::text||':'||p::text||':'||req::text,0));
 select * into s from hotel_private.workforce_shifts x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if s.worker_id<>w or s.created_by<>auth.uid() or s.starts_at<>start_at or s.ends_at<>end_at or s.reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return s.id;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 if start_at<now()-interval '15 minutes' or start_at>now()+interval '90 days' or not hotel_private.workforce_eligible(c,p,w) or exists(select 1 from hotel_private.workforce_shifts x where x.worker_id=w and x.starts_at<end_at and x.ends_at>start_at) then raise exception 'shift_requires_review' using errcode='22023';end if;
 insert into hotel_private.workforce_shifts(company_id,property_id,worker_id,request_id,starts_at,ends_at,created_by,reason) values(c,p,w,req,start_at,end_at,auth.uid(),clean) returning id into new_id;
 return new_id;
end $$;
create function hotel_private.record_workforce_punch(c uuid,p uuid,shift uuid,req uuid,op text)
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
 if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
 if exists(select 1 from hotel_private.workforce_attendance x where x.shift_id=shift and x.kind=op) then raise exception 'punch_already_recorded' using errcode='22023';end if;
 if op='checkIn' then
  if stamp<s.starts_at-interval '30 minutes' or stamp>=s.ends_at or exists(select 1 from hotel_private.workforce_attendance i join hotel_private.workforce_shifts sh on sh.id=i.shift_id where sh.worker_id=auth.uid() and i.kind='checkIn' and not exists(select 1 from hotel_private.workforce_attendance o where o.shift_id=i.shift_id and o.kind='checkOut')) then raise exception 'check_in_requires_review' using errcode='22023';end if;
 else
  if not exists(select 1 from hotel_private.workforce_attendance x where x.shift_id=shift and x.kind='checkIn' and x.occurred_at<=stamp) then raise exception 'check_in_required' using errcode='22023';end if;
 end if;
 insert into hotel_private.workforce_attendance(company_id,property_id,shift_id,kind,request_id,actor_id,occurred_at) values(c,p,shift,op,req,auth.uid(),stamp);
 return shift;
end $$;
create function hotel_private.workforce_register(c uuid,p uuid,self_only boolean)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare manager boolean;items jsonb;workers jsonb:='[]';total bigint;worker_total bigint:=0;tz text;
begin
 manager:=not coalesce(self_only,true) and hotel_private.workforce_manager(c,p);
 if not hotel_private.current_session_exists() or (not manager and not hotel_private.workforce_eligible(c,p,auth.uid())) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if self_only is distinct from true and not manager then raise exception 'scope_forbidden' using errcode='42501';end if;
 select pr.time_zone into tz from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 with selected as (
 select s.id,s.worker_id,l.display_name,s.starts_at,s.ends_at,i.occurred_at as checked_in_at,o.occurred_at as checked_out_at,
 case when o.occurred_at is not null then 'finished' when i.occurred_at is not null then 'checkedIn' when s.ends_at<=now() then 'missed' else 'scheduled' end as state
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
revoke all on function hotel_private.publish_workforce_shift(uuid,uuid,uuid,uuid,timestamptz,timestamptz,text) from public,anon,authenticated;
grant execute on function hotel_private.publish_workforce_shift(uuid,uuid,uuid,uuid,timestamptz,timestamptz,text) to authenticated;
create function public.hotel_publish_workforce_shift(c uuid,p uuid,w uuid,req uuid,start_at timestamptz,end_at timestamptz,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.publish_workforce_shift(c,p,w,req,start_at,end_at,why) $$;
revoke all on function public.hotel_publish_workforce_shift(uuid,uuid,uuid,uuid,timestamptz,timestamptz,text) from public,anon,authenticated;
grant execute on function public.hotel_publish_workforce_shift(uuid,uuid,uuid,uuid,timestamptz,timestamptz,text) to authenticated;
revoke all on function hotel_private.record_workforce_punch(uuid,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function hotel_private.record_workforce_punch(uuid,uuid,uuid,uuid,text) to authenticated;
create function public.hotel_record_workforce_punch(c uuid,p uuid,shift uuid,req uuid,op text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.record_workforce_punch(c,p,shift,req,op) $$;
revoke all on function public.hotel_record_workforce_punch(uuid,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.hotel_record_workforce_punch(uuid,uuid,uuid,uuid,text) to authenticated;
revoke all on function hotel_private.workforce_register(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function hotel_private.workforce_register(uuid,uuid,boolean) to authenticated;
create function public.hotel_workforce_register(c uuid,p uuid,self_only boolean) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.workforce_register(c,p,self_only) $$;
revoke all on function public.hotel_workforce_register(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.hotel_workforce_register(uuid,uuid,boolean) to authenticated;
commit;

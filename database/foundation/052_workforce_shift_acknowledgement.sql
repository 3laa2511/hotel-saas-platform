-- B1.5d: version-bound employee receipt, without blocking attendance.
begin;
create table hotel_private.workforce_shift_acknowledgements(
 company_id uuid not null,property_id uuid not null,shift_id uuid not null,version bigint not null,
 worker_id uuid not null,acknowledged_at timestamptz not null default clock_timestamp(),
 primary key(shift_id,version),
 foreign key(company_id,property_id,shift_id) references hotel_private.workforce_shifts(company_id,property_id,id),
 check(version>1)
);
alter table hotel_private.workforce_shift_acknowledgements enable row level security;
revoke all on hotel_private.workforce_shift_acknowledgements from public,anon,authenticated;
create function hotel_private.acknowledge_workforce_shift(c uuid,p uuid,shift uuid,expected_version bigint)
returns uuid language plpgsql security definer set search_path='' as $$
declare s hotel_private.workforce_shifts%rowtype;
begin
 if not hotel_private.current_session_exists() or not hotel_private.workforce_eligible(c,p,auth.uid()) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if shift is null or expected_version is null or expected_version<2 then raise exception 'invalid_acknowledgement' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||auth.uid()::text,0));
 select * into s from hotel_private.workforce_shifts x where x.company_id=c and x.property_id=p and x.id=shift and x.worker_id=auth.uid() for update;
 if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
 if exists(select 1 from hotel_private.workforce_shift_acknowledgements a where a.shift_id=shift and a.version=expected_version and a.worker_id=auth.uid()) then return shift;end if;
 if s.version<>expected_version then raise exception 'shift_requires_review' using errcode='22023';end if;
 insert into hotel_private.workforce_shift_acknowledgements(company_id,property_id,shift_id,version,worker_id) values(c,p,shift,expected_version,auth.uid());
 return shift;
end $$;
revoke all on function hotel_private.acknowledge_workforce_shift(uuid,uuid,uuid,bigint) from public,anon,authenticated;
grant execute on function hotel_private.acknowledge_workforce_shift(uuid,uuid,uuid,bigint) to authenticated;
create function public.hotel_acknowledge_workforce_shift(c uuid,p uuid,shift uuid,expected_version bigint) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.acknowledge_workforce_shift(c,p,shift,expected_version) $$;
revoke all on function public.hotel_acknowledge_workforce_shift(uuid,uuid,uuid,bigint) from public,anon,authenticated;
grant execute on function public.hotel_acknowledge_workforce_shift(uuid,uuid,uuid,bigint) to authenticated;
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

commit;

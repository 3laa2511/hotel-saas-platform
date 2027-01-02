-- Digital availability is independent of attendance, corrections and payroll.
create table hotel_private.team_intervals(
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null,property_id uuid not null,worker_id uuid not null,
 state text not null check(state in ('online','available','busy','break','meal','meeting','field','training','offline')),
 began timestamptz not null,seen timestamptz not null,until_at timestamptz not null,
 check(began<=seen and seen<=until_at),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
create index team_intervals_latest on hotel_private.team_intervals(company_id,property_id,worker_id,began desc);
create index team_intervals_expiry on hotel_private.team_intervals(until_at);
alter table hotel_private.team_intervals enable row level security;
revoke all on hotel_private.team_intervals from public,anon,authenticated,service_role;

-- Mobile workers may put the phone away during explicitly declared activities.
create function hotel_private.team_mark(c uuid,p uuid,u uuid,k text,expected uuid,forced boolean)
returns void language plpgsql security definer set search_path='' as $$
declare prev hotel_private.team_intervals; stamp timestamptz; ttl interval;
begin
 perform pg_advisory_xact_lock(hashtextextended('team:'||p::text||':'||u::text,0));
 select * into prev from hotel_private.team_intervals where company_id=c and property_id=p and worker_id=u order by began desc limit 1 for update;
 stamp:=clock_timestamp();
 if k='tick' then
  if prev.until_at>stamp then
   update hotel_private.team_intervals set seen=stamp,until_at=case when state in ('online','available','busy') then stamp+interval '90 seconds' else until_at end where id=prev.id;
   return;
  end if;
  k:='online';
 elsif not forced and expected is distinct from prev.id then
  raise exception 'status_changed' using errcode='40001';
 end if;
 if prev.state=k and prev.until_at>stamp then return;end if;
 if prev.until_at>stamp then update hotel_private.team_intervals set until_at=stamp where id=prev.id;end if;
 ttl:=case when k='offline' then interval '12 hours' when k in ('break','meal','meeting','training','field') then interval '4 hours' else interval '90 seconds' end;
 insert into hotel_private.team_intervals(company_id,property_id,worker_id,state,began,seen,until_at) values(c,p,u,k,stamp,stamp,stamp+ttl);
end $$;
revoke all on function hotel_private.team_mark(uuid,uuid,uuid,text,uuid,boolean) from public,anon,authenticated,service_role;

create function hotel_private.sync_team_punch() returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform hotel_private.team_mark(new.company_id,new.property_id,new.actor_id,case new.kind when 'checkIn' then 'available' else 'offline' end,null,true);
 return new;
end $$;
revoke all on function hotel_private.sync_team_punch() from public,anon,authenticated,service_role;
create trigger sync_team_punch after insert on hotel_private.workforce_attendance for each row execute function hotel_private.sync_team_punch();

-- Opt-in, hotel-specific authority to open a shift on demand. No retroactive starts.
create table hotel_private.flex_policy(
 company_id uuid not null,property_id uuid primary key,hours integer not null check(hours between 0 and 12),
 changed_by uuid not null,changed_at timestamptz not null default clock_timestamp(),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
alter table hotel_private.flex_policy enable row level security;
revoke all on hotel_private.flex_policy from public,anon,authenticated,service_role;
create function public.hotel_team_time(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); audience text:=hotel_private.portal_session(null); op text:=d->>'op';
 owner_view boolean:=audience='platform'; board boolean:=op='board'; stamp timestamptz; days int:=coalesce((d->>'days')::int,0);
 flex int; req uuid; zone_name text; shift_id_new uuid;
begin
 if audience is null or audience not in ('platform','management','staff') or op is null or op not in ('tick','set','board','policy','flex') or days not between 0 and 6 then raise insufficient_privilege;end if;
 if op='policy' then
  if not ((owner_view and public.hotel_has_platform_role() is true) or (audience='management' and hotel_private.workforce_manager(c,p) is true)) then raise insufficient_privilege;end if;
  flex:=(d->>'hours')::int;
  if flex is null or flex not in (0,4,6,8,9,10,12) or not exists(select from public.hotel_properties h where h.company_id=c and h.id=p and h.active) then raise invalid_parameter_value;end if;
  insert into hotel_private.flex_policy(company_id,property_id,hours,changed_by) values(c,p,flex,actor)
  on conflict(property_id) do update set hours=excluded.hours,changed_by=actor,changed_at=clock_timestamp();
  return jsonb_build_object('hours',flex);
 elsif board then
  if owner_view then
   if public.hotel_has_platform_role() is not true or c is not null or p is not null then raise insufficient_privilege;end if;
  elsif audience<>'management' or hotel_private.workforce_manager(c,p) is not true then raise insufficient_privilege;
  end if;
 else
  if owner_view or days<>0 or hotel_private.workforce_eligible(c,p,actor) is not true then raise insufficient_privilege;end if;
  if op='flex' then
   req:=(d->>'requestId')::uuid;
   if req is null then raise invalid_parameter_value;end if;
   perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||actor::text,0));
   select s.id into shift_id_new from hotel_private.workforce_shifts s where s.company_id=c and s.property_id=p and s.request_id=req and s.worker_id=actor and s.reason='flex-self-start' and s.created_by=actor;
   if found then return jsonb_build_object('id',shift_id_new);end if;
   select f.hours,h.time_zone into flex,zone_name from hotel_private.flex_policy f join public.hotel_properties h on h.company_id=f.company_id and h.id=f.property_id where f.company_id=c and f.property_id=p for share of f;
   if coalesce(flex,0)=0 or flex is distinct from (d->>'hours')::int then raise insufficient_privilege;end if;
   stamp:=clock_timestamp();
   if exists(select from hotel_private.workforce_shifts s where s.worker_id=actor and not s.cancelled and
    ((s.starts_at<stamp+make_interval(hours=>flex) and s.ends_at>stamp) or
     (s.starts_at at time zone zone_name)::date=(stamp at time zone zone_name)::date))
    or exists(select from hotel_private.workforce_time_off t where t.worker_id=actor and t.status='approved' and t.starts_at<stamp+make_interval(hours=>flex) and t.ends_at>stamp)
   then raise exception 'schedule_conflict' using errcode='22023';end if;
   insert into hotel_private.workforce_shifts(company_id,property_id,worker_id,request_id,starts_at,ends_at,created_by,reason)
    values(c,p,actor,req,stamp,stamp+make_interval(hours=>flex),actor,'flex-self-start') returning id into shift_id_new;
   perform hotel_private.record_workforce_punch(c,p,shift_id_new,req,'checkIn');
   return jsonb_build_object('id',shift_id_new);
  end if;
  if op='set' and coalesce(d->>'state','') not in ('available','busy','break','meal','meeting','field','training','offline') then raise invalid_parameter_value;end if;
  perform hotel_private.team_mark(c,p,actor,case when op='tick' then 'tick' else d->>'state' end,(d->>'expected')::uuid,false);
 end if;
 stamp:=clock_timestamp();
 return jsonb_build_object('at',stamp,'items',coalesce((
 with roster as materialized (
 select h.company_id co,h.id hotel,h.name hotel_name,h.time_zone tz,m.user_id worker,l.display_name label,
 (stamp at time zone h.time_zone)::date-days as local_day,
 exists(select from public.hotel_property_grants g where g.company_id=h.company_id and g.property_id=h.id and g.user_id=m.user_id and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=stamp and (g.ends_at is null or g.ends_at>stamp)) manager
 from public.hotel_properties h join public.hotel_memberships m on m.company_id=h.company_id
 left join hotel_private.operational_staff_labels l on l.company_id=h.company_id and l.property_id=h.id and l.user_id=m.user_id
 where (owner_view or (h.company_id=c and h.id=p)) and (board or m.user_id=actor)
 and h.active and m.active and hotel_private.workforce_grant_eligible(h.company_id,h.id,m.user_id)
 ), bounds as (
 select r.*,local_day::timestamp at time zone tz day_start,least(stamp,(local_day+1)::timestamp at time zone tz) day_end from roster r
 )
 select jsonb_agg(jsonb_build_object('company',b.co,'flex',coalesce((select hours from hotel_private.flex_policy f where f.company_id=b.co and f.property_id=b.hotel),0),'property',b.hotel,'hotel',b.hotel_name,'zone',b.tz,'worker',b.worker,'name',b.label,'manager',b.manager,
 'completed',jobs.done,'avgSeconds',jobs.duration,'day',b.local_day,'start',b.day_start,'end',b.day_end,'last',last_seen.entry,
 'periods',coalesce(periods.items,'[]'),'shifts',coalesce(shifts.items,'[]')) order by b.hotel_name,b.label,b.worker)
 from bounds b
 left join lateral (
 select count(*) done,round(avg(extract(epoch from j.completed_at-j.started_at))) duration
 from hotel_private.room_service_jobs j where j.company_id=b.co and j.property_id=b.hotel and j.assignee=b.worker and j.status='completed'
 and j.completed_at>=b.day_start and j.completed_at<b.day_end
 ) jobs on true
 left join lateral (
 select jsonb_build_object('id',x.id,'state',x.state,'from',x.began,'seen',least(x.seen,b.day_end),'until',x.until_at) entry
 from hotel_private.team_intervals x where x.company_id=b.co and x.property_id=b.hotel and x.worker_id=b.worker and x.began<=b.day_end order by x.began desc limit 1
 ) last_seen on true
 left join lateral (
 select jsonb_agg(jsonb_build_object('state',x.state,'from',greatest(x.began,b.day_start),'to',least(x.until_at,b.day_end)) order by x.began) items
 from hotel_private.team_intervals x where x.company_id=b.co and x.property_id=b.hotel and x.worker_id=b.worker and x.began<=b.day_end and x.until_at>b.day_start
 ) periods on true
 left join lateral (
 select jsonb_agg(jsonb_build_object('flex',s.reason='flex-self-start','id',s.id,'start',s.starts_at,'end',s.ends_at,'in',i.occurred_at,'out',o.occurred_at) order by s.starts_at) items
 from hotel_private.workforce_shifts s
 left join hotel_private.effective_workforce_attendance i on i.shift_id=s.id and i.kind='checkIn'
 left join hotel_private.effective_workforce_attendance o on o.shift_id=s.id and o.kind='checkOut'
 where s.company_id=b.co and s.property_id=b.hotel and s.worker_id=b.worker and not s.cancelled and
 ((s.starts_at<((b.local_day+1)::timestamp at time zone b.tz) + interval '30 minutes' and s.ends_at>b.day_start) or (i.occurred_at<b.day_end and coalesce(o.occurred_at,stamp)>b.day_start))
 ) shifts on true
 ),'[]'));
end $$;
revoke all on function public.hotel_team_time(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.hotel_team_time(uuid,uuid,jsonb) to authenticated;
do $$begin
 if exists(select from pg_extension where extname='pg_cron') then
 perform cron.schedule('hotel-team-expiry','17 2 * * *',$job$delete from hotel_private.team_intervals where until_at<now()-interval '30 days'$job$);
 end if;
end$$;

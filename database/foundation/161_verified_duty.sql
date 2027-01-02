-- The raw code is returned once to the platform owner. Never expose this table via PostgREST.
create table hotel_private.duty_passes(
 id uuid primary key default gen_random_uuid(), company_id uuid not null,property_id uuid not null,worker_id uuid not null,
 issued_by uuid not null, issued_at timestamptz not null default clock_timestamp(), expires_at timestamptz not null,
 single_hours integer check(single_hours in (4,6,8,9,10,12)),fingerprint bytea, attempts integer not null default 0 check(attempts between 0 and 5), revoked_at timestamptz,
 used_at timestamptz, request_id uuid, shift_id uuid unique references hotel_private.workforce_shifts(id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
create unique index one_pending_pass on hotel_private.duty_passes(property_id,worker_id) where revoked_at is null and used_at is null;
create unique index unique_duty_request on hotel_private.duty_passes(property_id,worker_id,request_id);
alter table hotel_private.duty_passes enable row level security;
revoke all on hotel_private.duty_passes from public,anon,authenticated,service_role;

-- A check-in must consume a pass in this transaction, including legacy RPCs.
create function hotel_private.enforce_duty_pass() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.kind='checkIn' then
  update hotel_private.duty_passes set shift_id=new.shift_id
  where company_id=new.company_id and property_id=new.property_id and worker_id=new.actor_id and request_id=new.request_id
  and used_at is not null and shift_id is null and revoked_at is null and expires_at>clock_timestamp();
  if not found then raise insufficient_privilege; end if;
 end if;
 return new;
end $$;
revoke all on function hotel_private.enforce_duty_pass() from public,anon,authenticated,service_role;
create trigger require_duty_pass before insert on hotel_private.workforce_attendance for each row execute function hotel_private.enforce_duty_pass();

create function hotel_private.duty_until(p uuid,u uuid) returns timestamptz
language sql stable security definer set search_path='' as $$
 select max(s.ends_at) from hotel_private.duty_passes v join hotel_private.workforce_shifts s on s.id=v.shift_id
 join hotel_private.effective_workforce_attendance i on i.shift_id=s.id and i.kind='checkIn'
 where v.property_id=p and v.worker_id=u and v.used_at is not null and s.worker_id=u and s.property_id=p and not s.cancelled
 and not exists(select from hotel_private.effective_workforce_attendance o where o.shift_id=s.id and o.kind='checkOut')
$$;
revoke all on function hotel_private.duty_until(uuid,uuid) from public,anon,authenticated,service_role;

-- Keep the original tenant, channel and role checks for every message and attachment.
alter function hotel_private.chat_allowed(hotel_private.guest_chats,text) rename to chat_allowed_150;
create function hotel_private.chat_allowed(t hotel_private.guest_chats,a text) returns boolean
language sql stable security definer set search_path='' as $$
 select hotel_private.chat_allowed_150(t,a) and
 (a in ('guest','platform') or (hotel_private.duty_until(t.property_id,auth.uid())>statement_timestamp() and
 coalesce((select x.state='online' and x.until_at>statement_timestamp() and x.seen>statement_timestamp()-interval '90 seconds'
 from hotel_private.team_intervals x where x.property_id=t.property_id and x.worker_id=auth.uid() order by x.began desc limit 1),false)))
$$;
revoke all on function hotel_private.chat_allowed(hotel_private.guest_chats,text) from public,anon,authenticated,service_role;

-- Historical states remain readable. New shifts use the seven states below.
alter table hotel_private.team_intervals drop constraint team_intervals_state_check;
alter table hotel_private.team_intervals add constraint team_intervals_state_check check(state in ('online','available','busy','break','meal','meeting','field','training','offline','bathroom'));

-- Mobile workers may put the phone away during explicitly declared activities.
create or replace function hotel_private.team_mark(c uuid,p uuid,u uuid,k text,expected uuid,forced boolean)
returns void language plpgsql security definer set search_path='' as $$
declare prev hotel_private.team_intervals; stamp timestamptz; ttl interval;
begin
 perform pg_advisory_xact_lock(hashtextextended('team:'||p::text||':'||u::text,0));
 select * into prev from hotel_private.team_intervals where company_id=c and property_id=p and worker_id=u order by began desc limit 1 for update;
 stamp:=clock_timestamp();
 if forced and k='available' then k:='online';end if;
 if not forced and coalesce(hotel_private.duty_until(p,u)>stamp,false) is not true then
  if k='tick' then return;end if;
  raise insufficient_privilege;
 end if;
 if k='tick' then
  if prev.until_at>stamp then
   update hotel_private.team_intervals set seen=stamp,until_at=case when state in ('online','available','busy') then least(stamp+interval '90 seconds',hotel_private.duty_until(p,u)) else until_at end where id=prev.id;
   return;
  end if;
  k:='offline';
 elsif not forced and expected is distinct from prev.id then
  raise exception 'status_changed' using errcode='40001';
 end if;
 if prev.state=k and prev.until_at>stamp then return;end if;
 if prev.until_at>stamp then update hotel_private.team_intervals set until_at=stamp where id=prev.id;end if;
 ttl:=case when k='offline' then interval '12 hours' when k in ('break','bathroom','meeting','training','field') then interval '4 hours' else interval '90 seconds' end;
 insert into hotel_private.team_intervals(company_id,property_id,worker_id,state,began,seen,until_at) values(c,p,u,k,stamp,stamp,case when k='offline' then stamp+ttl else least(stamp+ttl,(select max(s.ends_at) from hotel_private.workforce_shifts s join hotel_private.duty_passes v on v.shift_id=s.id where v.worker_id=u and v.property_id=p and not s.cancelled and s.ends_at>stamp)) end);
end $$;

create or replace function public.hotel_team_time(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); audience text:=hotel_private.portal_session(null); op text:=d->>'op';
 owner_view boolean:=audience='platform'; board boolean:=op='board'; stamp timestamptz; days int:=coalesce((d->>'days')::int,0);
 pass hotel_private.duty_passes; target uuid; pin text; valid_to timestamptz;
 flex int; req uuid; zone_name text; shift_id_new uuid;
begin
 if audience is null or audience not in ('platform','management','staff') or op is null or op not in ('tick','set','board','policy','issue','revoke','start') or days not between 0 and 6 then raise insufficient_privilege;end if;
 if op in ('issue','revoke') then
  target:=(d->>'workerId')::uuid;
  if not owner_view or public.hotel_has_platform_role() is not true or hotel_private.workforce_grant_eligible(c,p,target) is not true then raise insufficient_privilege;end if;
  perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||target::text,0));
  update hotel_private.duty_passes set revoked_at=clock_timestamp(),fingerprint=null where property_id=p and worker_id=target and used_at is null and revoked_at is null;
  if op='revoke' then return '{"revoked":true}'::jsonb;end if;
  select time_zone into strict zone_name from public.hotel_properties where company_id=c and id=p;
  stamp:=clock_timestamp();
  valid_to:=least(stamp+interval '30 minutes',((stamp at time zone zone_name)::date+1)::timestamp at time zone zone_name);
  pin:=upper(left(replace(gen_random_uuid()::text,'-',''),10));
  insert into hotel_private.duty_passes(company_id,property_id,worker_id,issued_by,expires_at,single_hours,fingerprint)
   values(c,p,target,actor,valid_to,(d->>'hours')::int,sha256(convert_to(target::text||pin,'UTF8')));
  return jsonb_build_object('code',pin,'expires',valid_to);
 elsif op='policy' then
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
  if op='start' then
   req:=(d->>'requestId')::uuid;
   if req is null then raise invalid_parameter_value;end if;
   perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||actor::text,0));
   select * into pass from hotel_private.duty_passes where property_id=p and worker_id=actor and request_id=req;
   if found then return jsonb_build_object('id',pass.shift_id);end if;
   select * into pass from hotel_private.duty_passes where property_id=p and worker_id=actor and revoked_at is null and used_at is null for update;
   if not found or pass.expires_at<=clock_timestamp() or pass.attempts>=5 then return '{"denied":true}'::jsonb;end if;
   if pass.fingerprint is distinct from sha256(convert_to(actor::text||upper(btrim(d->>'code')),'UTF8')) then
    update hotel_private.duty_passes set attempts=attempts+1 where id=pass.id;
    return '{"denied":true}'::jsonb;
   end if;
   update hotel_private.duty_passes set used_at=clock_timestamp(),request_id=req,fingerprint=null where id=pass.id;
   if d->>'shiftId' is not null then
    shift_id_new:=(d->>'shiftId')::uuid;
    if exists(select from hotel_private.workforce_shifts s join hotel_private.effective_workforce_attendance i on i.shift_id=s.id and i.kind='checkIn'
      where s.id=shift_id_new and s.property_id=p and s.worker_id=actor and s.ends_at>clock_timestamp() and not s.cancelled
      and not exists(select from hotel_private.effective_workforce_attendance o where o.shift_id=s.id and o.kind='checkOut')) then
     -- One-time upgrade for a shift that was already open prior to rollout.
     update hotel_private.duty_passes set shift_id=shift_id_new where id=pass.id;
     perform hotel_private.team_mark(c,p,actor,'online',null,true);
    else
     perform hotel_private.record_workforce_punch(c,p,shift_id_new,req,'checkIn');
    end if;
    if not exists(select from hotel_private.duty_passes where id=pass.id and shift_id=shift_id_new) then raise insufficient_privilege;end if;
    return jsonb_build_object('id',shift_id_new);
   end if;
   if pass.single_hours is not null then
    flex:=pass.single_hours;
    select time_zone into strict zone_name from public.hotel_properties where company_id=c and id=p;
   else
    select f.hours,h.time_zone into flex,zone_name from hotel_private.flex_policy f join public.hotel_properties h on h.company_id=f.company_id and h.id=f.property_id where f.company_id=c and f.property_id=p for share of f;
   end if;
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
  if op='set' and coalesce(d->>'state','') not in ('online','break','bathroom','meeting','field','training','offline') then raise invalid_parameter_value;end if;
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
 'singleHours',(select v.single_hours from hotel_private.duty_passes v where v.property_id=b.hotel and v.worker_id=b.worker and v.used_at is null and v.revoked_at is null and v.attempts<5 and v.expires_at>stamp),'verifiedUntil',hotel_private.duty_until(b.hotel,b.worker),'passUntil',case when owner_view and days=0 then (select expires_at from hotel_private.duty_passes v where v.property_id=b.hotel and v.worker_id=b.worker and v.used_at is null and v.revoked_at is null and v.attempts<5 and v.expires_at>stamp) end,'completed',jobs.done,'avgSeconds',jobs.duration,'day',b.local_day,'start',b.day_start,'end',b.day_end,'last',last_seen.entry,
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

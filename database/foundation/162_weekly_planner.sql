-- Saturday weeks. Future batches are private until their Thursday release.
create table hotel_private.week_batches(
 id uuid primary key default gen_random_uuid(), company_id uuid not null,property_id uuid not null,worker_id uuid not null,
 author uuid not null, first_day date not null, due timestamptz not null, slots jsonb not null,
 request_id uuid not null, state text not null default 'queued' check(state in ('queued','published','blocked','withdrawn')),
 published_at timestamptz, created_at timestamptz not null default now(),
 unique(property_id,request_id,first_day),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
create index week_pending_worker on hotel_private.week_batches(worker_id) where state='queued';
create index week_due on hotel_private.week_batches(due) where state='queued';
create index week_team on hotel_private.week_batches(property_id,first_day,worker_id);
create table hotel_private.staff_actions(
 id uuid primary key default gen_random_uuid(), company_id uuid not null,property_id uuid not null,
 worker_id uuid not null,author uuid not null,request_id uuid not null,work_day date not null,
 title text not null check(length(title) between 1 and 300),created_at timestamptz not null default now(),
 started_at timestamptz,completed_at timestamptz,cancelled_at timestamptz,
 note text check(length(note)<=1000),unique(property_id,author,request_id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
create index actions_worker_day on hotel_private.staff_actions(property_id,worker_id,work_day);
-- Never put internal completion notes in guest-facing room history.
create table hotel_private.room_completion_notes(
 job uuid primary key references hotel_private.room_service_jobs(id),note text not null check(length(note) between 1 and 1000)
);
-- Original releases only. Changes use the existing version > 1 acknowledgement flow (052).
create table hotel_private.week_receipts(
 shift_id uuid references hotel_private.workforce_shifts(id),version bigint not null check(version=1),worker_id uuid not null,
 seen timestamptz not null default now(),primary key(shift_id,version,worker_id)
);
alter table hotel_private.week_batches enable row level security;
alter table hotel_private.staff_actions enable row level security;
alter table hotel_private.room_completion_notes enable row level security;
alter table hotel_private.week_receipts enable row level security;
revoke all on hotel_private.week_batches,hotel_private.staff_actions,hotel_private.room_completion_notes,hotel_private.week_receipts from public,anon,authenticated,service_role;

-- Materialize a whole approved week in the existing attendance register or none of it.
create function hotel_private.release_week(batch uuid) returns void language plpgsql security definer set search_path='' as $$
declare b hotel_private.week_batches; slot jsonb; tz text; a timestamptz; z timestamptz;
begin
 select * into b from hotel_private.week_batches where id=batch and state='queued' and due<=now() for update;
 if not found then return;end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||b.worker_id::text,0));
 if not exists(select from public.hotel_platform_grants g join auth.users u on u.id=g.user_id
 where g.user_id=b.author and g.role='platformSuperAdmin' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())
 and u.deleted_at is null and (u.banned_until is null or u.banned_until<=now()) and u.email_confirmed_at is not null)
 or hotel_private.workforce_grant_eligible(b.company_id,b.property_id,b.worker_id) is not true then raise insufficient_privilege;end if;
 select time_zone into strict tz from public.hotel_properties where id=b.property_id and company_id=b.company_id;
 for slot in select value from jsonb_array_elements(b.slots) loop
  a:=(b.first_day+(slot->>'day')::int+(slot->>'from')::time) at time zone tz;
  z:=(b.first_day+(slot->>'day')::int+case when (slot->>'to')::time<(slot->>'from')::time then 1 else 0 end+(slot->>'to')::time) at time zone tz;
  if (a at time zone tz)::time<>(slot->>'from')::time or (z at time zone tz)::time<>(slot->>'to')::time
   or a<now()-interval '15 minutes' or z<=a or z>a+interval '24 hours'
   or exists(select from hotel_private.workforce_shifts s where s.worker_id=b.worker_id and not s.cancelled and s.starts_at<z and s.ends_at>a)
   then raise invalid_parameter_value;end if;
  insert into hotel_private.workforce_shifts(company_id,property_id,worker_id,starts_at,ends_at,request_id,created_by,reason)
   values(b.company_id,b.property_id,b.worker_id,a,z,gen_random_uuid(),b.author,'Weekly plan '||b.id::text);
 end loop;
 update hotel_private.week_batches set state='published',published_at=clock_timestamp() where id=batch;
end $$;
create function hotel_private.release_due_weeks() returns void language plpgsql security definer set search_path='' as $$
declare r record;
begin
 for r in select id from hotel_private.week_batches where state='queued' and due<=now() order by due,id limit 100 for update skip locked loop
  begin perform hotel_private.release_week(r.id);
  exception when insufficient_privilege or invalid_parameter_value or integrity_constraint_violation then
   update hotel_private.week_batches set state='blocked' where id=r.id;
  end;
 end loop;
end $$;
revoke all on function hotel_private.release_week(uuid),hotel_private.release_due_weeks() from public,anon,authenticated,service_role;
do $$begin
 if exists(select from pg_extension where extname='pg_cron') then
 perform cron.schedule('hotel-publish-weeks','*/5 * * * *',$job$select hotel_private.release_due_weeks()$job$);
 end if;
end$$;

create function public.hotel_weekly(c uuid,p uuid,d jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); audience text:=hotel_private.portal_session(null); owner_view boolean:=audience='platform';
 op text:=d->>'op'; tz text; today date; first_day_local date; wk date; n int; slot jsonb; w uuid:=(d->>'worker')::uuid;
 req uuid:=(d->>'requestId')::uuid; item uuid:=(d->>'id')::uuid; due_at timestamptz; batch uuid;
 a timestamptz;z timestamptz;prev_end timestamptz;task hotel_private.staff_actions;msg text:=nullif(btrim(d->>'note'),'');
begin
 if audience is null or audience not in ('platform','management','staff') or not coalesce(hotel_private.branch_session(c,p,null),false)
 or (owner_view and public.hotel_has_platform_role() is not true) or (not owner_view and hotel_private.workforce_eligible(c,p,actor) is not true) then raise insufficient_privilege; end if;
 select h.time_zone into tz from public.hotel_properties h join public.hotel_companies co on co.id=h.company_id where h.id=p and h.company_id=c and h.active and co.active;
 if not found then raise insufficient_privilege; end if;
 today:=(now() at time zone tz)::date;
 first_day_local:=today-((extract(dow from today)::int+1)%7);
 if op='plan' then
  if not owner_view or hotel_private.workforce_grant_eligible(c,p,w) is not true then raise insufficient_privilege;end if;
  wk:=(d->>'week')::date;
  if wk is null or wk<first_day_local or wk>first_day_local+77 or extract(dow from wk)<>6 or req is null
   or coalesce(d->>'mode','') not in ('now','thursday') or coalesce((d->>'repeat')::int,0) not between 1 and 4
   or coalesce(jsonb_array_length(d->'slots'),0) not between 1 and 7 then raise invalid_parameter_value;end if;
  perform pg_advisory_xact_lock(hashtextextended('week:'||p::text||req::text,0));
  if exists(select from hotel_private.week_batches b where b.property_id=p and b.request_id=req) then
   if exists(select from hotel_private.week_batches b where b.property_id=p and b.request_id=req and (b.worker_id<>w or b.author<>actor or b.slots<>d->'slots'))
   or (select min(first_day) from hotel_private.week_batches where property_id=p and request_id=req)<>wk
   or (select count(*) from hotel_private.week_batches where property_id=p and request_id=req)<>(d->>'repeat')::int then raise invalid_parameter_value;end if;
   return '{"ok":true}'::jsonb;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
  for n in 1..(d->>'repeat')::int loop
   if wk>first_day_local+77 then raise invalid_parameter_value;end if;
   for slot in select value from jsonb_array_elements(d->'slots') order by (value->>'day')::int,value->>'from' loop
    if coalesce((slot->>'day')::int,-1) not between 0 and 6 or coalesce(slot->>'from','')!~'^([01][0-9]|2[0-3]):[0-5][0-9]$'
     or coalesce(slot->>'to','')!~'^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise invalid_parameter_value;end if;
    a:=(wk+(slot->>'day')::int+(slot->>'from')::time) at time zone tz;
    z:=(wk+(slot->>'day')::int+case when (slot->>'to')::time<(slot->>'from')::time then 1 else 0 end+(slot->>'to')::time) at time zone tz;
    if a<now()-interval '15 minutes' or a<prev_end or z<=a or z>a+interval '24 hours'
     or (a at time zone tz)::time<>(slot->>'from')::time or (z at time zone tz)::time<>(slot->>'to')::time
     or exists(select from hotel_private.workforce_shifts s where s.worker_id=w and not s.cancelled and s.starts_at<z and s.ends_at>a)
     or exists(select from hotel_private.week_batches b join public.hotel_properties h on h.id=b.property_id
       cross join lateral jsonb_array_elements(b.slots) x where b.worker_id=w and b.state='queued'
       and ((b.first_day+(x->>'day')::int+(x->>'from')::time) at time zone h.time_zone)<z
       and ((b.first_day+(x->>'day')::int+case when (x->>'to')::time<(x->>'from')::time then 1 else 0 end+(x->>'to')::time) at time zone h.time_zone)>a)
     or exists(select from hotel_private.workforce_time_off t where t.worker_id=w and t.status='approved' and t.starts_at<z and t.ends_at>a)
     then raise invalid_parameter_value;end if;
    prev_end:=z;
   end loop;
   if exists(select from hotel_private.week_batches b where b.property_id=p and b.worker_id=w and b.first_day=wk and b.state='queued') then raise invalid_parameter_value;end if;
   due_at:=case when d->>'mode'='now' then now() else (wk-2)::timestamp at time zone tz end;
   insert into hotel_private.week_batches(company_id,property_id,worker_id,author,first_day,due,slots,request_id)
    values(c,p,w,actor,wk,due_at,d->'slots',req) returning id into batch;
   if due_at<=now() then perform hotel_private.release_week(batch);end if;
   wk:=wk+7;
  end loop;
 elsif op='withdraw' then
  if not owner_view then raise insufficient_privilege;end if;
  update hotel_private.week_batches set state='withdrawn' where id=item and property_id=p and company_id=c and state in ('queued','blocked');
  if not found then raise invalid_parameter_value;end if;
 elsif op='ack' then
  if owner_view then raise insufficient_privilege;end if;
  if (d->>'version')::bigint>1 then
   perform hotel_private.acknowledge_workforce_shift(c,p,item,(d->>'version')::bigint);
   return '{"ok":true}'::jsonb;
  end if;
  perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||actor::text,0));
  insert into hotel_private.week_receipts(shift_id,version,worker_id)
   select id,version,worker_id from hotel_private.workforce_shifts where id=item and company_id=c and property_id=p and worker_id=actor and not cancelled and version=(d->>'version')::int
   on conflict do nothing;
  if not exists(select from hotel_private.week_receipts r where r.shift_id=item and r.worker_id=actor and r.version=(d->>'version')::int) then raise insufficient_privilege;end if;
 elsif op='assign' then
  if not owner_view and w is distinct from actor then raise insufficient_privilege;end if;
  if hotel_private.workforce_grant_eligible(c,p,w) is not true then raise insufficient_privilege;end if;
  if req is null or (d->>'date')::date not between today-7 and today+90 then raise invalid_parameter_value;end if;
  insert into hotel_private.staff_actions(company_id,property_id,worker_id,author,request_id,work_day,title)
   values(c,p,w,actor,req,(d->>'date')::date,btrim(d->>'title')) on conflict do nothing;
  if not exists(select from hotel_private.staff_actions f where f.property_id=p and f.author=actor and f.request_id=req and f.worker_id=w and f.title=btrim(d->>'title') and f.work_day=(d->>'date')::date) then raise invalid_parameter_value;end if;
 elsif op in ('start','complete','cancel') then
  if length(msg)>1000 then raise invalid_parameter_value;end if;
  if d->>'source'='room' then
   if owner_view or op='cancel' then raise insufficient_privilege;end if;
   perform hotel_private.room_work(c,p,d-'note'-'source');
   if op='complete' and msg is not null then insert into hotel_private.room_completion_notes values(item,msg);end if;
  else
   select * into task from hotel_private.staff_actions where id=item and company_id=c and property_id=p for update;
   if not found or (op='cancel' and actor<>task.author) or (op<>'cancel' and (owner_view or task.worker_id<>actor)) then raise insufficient_privilege;end if;
   if task.completed_at is not null or task.cancelled_at is not null then raise invalid_parameter_value;end if;
   if op='cancel' then update hotel_private.staff_actions set cancelled_at=clock_timestamp() where id=item;
   elsif op='start' and task.started_at is null then update hotel_private.staff_actions set started_at=clock_timestamp() where id=item;
   elsif op='complete' then update hotel_private.staff_actions set completed_at=clock_timestamp(),note=msg where id=item;
   else raise invalid_parameter_value;end if;
  end if;
 elsif op='read' then
  n:=coalesce((d->>'offset')::int,0);
  if n not between -6 and 11 then raise invalid_parameter_value;end if;
  wk:=first_day_local+n*7;
  return jsonb_build_object('today',today,'week',wk,'zone',tz,'owner',owner_view,
   'bounds',(select jsonb_agg((wk+i)::timestamp at time zone tz order by i) from generate_series(0,7) i),
   'people',coalesce((select jsonb_agg(jsonb_build_object('id',m.user_id,'name',coalesce(l.display_name,'#'||left(m.user_id::text,8))) order by l.display_name,m.user_id)
    from public.hotel_memberships m left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=m.user_id
    where m.company_id=c and m.active and (owner_view or m.user_id=actor) and hotel_private.workforce_grant_eligible(c,p,m.user_id)),'[]'),
   'plans',case when owner_view then coalesce((select jsonb_agg(jsonb_build_object('id',b.id,'worker',b.worker_id,'slots',b.slots,'due',b.due,'state',b.state))
    from hotel_private.week_batches b where b.property_id=p and b.company_id=c and b.first_day=wk and b.state in ('blocked','queued')),'[]') else '[]' end,
   'shifts',coalesce((select jsonb_agg(jsonb_build_object('id',s.id,'worker',s.worker_id,'version',s.version,'start',s.starts_at,'end',s.ends_at,'seen',coalesce(r.seen,ack.acknowledged_at)) order by s.starts_at)
    from hotel_private.workforce_shifts s left join hotel_private.week_receipts r on r.shift_id=s.id and r.version=s.version and r.worker_id=s.worker_id
    left join hotel_private.workforce_shift_acknowledgements ack on ack.shift_id=s.id and ack.version=s.version and ack.worker_id=s.worker_id
    where s.company_id=c and s.property_id=p and (owner_view or s.worker_id=actor) and not s.cancelled and s.starts_at<((wk+7)::timestamp at time zone tz) and s.ends_at>(wk::timestamp at time zone tz)),'[]'),
   'tasks',coalesce((select jsonb_agg(t order by t.created desc) from (
    select f.id,f.title,f.worker_id worker,f.work_day as "day",f.created_at created,f.started_at started,f.completed_at done,f.note,'general' source,1 version,f.author=f.worker_id personal,f.author=actor can_cancel
    from hotel_private.staff_actions f where f.company_id=c and f.property_id=p and (owner_view or f.worker_id=actor) and f.cancelled_at is null
     and (f.work_day between wk and wk+6 or (n=0 and f.completed_at is null and f.work_day<wk))
    union all
    select j.id,r.code||' · '||j.instruction,j.assignee,(j.assigned_at at time zone tz)::date,j.assigned_at,j.started_at,j.completed_at,note.note,'room',j.version,false,false
    from hotel_private.room_service_jobs j join hotel_private.rooms r on r.id=j.room_id left join hotel_private.room_completion_notes note on note.job=j.id
    where j.company_id=c and j.property_id=p and (owner_view or j.assignee=actor) and j.cancelled_at is null
     and ((j.assigned_at at time zone tz)::date between wk and wk+6 or (n=0 and j.completed_at is null and (j.assigned_at at time zone tz)::date<wk))
    ) t),'[]'));
 else raise invalid_parameter_value;end if;
 return '{"ok":true}'::jsonb;
end $$;
revoke all on function public.hotel_weekly(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.hotel_weekly(uuid,uuid,jsonb) to authenticated;

begin;
-- Dispatch of room visits, guest requests and deliveries. Separate from room
-- readiness inspection, technical repair approval and accountable stock issuance.
create table hotel_private.room_service_jobs(
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null, property_id uuid not null, room_id uuid not null,
 reservation_id uuid,
 kind text not null check(kind in ('cleaning','repair','delivery','other')),
 instruction text not null check(length(btrim(instruction)) between 1 and 500 and instruction !~ '[[:cntrl:]]'),
 assignee uuid not null references auth.users(id),
 assigned_by uuid not null references auth.users(id),
 assigned_label text not null, worker_label text not null,
 request_id uuid not null,
 assigned_at timestamptz not null default clock_timestamp(),
 started_at timestamptz, completed_at timestamptz, cancelled_at timestamptz,
 cancelled_by uuid references auth.users(id),
 status text not null default 'assigned' check(status in ('assigned','inProgress','completed','cancelled')),
 version integer not null default 1 check(version>0),
 unique(company_id,property_id,request_id),
 foreign key(company_id,property_id,room_id) references hotel_private.rooms(company_id,property_id,id),
 foreign key(company_id,property_id,reservation_id) references hotel_private.reservations(company_id,property_id,id),
 check((status='completed')=(completed_at is not null)),
 check((status='cancelled')=(cancelled_at is not null and cancelled_by is not null)),
 check(status not in ('inProgress','completed') or started_at is not null)
);
create index room_service_worker on hotel_private.room_service_jobs(company_id,property_id,assignee,assigned_at desc);
create index room_service_room on hotel_private.room_service_jobs(company_id,property_id,room_id,assigned_at desc);
create index room_service_guest on hotel_private.room_service_jobs(company_id,property_id,reservation_id,assigned_at desc);
alter table hotel_private.room_service_jobs enable row level security;
revoke all on hotel_private.room_service_jobs from public,anon,authenticated,service_role;

create function hotel_private.room_service_eligible(c uuid,p uuid,u uuid,k text)
returns boolean language sql stable security invoker set search_path='' as $$
 select hotel_private.workforce_grant_eligible(c,p,u) and case k
 when 'cleaning' then hotel_private.eligible_cleaner(c,p,u)
 when 'repair' then hotel_private.is_maintenance_technician(c,p,u)
 when 'delivery' then hotel_private.eligible_cleaner(c,p,u) or exists(
 select from public.hotel_department_grants g join public.hotel_departments d on d.company_id=g.company_id and d.property_id=g.property_id and d.id=g.department_id
 where g.company_id=c and g.property_id=p and g.user_id=u and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) and d.active
 and d.code in ('frontOffice','guestRelations','foodBeverage') and public.hotel_department_role_matches(d.code,g.role))
 when 'other' then true else false end
$$;
revoke all on function hotel_private.room_service_eligible(uuid,uuid,uuid,text) from public,anon,authenticated,service_role;
create function hotel_private.room_service_json(j hotel_private.room_service_jobs, code text)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('id',j.id,'room',code,'kind',j.kind,'instruction',j.instruction,'worker',j.worker_label,
 'sender',j.assigned_label,'status',j.status,'version',j.version,'assignedAt',j.assigned_at,'startedAt',j.started_at,
 'completedAt',j.completed_at,'cancelledAt',j.cancelled_at)
$$;
revoke all on function hotel_private.room_service_json(hotel_private.room_service_jobs,text) from public,anon,authenticated,service_role;

create function hotel_private.room_work(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); audience text:=hotel_private.portal_session(null); op text:=d->>'op';
 rid uuid:=(d->>'roomId')::uuid; worker uuid:=(d->>'workerId')::uuid; booking uuid:=(d->>'reservationId')::uuid;
 req uuid:=(d->>'requestId')::uuid; k text:=d->>'kind'; msg text:=btrim(d->>'instruction');
 dispatch boolean; j hotel_private.room_service_jobs; r hotel_private.rooms; today date; result jsonb; sender text; recipient text;
begin
 if audience is null or audience not in ('platform','management','staff') or not coalesce(hotel_private.branch_session(c,p,null),false)
 then raise insufficient_privilege;end if;
 dispatch:=coalesce(hotel_private.can_manage_stays(c,p),false);
 select (now() at time zone h.time_zone)::date into strict today
 from public.hotel_properties h join public.hotel_companies co on co.id=h.company_id where h.company_id=c and h.id=p and h.active and co.active;
 if op='mine' then
  if not hotel_private.workforce_eligible(c,p,actor) then raise insufficient_privilege;end if;
  return jsonb_build_object('tasks',coalesce((select jsonb_agg(hotel_private.room_service_json(x, (select code from hotel_private.rooms where id=x.room_id)) order by x.assigned_at desc)
   from (select t.* from hotel_private.room_service_jobs t where t.company_id=c and t.property_id=p and t.assignee=actor
   order by (t.status in ('assigned','inProgress')) desc,t.assigned_at desc limit 100) x),'[]'::jsonb));
 elsif op in ('start','complete','cancel') then
  select * into strict j from hotel_private.room_service_jobs t where t.id=(d->>'id')::uuid and t.company_id=c and t.property_id=p for update;
  if op='cancel' then
   if not dispatch then raise insufficient_privilege;end if;
  elsif j.assignee<>actor or not coalesce(hotel_private.room_service_eligible(c,p,actor,j.kind),false) then raise insufficient_privilege;end if;
  if (d->>'version')::integer is distinct from j.version or j.status not in ('assigned','inProgress') then raise invalid_parameter_value;end if;
  if op='start' and j.status='assigned' then
   if j.reservation_id is not null and not exists(select from hotel_private.reservation_stays s where s.reservation_id=j.reservation_id and s.room_id=j.room_id and s.checked_out_at is null) then raise invalid_parameter_value;end if;
   update hotel_private.room_service_jobs set status='inProgress',started_at=clock_timestamp(),version=version+1 where id=j.id;
  elsif op='complete' and j.status='inProgress' then
   update hotel_private.room_service_jobs set status='completed',completed_at=clock_timestamp(),version=version+1 where id=j.id;
  elsif op='cancel' then
   update hotel_private.room_service_jobs set status='cancelled',cancelled_at=clock_timestamp(),cancelled_by=actor,version=version+1 where id=j.id;
  else raise invalid_parameter_value;end if;
  return jsonb_build_object('id',j.id);
 end if;
 if not dispatch then raise insufficient_privilege;end if;
 select * into strict r from hotel_private.rooms where company_id=c and property_id=p and id=rid;
 if op='room' then
  return jsonb_build_object('roomId',r.id,
   'bookings',coalesce((select jsonb_agg(to_jsonb(x) order by x."inHouse" desc,x.arrival,x.id) from (
    select b.id,b.guest_name as guest,b.status,a.arrival,a.departure,
     s.reservation_id is not null as "inHouse",exists(select from hotel_private.reservation_group_members g where g.reservation_id=b.id) as grouped
    from hotel_private.reservations b join hotel_private.room_allocations a on a.id=b.allocation_id
    left join hotel_private.reservation_stays s on s.reservation_id=b.id
    where b.company_id=c and b.property_id=p and b.status in ('hold','confirmed')
     and ((s.room_id=rid and s.checked_out_at is null) or (s.reservation_id is null and b.room_id=rid and a.departure>=today))
    order by (s.reservation_id is not null) desc,a.arrival,b.id limit 50) x),'[]'::jsonb),
   'workers',coalesce((select jsonb_agg(to_jsonb(x) order by x.name,x.id) from (
    select m.user_id as id,coalesce(l.display_name,'Employee '||left(m.user_id::text,8)) as name,
     array(select kind from unnest(array['cleaning','repair','delivery','other']) kind where hotel_private.room_service_eligible(c,p,m.user_id,kind)) as kinds
    from public.hotel_memberships m left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=m.user_id
    where m.company_id=c and m.active and hotel_private.workforce_grant_eligible(c,p,m.user_id) limit 200) x),'[]'::jsonb),
   'tasks',coalesce((select jsonb_agg(hotel_private.room_service_json(x,r.code) order by x.assigned_at desc)
    from (select t.* from hotel_private.room_service_jobs t where t.company_id=c and t.property_id=p and t.room_id=rid order by (t.status in ('assigned','inProgress')) desc,t.assigned_at desc limit 50) x),'[]'::jsonb));
 elsif op='assign' then
  if req is null or worker is null or not coalesce(hotel_private.room_service_eligible(c,p,worker,k),false)
   or msg is null or length(msg) not between 1 and 500 then raise invalid_parameter_value;end if;
  perform pg_advisory_xact_lock(hashtextextended('room-service:'||c::text||':'||p::text||':'||req::text,0));
  select * into j from hotel_private.room_service_jobs where company_id=c and property_id=p and request_id=req;
  if found then
   if (j.room_id,j.reservation_id,j.assignee,j.kind,j.instruction,j.assigned_by) is distinct from (rid,booking,worker,k,msg,actor) then raise invalid_parameter_value;end if;
   return jsonb_build_object('id',j.id);
  end if;
  if booking is not null then
   perform 1 from hotel_private.reservation_stays s where s.reservation_id=booking and s.company_id=c and s.property_id=p and s.room_id=rid and s.checked_out_at is null for update;
   if not found then raise invalid_parameter_value;end if;
  end if;
  select display_name into sender from hotel_private.operational_staff_labels where company_id=c and property_id=p and user_id=actor;
  select display_name into recipient from hotel_private.operational_staff_labels where company_id=c and property_id=p and user_id=worker;
  insert into hotel_private.room_service_jobs(company_id,property_id,room_id,reservation_id,kind,instruction,assignee,assigned_by,assigned_label,worker_label,request_id)
  values(c,p,rid,booking,k,msg,worker,actor,coalesce(sender,case audience when 'platform' then 'Platform owner' when 'management' then 'Hotel management' else 'Reception' end),coalesce(recipient,'Employee '||left(worker::text,8)),req) returning * into j;
  return jsonb_build_object('id',j.id);
 end if;
 raise invalid_parameter_value;
end $$;
create function hotel_private.guest_room_activity(c uuid,p uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if hotel_private.portal_session(null) is distinct from 'guest' then raise insufficient_privilege;end if;
 return jsonb_build_object('tasks',coalesce((select jsonb_agg(hotel_private.room_service_json(x,(select code from hotel_private.rooms where id=x.room_id)) order by x.assigned_at desc)
 from (select t.* from hotel_private.room_service_jobs t where t.company_id=c and t.property_id=p and t.reservation_id is not null
 and hotel_private.owns_booking(c,p,t.reservation_id) order by t.assigned_at desc limit 100) x),'[]'::jsonb));
end $$;
create function public.hotel_room_work(c uuid,p uuid,d jsonb) returns jsonb language sql security invoker set search_path=''
as $$select hotel_private.room_work(c,p,d)$$;
create function public.hotel_guest_room_activity(c uuid,p uuid) returns jsonb language sql security invoker set search_path=''
as $$select hotel_private.guest_room_activity(c,p)$$;
revoke all on function hotel_private.room_work(uuid,uuid,jsonb), hotel_private.guest_room_activity(uuid,uuid),
 public.hotel_room_work(uuid,uuid,jsonb), public.hotel_guest_room_activity(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function hotel_private.room_work(uuid,uuid,jsonb),hotel_private.guest_room_activity(uuid,uuid),
 public.hotel_room_work(uuid,uuid,jsonb),public.hotel_guest_room_activity(uuid,uuid) to authenticated;

-- Contractual monthly salary, independent of historical payroll postings.
create table hotel_private.employee_compensation (
 company_id uuid not null, property_id uuid not null, worker_id uuid not null references auth.users(id),
 monthly_minor bigint not null check(monthly_minor between 0 and 100000000000), currency text not null check(currency ~ '^[A-Z]{3}$'),
 version integer not null check(version>0), updated_by uuid not null references auth.users(id), updated_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,worker_id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
create table hotel_private.employee_compensation_history (
 company_id uuid not null,property_id uuid not null,worker_id uuid not null,version integer not null,
 display_name text not null,monthly_minor bigint not null,currency text not null,actor uuid not null,changed_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,worker_id,version),
 foreign key(company_id,property_id,worker_id) references hotel_private.employee_compensation(company_id,property_id,worker_id)
);
alter table hotel_private.employee_compensation enable row level security;
alter table hotel_private.employee_compensation_history enable row level security;
revoke all on hotel_private.employee_compensation,hotel_private.employee_compensation_history from public,anon,authenticated,service_role;
create function hotel_private.employee_records(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); cur text; prior integer; worker uuid:=(d->>'workerId')::uuid;
 label text:=btrim(d->>'name'); amount bigint:=(d->>'monthlyMinor')::bigint; op text:=d->>'op';
begin
 if coalesce(hotel_private.portal_session(null),'') not in ('platform','management','staff') or not coalesce(hotel_private.workforce_manager(c,p),false) then raise insufficient_privilege;end if;
 select h.currency into strict cur from public.hotel_properties h where h.company_id=c and h.id=p and h.active;
 if op='save' then
  if worker is null or not coalesce(hotel_private.workforce_grant_eligible(c,p,worker),false) or label is null or length(label) not between 1 and 120 or label ~ '[[:cntrl:]]' or amount is null or amount not between 0 and 100000000000 then raise invalid_parameter_value;end if;
  perform pg_advisory_xact_lock(hashtextextended('employee-record:'||c::text||':'||p::text||':'||worker::text,0));
  select e.version into prior from hotel_private.employee_compensation e where e.company_id=c and e.property_id=p and e.worker_id=worker;
  if coalesce(prior,0) is distinct from (d->>'version')::integer then raise invalid_parameter_value;end if;
  insert into hotel_private.employee_compensation(company_id,property_id,worker_id,monthly_minor,currency,version,updated_by)
  values(c,p,worker,amount,cur,coalesce(prior,0)+1,actor)
  on conflict(company_id,property_id,worker_id) do update set monthly_minor=excluded.monthly_minor,currency=excluded.currency,version=excluded.version,updated_by=excluded.updated_by,updated_at=clock_timestamp();
  insert into hotel_private.operational_staff_labels(company_id,property_id,user_id,display_name,registered_by)
  values(c,p,worker,label,actor) on conflict(company_id,property_id,user_id) do update set display_name=excluded.display_name;
  insert into hotel_private.employee_compensation_history(company_id,property_id,worker_id,version,display_name,monthly_minor,currency,actor) values(c,p,worker,coalesce(prior,0)+1,label,amount,cur,actor);
 elsif op is distinct from 'read' then raise invalid_parameter_value;end if;
 return jsonb_build_object('currency',cur,'items',coalesce((select jsonb_agg(to_jsonb(x) order by x.name,x.id) from (
  select m.user_id as id,coalesce(l.display_name,'Employee '||left(m.user_id::text,8)) as name,
   case when e.currency=cur then e.monthly_minor end as "monthlyMinor",coalesce(e.version,0) as version,
   hotel_private.workforce_grant_eligible(c,p,m.user_id) as active
  from public.hotel_memberships m
  left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=m.user_id
  left join hotel_private.employee_compensation e on e.company_id=c and e.property_id=p and e.worker_id=m.user_id
  where m.company_id=c and (hotel_private.workforce_grant_eligible(c,p,m.user_id) or e.worker_id is not null) limit 500
 ) x),'[]'::jsonb));
end $$;
create function public.hotel_employee_records(c uuid,p uuid,d jsonb) returns jsonb language sql security invoker set search_path=''
as $$select hotel_private.employee_records(c,p,d)$$;
revoke all on function hotel_private.employee_records(uuid,uuid,jsonb),public.hotel_employee_records(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function hotel_private.employee_records(uuid,uuid,jsonb),public.hotel_employee_records(uuid,uuid,jsonb) to authenticated;

create or replace function hotel_private.provision_staff_account(
 p_actor uuid,p_user uuid,p_username text,p_company uuid,p_property uuid,p_department_code text,p_role text,p_display_name text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare d uuid; user_email text;
begin
 if p_actor is null or p_user is null or p_actor=p_user or p_username !~ '^[a-zA-Z0-9][a-zA-Z0-9._-]{2,31}$' or length(btrim(p_display_name)) not between 1 and 120 or p_role not in ('frontDesk','housekeeping','foodBeverageStaff','guestRelations','maintenance') or p_department_code not in ('frontOffice','housekeeping','foodBeverage','guestRelations','maintenance') then raise invalid_parameter_value; end if;
 if not exists(select 1 from public.hotel_memberships m join public.hotel_companies co on co.id=m.company_id and co.active join public.hotel_properties h on h.company_id=co.id and h.id=p_property and h.active where m.company_id=p_company and m.user_id=p_actor and m.active and (exists(select 1 from public.hotel_company_grants g where g.company_id=p_company and g.user_id=p_actor and g.role in ('companyOwner','headOfficeAdmin','hrManager') and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())) or exists(select 1 from public.hotel_property_grants g where g.company_id=p_company and g.property_id=p_property and g.user_id=p_actor and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())))) then raise insufficient_privilege; end if;
 select email into strict user_email from auth.users where id=p_user and email_confirmed_at is not null and deleted_at is null and not is_anonymous and lower(email)=lower(p_username||'@staff.hotel-saas.invalid');
 select id into strict d from public.hotel_departments where company_id=p_company and property_id=p_property and code=p_department_code and active and (public.hotel_department_role_matches(code,p_role) or (code='maintenance' and p_role='maintenance'));
 insert into public.hotel_memberships(company_id,user_id) values(p_company,p_user) on conflict do nothing;
 if not exists(select 1 from public.hotel_memberships where company_id=p_company and user_id=p_user and active) then raise insufficient_privilege; end if;
 if p_role='maintenance' then
  insert into public.hotel_limited_grants(company_id,property_id,user_id,role,subject_id) values(p_company,p_property,p_user,'maintenance',p_user);
 else
  insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values(p_company,p_property,d,p_user,p_role);
 end if;
 insert into hotel_private.operational_staff_labels(company_id,property_id,user_id,display_name,registered_by) values(p_company,p_property,p_user,btrim(p_display_name),p_actor);
 insert into hotel_private.identity_provision_events(actor_id,subject_id,action,company_id,property_id,username) values(p_actor,p_user,'staff_created',p_company,p_property,lower(p_username));
 return jsonb_build_object('userId',p_user,'username',lower(p_username),'propertyId',p_property,'departmentId',d,'role',p_role);
end $$;

notify pgrst,'reload schema';
commit;

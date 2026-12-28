begin;
-- Regrant one explicit ordinary role previously held in this hotel. Never resurrect administrative
-- privileges, invitations, device subscriptions, or compensation from an earlier employment period.
create table hotel_private.staff_reactivations(
 company_id uuid not null,property_id uuid not null,request_id uuid not null,
 departure_id uuid not null,worker_id uuid not null,actor_id uuid not null,
 role text not null check(role in ('employee','maintenance','frontDesk','housekeeping','foodBeverageStaff','guestRelations')),
 reason text not null check(length(btrim(reason)) between 1 and 500),occurred_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,request_id),
 unique(company_id,property_id,departure_id),
 foreign key(company_id,property_id,departure_id) references hotel_private.workforce_departures(company_id,property_id,request_id),
 check(worker_id<>actor_id)
);
alter table hotel_private.staff_reactivations enable row level security;
revoke all on hotel_private.staff_reactivations from public,anon,authenticated,service_role;
create function hotel_private.reactivation_roles(c uuid,p uuid,w uuid) returns text[]
language sql stable security invoker set search_path='' as $$
 select case when w=auth.uid() or hotel_private.employee_departure_blocker(c,p,w) is distinct from 'inactive'
 or not exists(select from public.hotel_memberships m join auth.users u on u.id=m.user_id where m.company_id=c and m.user_id=w and m.active and u.email_confirmed_at is not null and u.deleted_at is null and not u.is_anonymous and (u.banned_until is null or u.banned_until<=now()))
 then array[]::text[] else coalesce((
 select array_agg(distinct q.role order by q.role)
 from (select * from hotel_private.workforce_departures x where x.company_id=c and x.property_id=p and x.worker_id=w order by x.occurred_at desc,x.request_id limit 1) f
 cross join lateral (
 select g.role from public.hotel_limited_grants g join hotel_private.staff_departure_limited_grants l on l.grant_id=g.id
 where l.company_id=c and l.property_id=p and g.user_id=w and g.subject_id=w and g.revoked_at is not null
 and l.request_id=f.request_id and g.role in ('employee','maintenance')
 union all
 select g.role from public.hotel_department_grants g join public.hotel_departments d on d.company_id=g.company_id and d.property_id=g.property_id and d.id=g.department_id
 where g.company_id=c and g.property_id=p and g.user_id=w and g.revoked_at is not null and d.active
 and g.role in ('frontDesk','housekeeping','foodBeverageStaff','guestRelations') and public.hotel_department_role_matches(d.code,g.role)
 and exists(select from hotel_private.workforce_grant_revocations v where v.company_id=c and v.property_id=p and v.department_id=g.department_id and v.worker_id=w and v.role=g.role and v.actor_id=f.actor_id and v.reason=f.reason and v.occurred_at>=g.revoked_at and v.occurred_at between f.occurred_at-interval '1 minute' and f.occurred_at)
 ) q
 where not exists(select from hotel_private.staff_reactivations x where x.company_id=c and x.property_id=p and x.departure_id=f.request_id)
 group by f.request_id
 ),array[]::text[]) end
$$;
revoke all on function hotel_private.reactivation_roles(uuid,uuid,uuid) from public,anon,authenticated,service_role;
create function hotel_private.reactivate_staff(c uuid,p uuid,w uuid,req uuid,r text,why text) returns uuid
language plpgsql security definer set search_path='' as $$
declare previous hotel_private.staff_reactivations; f hotel_private.workforce_departures; clean text:=nullif(btrim(why),''); n int;
begin
 if not coalesce(hotel_private.workforce_manager(c,p),false) or w=auth.uid() then raise insufficient_privilege;end if;
 if w is null or req is null or clean is null or length(clean)>500 or r is null then raise invalid_parameter_value;end if;
 perform pg_advisory_xact_lock(hashtextextended('staff-reactivation:'||c::text||':'||p::text||':'||req::text,0));
 select * into previous from hotel_private.staff_reactivations x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if (previous.worker_id,previous.actor_id,previous.role,previous.reason) is distinct from (w,auth.uid(),r,clean) then raise invalid_parameter_value;end if;
  return w;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 if not (r=any(hotel_private.reactivation_roles(c,p,w))) then raise invalid_parameter_value;end if;
 select * into strict f from hotel_private.workforce_departures x where x.company_id=c and x.property_id=p and x.worker_id=w order by x.occurred_at desc,x.request_id limit 1;
 if r in ('maintenance','employee') then
  -- Keep original start; the audit records the new activation instant. This also makes
  -- concurrent idempotent replays effective even if their transaction began earlier.
  update public.hotel_limited_grants g set revoked_at=null,ends_at=null
  where g.company_id=c and g.property_id=p and g.user_id=w and g.subject_id=w and g.role=r and g.revoked_at is not null
  and exists(select from hotel_private.staff_departure_limited_grants l where l.company_id=c and l.property_id=p and l.request_id=f.request_id and l.grant_id=g.id and l.role=r);
 else
  update public.hotel_department_grants g set revoked_at=null,ends_at=null
  where g.company_id=c and g.property_id=p and g.user_id=w and g.role=r and g.revoked_at is not null
  and exists(select from public.hotel_departments d where d.company_id=c and d.property_id=p and d.id=g.department_id and d.active and public.hotel_department_role_matches(d.code,r))
  and exists(select from hotel_private.workforce_grant_revocations v where v.company_id=c and v.property_id=p and v.department_id=g.department_id and v.worker_id=w and v.role=r and v.actor_id=f.actor_id and v.reason=f.reason and v.occurred_at>=g.revoked_at and v.occurred_at between f.occurred_at-interval '1 minute' and f.occurred_at);
 end if;
 get diagnostics n=row_count;
 if n<>1 or not hotel_private.workforce_grant_eligible(c,p,w) then raise invalid_parameter_value;end if;
 insert into hotel_private.staff_reactivations(company_id,property_id,request_id,departure_id,worker_id,actor_id,role,reason)
 values(c,p,req,f.request_id,w,auth.uid(),r,clean);
 return w;
end $$;
revoke all on function hotel_private.reactivate_staff(uuid,uuid,uuid,uuid,text,text) from public,anon,authenticated,service_role;
create or replace function hotel_private.employee_records(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); cur text; prior integer; worker uuid:=(d->>'workerId')::uuid;
 label text:=btrim(d->>'name'); amount bigint:=(d->>'monthlyMinor')::bigint; op text:=d->>'op';
begin
 if coalesce(hotel_private.portal_session(null),'') not in ('platform','management','staff') or not coalesce(hotel_private.workforce_manager(c,p),false) then raise insufficient_privilege;end if;
 select h.currency into strict cur from public.hotel_properties h where h.company_id=c and h.id=p and h.active;
 if op='save' then
  if worker is null then raise invalid_parameter_value;end if;
  perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||worker::text,0));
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
 elsif op='deactivate' then
  if (d-array['op','workerId','requestId','reason'])<>'{}'::jsonb then raise invalid_parameter_value;end if;
  perform hotel_private.depart_workforce_staff(c,p,worker,(d->>'requestId')::uuid,d->>'reason');
 elsif op='reactivate' then
  if (d-array['op','workerId','requestId','role','reason'])<>'{}'::jsonb then raise invalid_parameter_value;end if;
  perform hotel_private.reactivate_staff(c,p,worker,(d->>'requestId')::uuid,d->>'role',d->>'reason');
 elsif op is distinct from 'read' then raise invalid_parameter_value;end if;
 return jsonb_build_object('currency',cur,'items',coalesce((select jsonb_agg(to_jsonb(x) order by x.name,x.id) from (
  select m.user_id as id,coalesce(l.display_name,'Employee '||left(m.user_id::text,8)) as name,
   case when e.currency=cur then e.monthly_minor end as "monthlyMinor",coalesce(e.version,0) as version,
   hotel_private.workforce_grant_eligible(c,p,m.user_id) as active,
   hotel_private.employee_departure_blocker(c,p,m.user_id) as "departureBlocker",
   hotel_private.reactivation_roles(c,p,m.user_id) as "reactivationRoles"
  from public.hotel_memberships m
  left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=m.user_id
  left join hotel_private.employee_compensation e on e.company_id=c and e.property_id=p and e.worker_id=m.user_id
  where m.company_id=c and (hotel_private.workforce_grant_eligible(c,p,m.user_id) or e.worker_id is not null or exists(select from hotel_private.workforce_departures f where f.company_id=c and f.property_id=p and f.worker_id=m.user_id))
  order by hotel_private.workforce_grant_eligible(c,p,m.user_id) desc,coalesce(l.display_name,''),m.user_id limit 500
 ) x),'[]'::jsonb));
end $$;
notify pgrst,'reload schema';
commit;

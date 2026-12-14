-- Scoped ordinary staff onboarding and grant revocation. Never provision privileged roles.
begin;
create table hotel_private.workforce_grant_revocations(
 company_id uuid not null,property_id uuid not null,department_id uuid not null,worker_id uuid not null,role text not null,
 request_id uuid not null,actor_id uuid not null,reason text not null check(length(btrim(reason)) between 1 and 500),occurred_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,request_id),foreign key(company_id,property_id,department_id,worker_id,role) references public.hotel_department_grants(company_id,property_id,department_id,user_id,role),
 check(actor_id<>worker_id)
);
alter table hotel_private.workforce_grant_revocations enable row level security;
revoke all on hotel_private.workforce_grant_revocations from public,anon,authenticated;
create function hotel_private.workforce_access_catalog(c uuid,p uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare departments jsonb;invites jsonb;grants jsonb;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.name,x.id),'[]') into departments from (
 select d.id,d.name,d.code,r.role from public.hotel_departments d cross join (values('frontDesk'),('housekeeping'),('foodBeverageStaff'),('guestRelations')) r(role)
 where d.company_id=c and d.property_id=p and hotel_private.can_issue_staff_invite(auth.uid(),c,p,d.id,r.role) order by d.name,d.id limit 100) x;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.issued_at desc,x.id),'[]') into invites from (
 select i.id,i.department_id,i.recipient_email,i.assigned_role,i.issued_at,i.expires_at,case when i.accepted_at is not null then 'accepted' when i.revoked_at is not null then 'revoked' when i.expires_at<=now() then 'expired' else 'pending' end as status
 from hotel_private.employee_invitations i where i.company_id=c and i.property_id=p order by i.issued_at desc,i.id limit 100) x;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.user_id,x.department_id,x.role),'[]') into grants from (
 select g.user_id,g.department_id,g.role,l.display_name,g.revoked_at from public.hotel_department_grants g left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=g.user_id
 where g.company_id=c and g.property_id=p and g.role in ('frontDesk','housekeeping','foodBeverageStaff','guestRelations') and g.user_id<>auth.uid()
 and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) order by g.user_id,g.department_id,g.role limit 200) x;
 return jsonb_build_object('departments',departments,'invites',invites,'grants',grants);
end $$;
create function hotel_private.revoke_workforce_department_grant(c uuid,p uuid,d uuid,w uuid,r text,req uuid,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare prior hotel_private.workforce_grant_revocations%rowtype;clean text:=nullif(btrim(why),'');
begin
 if not hotel_private.workforce_manager(c,p) or w=auth.uid() or r is null or r not in ('frontDesk','housekeeping','foodBeverageStaff','guestRelations') then raise exception 'scope_forbidden' using errcode='42501';end if;
 if w is null or d is null or req is null or clean is null or length(clean)>500 then raise exception 'invalid_revocation' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-grant-revoke:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.workforce_grant_revocations x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if prior.worker_id<>w or prior.department_id<>d or prior.role<>r or prior.actor_id<>auth.uid() or prior.reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;return w;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 if exists(select 1 from hotel_private.workforce_shifts s where s.company_id=c and s.property_id=p and s.worker_id=w and not s.cancelled and (s.ends_at>clock_timestamp() or (exists(select 1 from hotel_private.effective_workforce_attendance a where a.shift_id=s.id and a.kind='checkIn') and not exists(select 1 from hotel_private.effective_workforce_attendance a where a.shift_id=s.id and a.kind='checkOut'))))
 or exists(select 1 from hotel_private.cleaning_tasks t where t.company_id=c and t.property_id=p and t.status in ('assigned','inProgress') and (t.assignee_id=w or w=any(hotel_private.current_cleaning_roster(t.id)))) then raise exception 'resolve_active_work_first' using errcode='22023';end if;
 update public.hotel_department_grants g set revoked_at=clock_timestamp() where g.company_id=c and g.property_id=p and g.department_id=d and g.user_id=w and g.role=r and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now());
 if not found then raise exception 'grant_requires_review' using errcode='22023';end if;
 insert into hotel_private.workforce_grant_revocations(company_id,property_id,department_id,worker_id,role,request_id,actor_id,reason) values(c,p,d,w,r,req,auth.uid(),clean);
 -- Cancel unaccepted invitations for this exact role/email so stale codes cannot re-grant it.
 with cancelled as (update hotel_private.employee_invitations i set revoked_at=clock_timestamp() where i.company_id=c and i.property_id=p and i.department_id=d and i.assigned_role=r and i.accepted_at is null and i.revoked_at is null and i.recipient_email=(select lower(btrim(u.email)) from auth.users u where u.id=w) returning i.id)
 insert into hotel_private.security_events(company_id,property_id,actor_id,invitation_id,event_type) select c,p,auth.uid(),x.id,'invitation_revoked' from cancelled x;
 return w;
end $$;
revoke all on function hotel_private.workforce_access_catalog(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.workforce_access_catalog(uuid,uuid) to authenticated;
create function public.hotel_workforce_access_catalog(c uuid,p uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.workforce_access_catalog(c,p) $$;
revoke all on function public.hotel_workforce_access_catalog(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_workforce_access_catalog(uuid,uuid) to authenticated;
revoke all on function hotel_private.revoke_workforce_department_grant(uuid,uuid,uuid,uuid,text,uuid,text) from public,anon,authenticated;
grant execute on function hotel_private.revoke_workforce_department_grant(uuid,uuid,uuid,uuid,text,uuid,text) to authenticated;
create function public.hotel_revoke_workforce_department_grant(c uuid,p uuid,d uuid,w uuid,r text,req uuid,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.revoke_workforce_department_grant(c,p,d,w,r,req,why) $$;
revoke all on function public.hotel_revoke_workforce_department_grant(uuid,uuid,uuid,uuid,text,uuid,text) from public,anon,authenticated;
grant execute on function public.hotel_revoke_workforce_department_grant(uuid,uuid,uuid,uuid,text,uuid,text) to authenticated;
create function hotel_private.revoke_scoped_workforce_invite(c uuid,p uuid,inv uuid) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if not exists(select 1 from hotel_private.employee_invitations i where i.id=inv and i.company_id=c and i.property_id=p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 return hotel_private.revoke_staff_invite(inv);
end $$;
revoke all on function hotel_private.revoke_scoped_workforce_invite(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.revoke_scoped_workforce_invite(uuid,uuid,uuid) to authenticated;
create function public.hotel_revoke_scoped_workforce_invite(c uuid,p uuid,inv uuid) returns boolean language sql security invoker set search_path='' as $$ select hotel_private.revoke_scoped_workforce_invite(c,p,inv) $$;
revoke all on function public.hotel_revoke_scoped_workforce_invite(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_revoke_scoped_workforce_invite(uuid,uuid,uuid) to authenticated;
commit;

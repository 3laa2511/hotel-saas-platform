-- Immediate ordinary department reassignment within one property; no promotion to elevated roles.
begin;
create table hotel_private.workforce_staff_transfers(
 company_id uuid not null,property_id uuid not null,request_id uuid not null,worker_id uuid not null,actor_id uuid not null,
 source_department uuid not null,source_role text not null,source_started_at timestamptz not null,
 target_department uuid not null,target_role text not null,access_ends_at timestamptz,reason text not null check(length(btrim(reason)) between 1 and 500),
 occurred_at timestamptz not null default clock_timestamp(),primary key(company_id,property_id,request_id),
 foreign key(company_id,property_id,source_department,worker_id,source_role) references public.hotel_department_grants(company_id,property_id,department_id,user_id,role),
 foreign key(company_id,property_id,target_department,worker_id,target_role) references public.hotel_department_grants(company_id,property_id,department_id,user_id,role),
 check(worker_id<>actor_id),check(source_department<>target_department)
);
create index workforce_transfer_history on hotel_private.workforce_staff_transfers
 (company_id,property_id,occurred_at desc,request_id);
alter table hotel_private.workforce_staff_transfers enable row level security;
revoke all on hotel_private.workforce_staff_transfers from public,anon,authenticated;
create function hotel_private.transfer_workforce_staff(c uuid,p uuid,w uuid,src uuid,sr text,expected_start timestamptz,dst uuid,dr text,req uuid,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare prior hotel_private.workforce_staff_transfers%rowtype;old_grant public.hotel_department_grants%rowtype;new_grant public.hotel_department_grants%rowtype;clean text:=nullif(btrim(why),'');stamp timestamptz;affected integer;
begin
 if not hotel_private.workforce_manager(c,p) or w=auth.uid() or not coalesce(hotel_private.can_issue_staff_invite(auth.uid(),c,p,src,sr),false) or not coalesce(hotel_private.can_issue_staff_invite(auth.uid(),c,p,dst,dr),false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if w is null or src is null or dst is null or src=dst or req is null or expected_start is null or not isfinite(expected_start) or clean is null or length(clean)>500 then raise exception 'invalid_staff_transfer' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-transfer:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.workforce_staff_transfers x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if prior.worker_id<>w or prior.actor_id<>auth.uid() or prior.source_department<>src or prior.source_role<>sr or prior.source_started_at<>expected_start or prior.target_department<>dst or prior.target_role<>dr or prior.reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;return w;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 if not hotel_private.workforce_eligible(c,p,w) or not exists(select 1 from auth.users u where u.id=w and u.email_confirmed_at is not null) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select * into old_grant from public.hotel_department_grants g where g.company_id=c and g.property_id=p and g.department_id=src and g.user_id=w and g.role=sr for update;
 if not found or old_grant.revoked_at is not null or old_grant.starts_at<>expected_start or old_grant.starts_at>now() or (old_grant.ends_at is not null and old_grant.ends_at<=now()) then raise exception 'transfer_requires_review' using errcode='22023';end if;
 -- One active ordinary assignment only at this property; elevated or scheduled access is reviewed separately.
 if exists(select 1 from public.hotel_department_grants g where g.company_id=c and g.property_id=p and g.user_id=w and g.revoked_at is null and (g.ends_at is null or g.ends_at>now()) and (g.department_id<>src or g.role<>sr))
 or exists(select 1 from public.hotel_company_grants g where g.company_id=c and g.user_id=w and g.revoked_at is null and (g.ends_at is null or g.ends_at>now()))
 or exists(select 1 from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=w and g.revoked_at is null and (g.ends_at is null or g.ends_at>now()))
 or exists(select 1 from public.hotel_group_grants g join public.hotel_group_properties gp on gp.company_id=g.company_id and gp.group_id=g.group_id where g.company_id=c and gp.property_id=p and g.user_id=w and g.revoked_at is null and (g.ends_at is null or g.ends_at>now()))
 or exists(select 1 from public.hotel_limited_grants g where g.company_id=c and g.property_id=p and g.user_id=w and g.role in ('employee','maintenance') and g.revoked_at is null and (g.ends_at is null or g.ends_at>now())) then raise exception 'special_access_requires_review' using errcode='22023';end if;
 select * into new_grant from public.hotel_department_grants g where g.company_id=c and g.property_id=p and g.department_id=dst and g.user_id=w and g.role=dr for update;
 if found and (new_grant.revoked_at is null or not exists(select 1 from hotel_private.workforce_grant_revocations v where v.company_id=c and v.property_id=p and v.department_id=dst and v.worker_id=w and v.role=dr and v.occurred_at>=new_grant.revoked_at)) then raise exception 'transfer_requires_review' using errcode='22023';end if;
 -- Reuse the established shift/cleaning work guard and audit revocation; rollback all on failure.
 perform hotel_private.revoke_workforce_department_grant(c,p,src,w,sr,gen_random_uuid(),clean);
 stamp:=clock_timestamp();
 if old_grant.ends_at is not null and old_grant.ends_at<=stamp then raise exception 'transfer_requires_review' using errcode='22023';end if;
 -- Grants are evaluated at transaction time throughout the role, RLS and workforce
 -- resolvers. Keep wall time for the expiry guard and audit events only.
 insert into public.hotel_department_grants as g(company_id,property_id,department_id,user_id,role,starts_at,ends_at)
 values(c,p,dst,w,dr,transaction_timestamp(),old_grant.ends_at)
 on conflict(company_id,property_id,department_id,user_id,role) do update set revoked_at=null,starts_at=excluded.starts_at,ends_at=excluded.ends_at where g.revoked_at is not null;
 get diagnostics affected=row_count;
 if affected<>1 then raise exception 'transfer_requires_review' using errcode='22023';end if;
 -- Retire already-issued destination invitations; source invites are retired by revocation.
 with cancelled as (update hotel_private.employee_invitations i set revoked_at=stamp where i.company_id=c and i.property_id=p and i.department_id=dst and i.assigned_role=dr and i.accepted_at is null and i.revoked_at is null and i.recipient_email=(select lower(btrim(u.email)) from auth.users u where u.id=w) returning i.id)
 insert into hotel_private.security_events(company_id,property_id,actor_id,invitation_id,event_type) select c,p,auth.uid(),x.id,'invitation_revoked' from cancelled x;
 insert into hotel_private.workforce_staff_transfers(company_id,property_id,request_id,worker_id,actor_id,source_department,source_role,source_started_at,target_department,target_role,access_ends_at,reason,occurred_at) values(c,p,req,w,auth.uid(),src,sr,expected_start,dst,dr,old_grant.ends_at,clean,stamp);
 return w;
end $$;
revoke all on function hotel_private.transfer_workforce_staff(uuid,uuid,uuid,uuid,text,timestamptz,uuid,text,uuid,text) from public,anon,authenticated;
grant execute on function hotel_private.transfer_workforce_staff(uuid,uuid,uuid,uuid,text,timestamptz,uuid,text,uuid,text) to authenticated;
create function public.hotel_transfer_workforce_staff(c uuid,p uuid,w uuid,src uuid,sr text,expected_start timestamptz,dst uuid,dr text,req uuid,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.transfer_workforce_staff(c,p,w,src,sr,expected_start,dst,dr,req,why) $$;
revoke all on function public.hotel_transfer_workforce_staff(uuid,uuid,uuid,uuid,text,timestamptz,uuid,text,uuid,text) from public,anon,authenticated;
grant execute on function public.hotel_transfer_workforce_staff(uuid,uuid,uuid,uuid,text,timestamptz,uuid,text,uuid,text) to authenticated;
create or replace function hotel_private.workforce_access_catalog(c uuid,p uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare departments jsonb;invites jsonb;grants jsonb;transfers jsonb;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.name,x.id),'[]') into departments from (
 select d.id,d.name,d.code,r.role from public.hotel_departments d cross join (values('frontDesk'),('housekeeping'),('foodBeverageStaff'),('guestRelations')) r(role)
 where d.company_id=c and d.property_id=p and hotel_private.can_issue_staff_invite(auth.uid(),c,p,d.id,r.role) order by d.name,d.id limit 100) x;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.issued_at desc,x.id),'[]') into invites from (
 select i.id,i.department_id,i.recipient_email,i.assigned_role,i.issued_at,i.expires_at,case when i.accepted_at is not null then 'accepted' when i.revoked_at is not null then 'revoked' when i.expires_at<=now() then 'expired' else 'pending' end as status
 from hotel_private.employee_invitations i where i.company_id=c and i.property_id=p order by i.issued_at desc,i.id limit 100) x;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.user_id,x.department_id,x.role),'[]') into grants from (
 select g.user_id,g.department_id,g.role,l.display_name,g.revoked_at,g.starts_at,g.ends_at from public.hotel_department_grants g left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=g.user_id
 where g.company_id=c and g.property_id=p and g.role in ('frontDesk','housekeeping','foodBeverageStaff','guestRelations') and g.user_id<>auth.uid()
 and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) order by (g.revoked_at is not null),g.user_id,g.department_id,g.role limit 200) x;
 select coalesce(jsonb_agg(to_jsonb(t) order by t.occurred_at desc,t.request_id),'[]') into transfers from (select x.request_id,x.worker_id,x.source_department,x.source_role,x.target_department,x.target_role,x.actor_id,x.reason,x.occurred_at,x.access_ends_at,
 wl.display_name as worker_name,al.display_name as actor_name
 from hotel_private.workforce_staff_transfers x
 left join hotel_private.operational_staff_labels wl on wl.company_id=x.company_id and wl.property_id=x.property_id and wl.user_id=x.worker_id
 left join hotel_private.operational_staff_labels al on al.company_id=x.company_id and al.property_id=x.property_id and al.user_id=x.actor_id
 where x.company_id=c and x.property_id=p order by x.occurred_at desc,x.request_id limit 100) t;
 return jsonb_build_object('departments',departments,'invites',invites,'grants',grants,'transfers',transfers,
 'timeZone',(select pr.time_zone from public.hotel_properties pr where pr.company_id=c and pr.id=p));
end $$;
commit;

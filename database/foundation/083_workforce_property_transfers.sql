-- Same-company hotel reassignment, limited to a single ordinary department grant.
begin;
create table hotel_private.workforce_property_transfers(
 company_id uuid not null,source_property uuid not null,target_property uuid not null,request_id uuid not null,
 worker_id uuid not null,actor_id uuid not null,source_department uuid not null,source_role text not null,
 source_started_at timestamptz not null,target_department uuid not null,target_role text not null,
 access_ends_at timestamptz,reason text not null check(length(btrim(reason)) between 1 and 500),
 occurred_at timestamptz not null default clock_timestamp(),
 primary key(company_id,source_property,request_id),
 foreign key(company_id,source_property,source_department,worker_id,source_role) references public.hotel_department_grants(company_id,property_id,department_id,user_id,role),
 foreign key(company_id,target_property,target_department,worker_id,target_role) references public.hotel_department_grants(company_id,property_id,department_id,user_id,role),
 check(source_property<>target_property),check(worker_id<>actor_id)
);
create index workforce_property_transfer_destination on hotel_private.workforce_property_transfers(company_id,target_property,occurred_at desc);
alter table hotel_private.workforce_property_transfers enable row level security;
revoke all on hotel_private.workforce_property_transfers from public,anon,authenticated;

create function hotel_private.workforce_property_transfer_catalog(c uuid,p uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare destinations jsonb;history jsonb;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.property_name,x.property_id,x.department_name,x.department_id),'[]') into destinations from (
  select pr.id as property_id,pr.name as property_name,d.id as department_id,d.name as department_name,r.role
  from public.hotel_properties pr join public.hotel_departments d on d.company_id=pr.company_id and d.property_id=pr.id
  cross join (values('frontDesk'),('housekeeping'),('foodBeverageStaff'),('guestRelations')) r(role)
  where pr.company_id=c and pr.id<>p and hotel_private.workforce_manager(c,pr.id) and hotel_private.can_issue_staff_invite(auth.uid(),c,pr.id,d.id,r.role)
  order by pr.name,pr.id,d.name,d.id limit 200
 ) x;
 -- Full transfer evidence requires authority on both properties, even after transfer.
 select coalesce(jsonb_agg(to_jsonb(x) order by x.occurred_at desc,x.request_id),'[]') into history from (
  select t.request_id,t.worker_id,t.actor_id,t.source_property,t.target_property,t.source_department,t.source_role,t.target_department,t.target_role,t.reason,t.occurred_at,t.access_ends_at,
  sp.name as source_name,tp.name as target_name
  from hotel_private.workforce_property_transfers t join public.hotel_properties sp on sp.company_id=t.company_id and sp.id=t.source_property
  join public.hotel_properties tp on tp.company_id=t.company_id and tp.id=t.target_property
  where t.company_id=c and p in (t.source_property,t.target_property) and hotel_private.workforce_manager(c,t.source_property) and hotel_private.workforce_manager(c,t.target_property)
  order by t.occurred_at desc,t.request_id limit 100
 ) x;
 return jsonb_build_object('destinations',destinations,'history',history);
end $$;

create function hotel_private.transfer_workforce_property(c uuid,p uuid,w uuid,src uuid,sr text,expected_start timestamptz,dst_property uuid,dst uuid,dr text,req uuid,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare prior hotel_private.workforce_property_transfers%rowtype;old_grant public.hotel_department_grants%rowtype;new_grant public.hotel_department_grants%rowtype;clean text:=nullif(btrim(why),'');stamp timestamptz;affected integer;
begin
 if not hotel_private.workforce_manager(c,p) or not hotel_private.workforce_manager(c,dst_property) or w=auth.uid() or not coalesce(hotel_private.can_issue_staff_invite(auth.uid(),c,p,src,sr),false) or not coalesce(hotel_private.can_issue_staff_invite(auth.uid(),c,dst_property,dst,dr),false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if w is null or p=dst_property or src=dst or req is null or expected_start is null or not isfinite(expected_start) or clean is null or length(clean)>500 then raise exception 'invalid_property_transfer' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-property-transfer:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.workforce_property_transfers t where t.company_id=c and t.source_property=p and t.request_id=req;
 if found then
  if prior.worker_id<>w or prior.actor_id<>auth.uid() or prior.source_department<>src or prior.source_role<>sr or prior.source_started_at<>expected_start or prior.target_property<>dst_property or prior.target_department<>dst or prior.target_role<>dr or prior.reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return w;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 if not hotel_private.workforce_eligible(c,p,w) or not exists(select 1 from auth.users u where u.id=w and u.email_confirmed_at is not null) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select * into old_grant from public.hotel_department_grants g where g.company_id=c and g.property_id=p and g.department_id=src and g.user_id=w and g.role=sr for update;
 if not found or old_grant.revoked_at is not null or old_grant.starts_at<>expected_start or old_grant.starts_at>now() or (old_grant.ends_at is not null and old_grant.ends_at<=clock_timestamp()) then raise exception 'transfer_requires_review' using errcode='22023';end if;
 -- Reject multi-property, elevated or scheduled grants within the company; do not silently revoke unrelated work.
 if exists(select 1 from public.hotel_department_grants g where g.company_id=c and g.user_id=w and g.revoked_at is null and (g.ends_at is null or g.ends_at>now()) and (g.property_id<>p or g.department_id<>src or g.role<>sr))
 or exists(select 1 from public.hotel_company_grants g where g.company_id=c and g.user_id=w and g.revoked_at is null and (g.ends_at is null or g.ends_at>now()))
 or exists(select 1 from public.hotel_property_grants g where g.company_id=c and g.user_id=w and g.revoked_at is null and (g.ends_at is null or g.ends_at>now()))
 or exists(select 1 from public.hotel_group_grants g where g.company_id=c and g.user_id=w and g.revoked_at is null and (g.ends_at is null or g.ends_at>now()))
 or exists(select 1 from public.hotel_limited_grants g where g.company_id=c and g.user_id=w and g.role in ('employee','maintenance') and g.revoked_at is null and (g.ends_at is null or g.ends_at>now())) then raise exception 'special_access_requires_review' using errcode='22023';end if;
 -- Outstanding HR requests must be reconciled before losing the original employee scope.
 if exists(select 1 from hotel_private.workforce_time_off x where x.company_id=c and x.property_id=p and x.worker_id=w and (x.status='pending' or (x.status='approved' and x.ends_at>clock_timestamp())))
 or exists(select 1 from hotel_private.workforce_swaps x where x.company_id=c and x.property_id=p and w in (x.requester_id,x.peer_id) and x.status in ('pendingPeer','pendingManager'))
 or exists(select 1 from hotel_private.workforce_corrections x where x.company_id=c and x.property_id=p and x.worker_id=w and x.status='pending')
 or exists(select 1 from hotel_private.workforce_promotion_requests x where x.company_id=c and x.property_id=p and x.worker_id=w and x.status='pending') then raise exception 'resolve_pending_hr_first' using errcode='22023';end if;
 select * into new_grant from public.hotel_department_grants g where g.company_id=c and g.property_id=dst_property and g.department_id=dst and g.user_id=w and g.role=dr for update;
 if found and (new_grant.revoked_at is null or not exists(select 1 from hotel_private.workforce_grant_revocations v where v.company_id=c and v.property_id=dst_property and v.department_id=dst and v.worker_id=w and v.role=dr and v.occurred_at>=new_grant.revoked_at)) then raise exception 'transfer_requires_review' using errcode='22023';end if;
 -- Existing guard rejects future shifts, incomplete attendance, and active single/team cleaning.
 perform hotel_private.revoke_workforce_department_grant(c,p,src,w,sr,gen_random_uuid(),clean);
 stamp:=clock_timestamp();
 if old_grant.ends_at is not null and old_grant.ends_at<=stamp then raise exception 'transfer_requires_review' using errcode='22023';end if;
 insert into public.hotel_department_grants as g(company_id,property_id,department_id,user_id,role,starts_at,ends_at) values(c,dst_property,dst,w,dr,transaction_timestamp(),old_grant.ends_at)
 on conflict(company_id,property_id,department_id,user_id,role) do update set revoked_at=null,starts_at=excluded.starts_at,ends_at=excluded.ends_at where g.revoked_at is not null;
 get diagnostics affected=row_count;
 if affected<>1 then raise exception 'transfer_requires_review' using errcode='22023';end if;
 with cancelled as (update hotel_private.employee_invitations i set revoked_at=stamp where i.company_id=c and i.property_id in (p,dst_property) and i.accepted_at is null and i.revoked_at is null and i.recipient_email=(select lower(btrim(u.email)) from auth.users u where u.id=w) returning i.id,i.property_id)
 insert into hotel_private.security_events(company_id,property_id,actor_id,invitation_id,event_type) select c,x.property_id,auth.uid(),x.id,'invitation_revoked' from cancelled x;
 update hotel_private.push_devices d set active=false where d.company_id=c and d.property_id=p and d.user_id=w and d.hr_enabled;
 insert into hotel_private.workforce_property_transfers(company_id,source_property,target_property,request_id,worker_id,actor_id,source_department,source_role,source_started_at,target_department,target_role,access_ends_at,reason,occurred_at)
 values(c,p,dst_property,req,w,auth.uid(),src,sr,expected_start,dst,dr,old_grant.ends_at,clean,stamp);
 return w;
end $$;
revoke all on function hotel_private.workforce_property_transfer_catalog(uuid,uuid),hotel_private.transfer_workforce_property(uuid,uuid,uuid,uuid,text,timestamptz,uuid,uuid,text,uuid,text) from public,anon,authenticated;
grant execute on function hotel_private.workforce_property_transfer_catalog(uuid,uuid),hotel_private.transfer_workforce_property(uuid,uuid,uuid,uuid,text,timestamptz,uuid,uuid,text,uuid,text) to authenticated;
create function public.hotel_workforce_property_transfer_catalog(c uuid,p uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.workforce_property_transfer_catalog(c,p) $$;
create function public.hotel_transfer_workforce_property(c uuid,p uuid,w uuid,src uuid,sr text,expected_start timestamptz,dst_property uuid,dst uuid,dr text,req uuid,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.transfer_workforce_property(c,p,w,src,sr,expected_start,dst_property,dst,dr,req,why) $$;
revoke all on function public.hotel_workforce_property_transfer_catalog(uuid,uuid),public.hotel_transfer_workforce_property(uuid,uuid,uuid,uuid,text,timestamptz,uuid,uuid,text,uuid,text) from public,anon,authenticated;
grant execute on function public.hotel_workforce_property_transfer_catalog(uuid,uuid),public.hotel_transfer_workforce_property(uuid,uuid,uuid,uuid,text,timestamptz,uuid,uuid,text,uuid,text) to authenticated;
commit;

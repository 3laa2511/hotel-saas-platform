-- Live housekeeping/maintenance entry points and branch-scoped operator checks.
begin;

-- Separate pre-authentication grant discovery from actor-bound HR self-service.
-- login_targets must not call the scoped helper (branch_session itself uses login_targets).
create function hotel_private.workforce_grant_eligible(c uuid,p uuid,u uuid)
returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from public.hotel_companies co join public.hotel_properties pr on pr.company_id=co.id join public.hotel_memberships m on m.company_id=co.id where co.id=c and pr.id=p and co.active and pr.active and m.user_id=u and m.active)
 and (exists(select 1 from public.hotel_department_grants g join public.hotel_departments d on d.id=g.department_id and d.company_id=g.company_id and d.property_id=g.property_id where g.company_id=c and g.property_id=p and g.user_id=u and d.active and public.hotel_department_role_matches(d.code,g.role) and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
 or exists(select 1 from public.hotel_limited_grants g where g.company_id=c and g.property_id=p and g.user_id=u and g.subject_id=u and g.role in ('maintenance','employee') and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
 or exists(select 1 from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=u and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())))
$$;
revoke all on function hotel_private.workforce_grant_eligible(uuid,uuid,uuid) from public,anon,authenticated;
create or replace function hotel_private.login_targets(u uuid, branch text)
returns table(c uuid,p uuid) language sql stable security definer set search_path='' as $$
 select co.id,h.id from public.hotel_companies co join public.hotel_properties h on h.company_id=co.id
 join auth.users a on a.id=u and a.email_confirmed_at is not null
 where co.active and h.active and (branch is null or lower(h.code)=lower(branch)
  or lower(co.slug||'/'||h.code)=lower(branch)) and (
  (exists(select from public.hotel_memberships m where m.company_id=co.id and m.user_id=u and m.active)
   and (hotel_private.workforce_grant_eligible(co.id,h.id,u) or exists(
    select from public.hotel_property_grants g where g.company_id=co.id and g.property_id=h.id and g.user_id=u
    and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
   or exists(select from public.hotel_company_grants g where g.company_id=co.id and g.user_id=u
    and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))))
  or exists(select from hotel_private.employee_invitations i where i.company_id=co.id and i.property_id=h.id
    and i.recipient_email=lower(a.email) and i.expires_at>now() and i.accepted_at is null and i.revoked_at is null));
$$;
create or replace function hotel_private.workforce_eligible(c uuid,p uuid,u uuid)
returns boolean language sql stable security invoker set search_path='' as $$
 select hotel_private.workforce_grant_eligible(c,p,u)
 and (u is distinct from auth.uid() or hotel_private.branch_session(c,p,null))
$$;


create or replace function hotel_private.can_manage_readiness(c uuid,p uuid,inspect boolean)
returns boolean language sql stable security invoker set search_path='' as $$
 select hotel_private.branch_session(c,p,null)
 and exists(select 1 from public.hotel_companies co join public.hotel_properties pr on pr.company_id=co.id where co.id=c and pr.id=p and co.active and pr.active)
 and exists(select 1 from public.hotel_memberships m where m.company_id=c and m.user_id=auth.uid() and m.active)
 and (
 exists(select 1 from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=auth.uid() and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
 or exists(select 1 from public.hotel_department_grants g join public.hotel_departments d on d.company_id=g.company_id and d.property_id=g.property_id and d.id=g.department_id where g.company_id=c and g.property_id=p and g.user_id=auth.uid() and (g.role='housekeepingManager' or (not inspect and g.role='housekeeping')) and d.code='housekeeping' and d.active and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())))
$$;

create or replace function hotel_private.can_manage_maintenance(c uuid,p uuid,inventory boolean)
returns boolean language sql stable security invoker set search_path='' as $$
 select hotel_private.branch_session(c,p,null)
 and exists(select 1 from public.hotel_companies co join public.hotel_properties pr on pr.company_id=co.id where co.id=c and pr.id=p and co.active and pr.active)
 and exists(select 1 from public.hotel_memberships m where m.company_id=c and m.user_id=auth.uid() and m.active)
 and (exists(select 1 from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=auth.uid() and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
 or (not inventory and exists(select 1 from public.hotel_department_grants g join public.hotel_departments d on d.company_id=g.company_id and d.property_id=g.property_id and d.id=g.department_id
 where g.company_id=c and g.property_id=p and g.user_id=auth.uid() and g.role='maintenanceManager' and d.code='maintenance' and d.active and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))))
$$;

create or replace function hotel_private.is_maintenance_technician(c uuid,p uuid,u uuid)
returns boolean language sql stable security invoker set search_path='' as $$
 select hotel_private.branch_session(c,p,null) and exists(select 1 from public.hotel_companies co join public.hotel_properties pr on pr.company_id=co.id where co.id=c and pr.id=p and co.active and pr.active)
 and exists(select 1 from public.hotel_memberships m where m.company_id=c and m.user_id=u and m.active)
 and exists(select 1 from public.hotel_limited_grants g where g.company_id=c and g.property_id=p and g.user_id=u and g.subject_id=u and g.role='maintenance' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
$$;

create or replace function hotel_private.workforce_manager(c uuid,p uuid)
returns boolean language sql stable security invoker set search_path='' as $$
 select hotel_private.branch_session(c,p,null) and exists(select 1 from public.hotel_companies co join public.hotel_properties pr on pr.company_id=co.id join public.hotel_memberships m on m.company_id=co.id where co.id=c and pr.id=p and co.active and pr.active and m.user_id=auth.uid() and m.active)
 and (exists(select 1 from public.hotel_company_grants g where g.company_id=c and g.user_id=auth.uid() and g.role='hrManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
 or exists(select 1 from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=auth.uid() and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())))
$$;

create or replace function hotel_private.housekeeping_worklist(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare items jsonb; can_edit boolean; can_inspect boolean; room_count bigint;
begin
 can_edit:=hotel_private.can_manage_readiness(c,p,false);can_inspect:=hotel_private.can_manage_readiness(c,p,true);
 if not can_edit and not hotel_private.can_manage_stays(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select count(*) into room_count from hotel_private.rooms r where r.company_id=c and r.property_id=p;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.priority,x.room_code,x.room_id),'[]'::jsonb) into items from (
 select r.id as room_id,r.code as room_code,r.inventory_status,coalesce(v.state,'unknown') as state,coalesce(v.version,0) as version,v.changed_at,
 exists(select 1 from hotel_private.reservation_stays s where s.company_id=c and s.property_id=p and s.room_id=r.id and s.checked_out_at is null) as occupied,
 exists(select 1 from hotel_private.maintenance_tickets t where t.company_id=c and t.property_id=p and t.room_id=r.id and t.severity='urgent' and t.status<>'closed') as urgent_maintenance,
 case coalesce(v.state,'unknown') when 'dirty' then 0 when 'unknown' then 1 when 'cleaned' then 2 else 3 end as priority
 from hotel_private.rooms r left join hotel_private.room_readiness v on v.company_id=r.company_id and v.property_id=r.property_id and v.room_id=r.id
 where r.company_id=c and r.property_id=p order by priority,r.code,r.id limit 200) x;
 return jsonb_build_object('items',items,'canEdit',can_edit,'canInspect',can_inspect,'roomCount',room_count);
end $$;

create or replace function hotel_private.record_room_readiness(c uuid,p uuid,r uuid,req uuid,expected_version bigint,target text,why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); prior hotel_private.room_readiness_events%rowtype; old_state text; ver bigint; inventory text; cleaned text:=nullif(btrim(why),'');
begin
 if not hotel_private.can_manage_readiness(c,p,target in ('dirty','ready')) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if r is null or req is null or expected_version is null or expected_version<0 or target is null or target not in ('dirty','cleaned','ready') or cleaned is null or length(cleaned)>500 then raise exception 'invalid_readiness_action' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('room-readiness:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.room_readiness_events e where e.company_id=c and e.property_id=p and e.request_id=req;
 if found then
  if prior.room_id<>r or prior.actor_id<>actor or prior.previous_version<>expected_version or prior.next_state<>target or prior.reason<>cleaned then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return prior.id;
 end if;
 select v.inventory_status into inventory from hotel_private.rooms v where v.company_id=c and v.property_id=p and v.id=r for update;
 if not found then raise exception 'room_unavailable' using errcode='22023';end if;
 if target='cleaned' and not hotel_private.can_manage_readiness(c,p,true)
 and not exists(select 1 from hotel_private.cleaning_tasks t where t.company_id=c and t.property_id=p and t.room_id=r and t.status='inProgress' and t.assignee_id=actor)
 then raise exception 'assigned_cleaner_must_complete_task' using errcode='42501'; end if;
 if exists(select 1 from hotel_private.reservation_stays s where s.company_id=c and s.property_id=p and s.room_id=r and s.checked_out_at is null) then raise exception 'room_occupied' using errcode='22023';end if;
 select v.state,v.version into old_state,ver from hotel_private.room_readiness v where v.company_id=c and v.property_id=p and v.room_id=r;
 old_state:=coalesce(old_state,'unknown');ver:=coalesce(ver,0);
 if ver<>expected_version then raise exception 'readiness_changed' using errcode='22023';end if;
 if not ((target='dirty' and old_state in ('unknown','cleaned','ready')) or (target='cleaned' and old_state in ('unknown','dirty')) or (target='ready' and old_state='cleaned' and inventory='active')) then raise exception 'invalid_readiness_transition' using errcode='22023';end if;
 return hotel_private.write_room_readiness(c,p,r,actor,req,null,target,cleaned);
end $$;

-- All readiness writes, including inspection through task or team paths, meet the same gate.
create function hotel_private.guard_readiness_urgent_maintenance() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.next_state='ready' then
  perform 1 from hotel_private.rooms r where r.company_id=new.company_id and r.property_id=new.property_id and r.id=new.room_id for update;
  if exists(select 1 from hotel_private.maintenance_tickets t where t.company_id=new.company_id and t.property_id=new.property_id and t.room_id=new.room_id and t.severity='urgent' and t.status<>'closed') then
   raise exception 'urgent_maintenance_review_required' using errcode='22023';
  end if;
 end if;
 return new;
end $$;
revoke all on function hotel_private.guard_readiness_urgent_maintenance() from public,anon,authenticated;
create trigger guard_readiness_urgent_maintenance before insert on hotel_private.room_readiness_events
 for each row execute function hotel_private.guard_readiness_urgent_maintenance();
-- UI capability discovery does not grant rights. Existing RPC checks remain authoritative.
create function hotel_private.operations_capabilities(c uuid,p uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not hotel_private.branch_session(c,p,null) or not exists(
  select 1 from public.hotel_memberships m join public.hotel_companies co on co.id=m.company_id
  join public.hotel_properties pr on pr.company_id=co.id
  where m.company_id=c and pr.id=p and m.user_id=auth.uid() and m.active and co.active and pr.active
 ) then raise insufficient_privilege; end if;
 return jsonb_build_object(
 'companyId',c,'propertyId',p,
 'cleaning',hotel_private.can_manage_readiness(c,p,false),
 'cleaningManager',hotel_private.can_manage_readiness(c,p,true),
 'maintenanceManager',hotel_private.can_manage_maintenance(c,p,false),
 'technician',hotel_private.is_maintenance_technician(c,p,auth.uid()),
 'frontDesk',hotel_private.can_manage_stays(c,p),
 'workforceManager',hotel_private.workforce_manager(c,p),
 'workforceSelf',hotel_private.workforce_eligible(c,p,auth.uid()));
end $$;
create function public.hotel_operations_capabilities(c uuid,p uuid) returns jsonb
language sql stable security invoker set search_path='' as $$
 select hotel_private.operations_capabilities(c,p)
$$;
revoke all on function hotel_private.operations_capabilities(uuid,uuid),public.hotel_operations_capabilities(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.operations_capabilities(uuid,uuid),public.hotel_operations_capabilities(uuid,uuid) to authenticated;
commit;

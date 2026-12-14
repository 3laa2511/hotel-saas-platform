-- B1.4b: housekeeping readiness, inspection and transactional checkout turnover.
begin;
create table hotel_private.room_readiness(
 company_id uuid not null,property_id uuid not null,room_id uuid not null,
 state text not null check(state in ('dirty','cleaned','ready')),
 version bigint not null check(version>0),
 changed_at timestamptz not null default clock_timestamp(),changed_by uuid not null,
 primary key(company_id,property_id,room_id),
 foreign key(company_id,property_id,room_id) references hotel_private.rooms(company_id,property_id,id)
);
create table hotel_private.room_readiness_events(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,room_id uuid not null,
 request_id uuid,stay_id uuid references hotel_private.reservation_stays(reservation_id),
 actor_id uuid not null,previous_state text not null check(previous_state in ('unknown','dirty','cleaned','ready')),
 next_state text not null check(next_state in ('dirty','cleaned','ready')),
 previous_version bigint not null check(previous_version>=0),next_version bigint not null check(next_version=previous_version+1),
 reason text not null check(length(btrim(reason)) between 1 and 500),occurred_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,request_id),unique(stay_id),
 unique(company_id,property_id,room_id,next_version),
 foreign key(company_id,property_id,room_id) references hotel_private.rooms(company_id,property_id,id),
 check((request_id is null)=(stay_id is not null))
);
alter table hotel_private.room_readiness enable row level security;
alter table hotel_private.room_readiness_events enable row level security;
revoke all on hotel_private.room_readiness,hotel_private.room_readiness_events from public,anon,authenticated;

create function hotel_private.can_manage_readiness(c uuid,p uuid,inspect boolean)
returns boolean language sql stable security invoker set search_path='' as $$
 select hotel_private.current_session_exists()
 and exists(select 1 from public.hotel_companies co join public.hotel_properties pr on pr.company_id=co.id where co.id=c and pr.id=p and co.active and pr.active)
 and exists(select 1 from public.hotel_memberships m where m.company_id=c and m.user_id=auth.uid() and m.active)
 and (
 exists(select 1 from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=auth.uid() and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
 or exists(select 1 from public.hotel_department_grants g join public.hotel_departments d on d.company_id=g.company_id and d.property_id=g.property_id and d.id=g.department_id where g.company_id=c and g.property_id=p and g.user_id=auth.uid() and (g.role='housekeepingManager' or (not inspect and g.role='housekeeping')) and d.code='housekeeping' and d.active and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())))
$$;
revoke all on function hotel_private.can_manage_readiness(uuid,uuid,boolean) from public,anon,authenticated;

-- Only called by trusted RPCs/triggers after acquiring the physical room lock.
create function hotel_private.write_room_readiness(c uuid,p uuid,r uuid,actor uuid,req uuid,stay uuid,target text,why text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare before_state text; ver bigint; event_id uuid;
begin
 select v.state,v.version into before_state,ver from hotel_private.room_readiness v where v.company_id=c and v.property_id=p and v.room_id=r;
 before_state:=coalesce(before_state,'unknown');ver:=coalesce(ver,0);
 insert into hotel_private.room_readiness as v(company_id,property_id,room_id,state,version,changed_by)
 values(c,p,r,target,ver+1,actor)
 on conflict(company_id,property_id,room_id) do update set state=excluded.state,version=excluded.version,changed_at=clock_timestamp(),changed_by=excluded.changed_by;
 insert into hotel_private.room_readiness_events(company_id,property_id,room_id,request_id,stay_id,actor_id,previous_state,next_state,previous_version,next_version,reason)
 values(c,p,r,req,stay,actor,before_state,target,ver,ver+1,why) returning id into event_id;
 return event_id;
end $$;
revoke all on function hotel_private.write_room_readiness(uuid,uuid,uuid,uuid,uuid,uuid,text,text) from public,anon,authenticated;

create function hotel_private.record_room_readiness(c uuid,p uuid,r uuid,req uuid,expected_version bigint,target text,why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); prior hotel_private.room_readiness_events%rowtype; old_state text; ver bigint; inventory text; cleaned text:=nullif(btrim(why),'');
begin
 if not hotel_private.can_manage_readiness(c,p,target='ready') then raise exception 'scope_forbidden' using errcode='42501';end if;
 if r is null or req is null or expected_version is null or expected_version<0 or target is null or target not in ('dirty','cleaned','ready') or cleaned is null or length(cleaned)>500 then raise exception 'invalid_readiness_action' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('room-readiness:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.room_readiness_events e where e.company_id=c and e.property_id=p and e.request_id=req;
 if found then
  if prior.room_id<>r or prior.actor_id<>actor or prior.previous_version<>expected_version or prior.next_state<>target or prior.reason<>cleaned then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return prior.id;
 end if;
 select v.inventory_status into inventory from hotel_private.rooms v where v.company_id=c and v.property_id=p and v.id=r for update;
 if not found then raise exception 'room_unavailable' using errcode='22023';end if;
 if exists(select 1 from hotel_private.reservation_stays s where s.company_id=c and s.property_id=p and s.room_id=r and s.checked_out_at is null) then raise exception 'room_occupied' using errcode='22023';end if;
 select v.state,v.version into old_state,ver from hotel_private.room_readiness v where v.company_id=c and v.property_id=p and v.room_id=r;
 old_state:=coalesce(old_state,'unknown');ver:=coalesce(ver,0);
 if ver<>expected_version then raise exception 'readiness_changed' using errcode='22023';end if;
 if not ((target='dirty' and old_state in ('unknown','cleaned','ready')) or (target='cleaned' and old_state in ('unknown','dirty')) or (target='ready' and old_state='cleaned' and inventory='active')) then raise exception 'invalid_readiness_transition' using errcode='22023';end if;
 return hotel_private.write_room_readiness(c,p,r,actor,req,null,target,cleaned);
end $$;

-- The existing stay RPC holds this same room lock. Enforce readiness at the database boundary.
create function hotel_private.require_ready_room()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 perform 1 from hotel_private.rooms r where r.company_id=new.company_id and r.property_id=new.property_id and r.id=new.room_id for update;
 if not exists(select 1 from hotel_private.room_readiness v where v.company_id=new.company_id and v.property_id=new.property_id and v.room_id=new.room_id and v.state='ready') then raise exception 'room_not_ready' using errcode='22023';end if;
 return new;
end $$;
revoke all on function hotel_private.require_ready_room() from public,anon,authenticated;
create trigger require_ready_room before insert on hotel_private.reservation_stays for each row execute function hotel_private.require_ready_room();
create function hotel_private.dirty_room_on_checkout()
returns trigger language plpgsql security definer set search_path='' as $$
begin
 if old.checked_out_at is null and new.checked_out_at is not null then
  perform 1 from hotel_private.rooms r where r.company_id=new.company_id and r.property_id=new.property_id and r.id=new.room_id for update;
  perform hotel_private.write_room_readiness(new.company_id,new.property_id,new.room_id,new.checked_out_by,null,new.reservation_id,'dirty','Automatic checkout turnover');
 end if;
 return new;
end $$;
revoke all on function hotel_private.dirty_room_on_checkout() from public,anon,authenticated;
create trigger dirty_room_on_checkout after update of checked_out_at on hotel_private.reservation_stays for each row execute function hotel_private.dirty_room_on_checkout();

create function hotel_private.housekeeping_worklist(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare items jsonb; can_edit boolean; can_inspect boolean; room_count bigint;
begin
 can_edit:=hotel_private.can_manage_readiness(c,p,false);can_inspect:=hotel_private.can_manage_readiness(c,p,true);
 if not can_edit and not hotel_private.can_manage_stays(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select count(*) into room_count from hotel_private.rooms r where r.company_id=c and r.property_id=p;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.priority,x.room_code,x.room_id),'[]'::jsonb) into items from (
 select r.id as room_id,r.code as room_code,r.inventory_status,coalesce(v.state,'unknown') as state,coalesce(v.version,0) as version,v.changed_at,
 exists(select 1 from hotel_private.reservation_stays s where s.company_id=c and s.property_id=p and s.room_id=r.id and s.checked_out_at is null) as occupied,
 case coalesce(v.state,'unknown') when 'dirty' then 0 when 'unknown' then 1 when 'cleaned' then 2 else 3 end as priority
 from hotel_private.rooms r left join hotel_private.room_readiness v on v.company_id=r.company_id and v.property_id=r.property_id and v.room_id=r.id
 where r.company_id=c and r.property_id=p order by priority,r.code,r.id limit 200) x;
 return jsonb_build_object('items',items,'canEdit',can_edit,'canInspect',can_inspect,'roomCount',room_count);
end $$;
revoke all on function hotel_private.record_room_readiness(uuid,uuid,uuid,uuid,bigint,text,text),hotel_private.housekeeping_worklist(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.record_room_readiness(uuid,uuid,uuid,uuid,bigint,text,text),hotel_private.housekeeping_worklist(uuid,uuid) to authenticated;
create function public.hotel_record_room_readiness(c uuid,p uuid,r uuid,req uuid,expected_version bigint,target text,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.record_room_readiness(c,p,r,req,expected_version,target,why) $$;
create function public.hotel_housekeeping_worklist(c uuid,p uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.housekeeping_worklist(c,p) $$;
revoke all on function public.hotel_record_room_readiness(uuid,uuid,uuid,uuid,bigint,text,text),public.hotel_housekeeping_worklist(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_record_room_readiness(uuid,uuid,uuid,uuid,bigint,text,text),public.hotel_housekeeping_worklist(uuid,uuid) to authenticated;
commit;

-- PI-07 single-line operational workflow candidate; install after ledger candidate.
-- Required adapter: pi07_authorized(company, actor, location, department, action) -> boolean.
-- Must enforce current signed session, active membership and delegated scope; central access explicit.
-- Required adapter: pi07_issuable(company,item,lot) -> boolean (expiry/quarantine policy).
begin;
create table hotel_private.pi07_requests (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null references public.hotel_companies(id),
 request_key uuid not null,
 kind text not null check(kind in ('issue','transfer','count','waste','reserve')),
 location_id uuid not null, destination_id uuid, item_id uuid not null, lot_key text not null,
 department_id uuid, quantity numeric(18,6) not null check(quantity>=0),
 snapshot numeric, reason text not null check(length(btrim(reason)) between 1 and 500),
 created_by uuid not null, created_at timestamptz not null default clock_timestamp(),
 status text not null default 'pending' check(status in ('pending','approved','rejected','in_transit','posted','released')),
 reviewed_by uuid, reviewed_at timestamptz, review_reason text,
 unique(company_id,request_key), unique(company_id,id),
 foreign key(company_id,created_by) references public.hotel_memberships(company_id,user_id),
 foreign key(company_id,reviewed_by) references public.hotel_memberships(company_id,user_id),
 check(created_by<>reviewed_by),
 check((kind='transfer')=(destination_id is not null)),
 check(destination_id is distinct from location_id),
 check((kind='count')=(snapshot is not null)),
 check(kind='count' or quantity>0),
 check(kind<>'issue' or department_id is not null)
);
create table hotel_private.pi07_actions (
 company_id uuid not null, request_id uuid not null, action_key uuid not null,
 action text not null, actor uuid not null, reason text not null,
 status_after text not null, event_id uuid, at timestamptz not null default clock_timestamp(),
 primary key(company_id,action_key),
 foreign key(company_id,request_id) references hotel_private.pi07_requests(company_id,id),
 foreign key(company_id,actor) references public.hotel_memberships(company_id,user_id),
 foreign key(company_id,event_id) references hotel_private.pi07_events(company_id,id)
);
alter table hotel_private.pi07_requests enable row level security;
alter table hotel_private.pi07_actions enable row level security;
revoke all on hotel_private.pi07_requests,hotel_private.pi07_actions from public,anon,authenticated,service_role;
create trigger pi07_action_immutable before update or delete or truncate on hotel_private.pi07_actions
 for each statement execute function hotel_private.pi07_immutable();

create function hotel_private.pi07_leg(loc uuid,it uuid,lot text,oh numeric,rs numeric,tr numeric)
returns jsonb language sql immutable set search_path='' as $$
 select jsonb_build_object('location_id',loc,'item_id',it,'lot_key',lot,'on_hand',oh,'reserved',rs,'transit',tr)
$$;
revoke all on function hotel_private.pi07_leg(uuid,uuid,text,numeric,numeric,numeric) from public,anon,authenticated,service_role;

create function hotel_private.pi07_submit(c uuid,a uuid,key uuid,k text,loc uuid,dest uuid,it uuid,lot text,dept uuid,q numeric,why text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare r hotel_private.pi07_requests%rowtype; snap numeric; rid uuid;
begin
 if c is null or a is null or key is null or loc is null or it is null or lot is null or
    k is null or k not in ('issue','transfer','count','waste','reserve') or q is null or
    q<0 or q>=1000000000000 or scale(q)>6 or (k<>'count' and q=0) or
    why is null or length(btrim(why)) not between 1 and 500 or
    ((k='transfer')<>(dest is not null)) or (dest=loc) or (k='issue' and dept is null) then
  raise exception 'invalid_stock_request' using errcode='22023';
 end if;
 if hotel_private.pi07_authorized(c,a,loc,dept,'submit') is distinct from true
 or hotel_private.pi07_master_allows(c,loc,it,lot) is distinct from true
 or (dest is not null and (hotel_private.pi07_authorized(c,a,dest,null,'transfer_request') is distinct from true
 or hotel_private.pi07_master_allows(c,dest,it,lot) is distinct from true)) then
  raise exception 'scope_forbidden' using errcode='42501';
 end if;
 if current_setting('transaction_isolation') <> 'read committed' then
  raise exception 'pi07_requires_read_committed' using errcode='25000';
 end if;
 perform pg_advisory_xact_lock(hashtextextended('pi07:'||c::text,0));
 select * into r from hotel_private.pi07_requests where company_id=c and request_key=key;
 if found then
  if row(r.created_by,r.kind,r.location_id,r.destination_id,r.item_id,r.lot_key,r.department_id,r.quantity,r.reason)
  is distinct from row(a,k,loc,dest,it,lot,dept,q,btrim(why)) then
   raise exception 'request_replay_conflict' using errcode='23505';
  end if;
  return r.id;
 end if;
 if k='count' then
  select coalesce(sum(on_hand),0) into snap from hotel_private.pi07_legs
  where company_id=c and location_id=loc and item_id=it and lot_key=lot;
 end if;
 insert into hotel_private.pi07_requests(company_id,request_key,kind,location_id,destination_id,item_id,lot_key,
 department_id,quantity,snapshot,reason,created_by)
 values(c,key,k,loc,dest,it,lot,dept,q,snap,btrim(why),a) returning id into rid;
 return rid;
end $$;
revoke all on function hotel_private.pi07_submit(uuid,uuid,uuid,text,uuid,uuid,uuid,text,uuid,numeric,text) from public,anon,authenticated,service_role;

create function hotel_private.pi07_transition(c uuid,a uuid,rid uuid,key uuid,op text,why text)
returns text language plpgsql security invoker set search_path='' as $$
declare r hotel_private.pi07_requests%rowtype; prev hotel_private.pi07_actions%rowtype;
 next_status text; eid uuid; legs jsonb; movement text; current_qty numeric; delta numeric;
begin
 if c is null or a is null or rid is null or key is null or op is null or
 op not in ('approve','reject','post','dispatch','receive','release') or why is null
 or length(btrim(why)) not between 1 and 500 then raise exception 'invalid_action' using errcode='22023'; end if;
 if current_setting('transaction_isolation') <> 'read committed' then
  raise exception 'pi07_requires_read_committed' using errcode='25000';
 end if;
 perform pg_advisory_xact_lock(hashtextextended('pi07:'||c::text,0));
 select * into r from hotel_private.pi07_requests where company_id=c and id=rid for update;
 if not found or hotel_private.pi07_authorized(c,a,r.location_id,r.department_id,op) is distinct from true
 or (r.destination_id is not null and hotel_private.pi07_authorized(c,a,r.destination_id,null,op) is distinct from true) then
  raise exception 'scope_forbidden' using errcode='42501';
 end if;
 select * into prev from hotel_private.pi07_actions where company_id=c and action_key=key;
 if found then
  if row(prev.request_id,prev.actor,prev.action,prev.reason) is distinct from row(rid,a,op,btrim(why)) then
   raise exception 'action_replay_conflict' using errcode='23505';
  end if;
  return prev.status_after;
 end if;
 if op in ('approve','reject') and r.status='pending' then
  if r.created_by=a then raise exception 'self_review_forbidden' using errcode='42501'; end if;
  next_status:=case when op='approve' then 'approved' else 'rejected' end;
  update hotel_private.pi07_requests set reviewed_by=a,reviewed_at=clock_timestamp(),review_reason=btrim(why)
  where company_id=c and id=rid;
 elsif op='dispatch' and r.kind='transfer' and r.status='approved' then
  if hotel_private.pi07_issuable(c,r.item_id,r.lot_key) is distinct from true then
   raise exception 'lot_not_issuable' using errcode='23514'; end if;
  movement:='dispatch'; next_status:='in_transit';
  legs:=jsonb_build_array(hotel_private.pi07_leg(r.location_id,r.item_id,r.lot_key,-r.quantity,0,r.quantity));
 elsif op='receive' and r.kind='transfer' and r.status='in_transit' then
  movement:='receive'; next_status:='posted';
  legs:=jsonb_build_array(hotel_private.pi07_leg(r.location_id,r.item_id,r.lot_key,0,0,-r.quantity),
  hotel_private.pi07_leg(r.destination_id,r.item_id,r.lot_key,r.quantity,0,0));
 elsif op='post' and r.status='approved' and r.kind<>'transfer' then
  movement:=r.kind; next_status:='posted';
  if r.kind in ('issue','reserve') and hotel_private.pi07_issuable(c,r.item_id,r.lot_key) is distinct from true then
   raise exception 'lot_not_issuable' using errcode='23514'; end if;
  if r.kind='count' then
   select coalesce(sum(on_hand),0) into current_qty from hotel_private.pi07_legs where company_id=c
   and location_id=r.location_id and item_id=r.item_id and lot_key=r.lot_key;
   -- Reject stale observations after a physical movement even if net balance returned to original.
   if current_qty<>r.snapshot or exists(select 1 from hotel_private.pi07_legs l join hotel_private.pi07_events e
    on e.company_id=l.company_id and e.id=l.event_id where l.company_id=c and l.location_id=r.location_id
    and l.item_id=r.item_id and l.lot_key=r.lot_key and l.on_hand<>0 and e.occurred_at>=r.created_at) then
    raise exception 'stale_count_recount_required' using errcode='23514'; end if;
   delta:=r.quantity-r.snapshot;
   if delta<>0 then legs:=jsonb_build_array(hotel_private.pi07_leg(r.location_id,r.item_id,r.lot_key,delta,0,0)); end if;
  elsif r.kind='reserve' then
   legs:=jsonb_build_array(hotel_private.pi07_leg(r.location_id,r.item_id,r.lot_key,0,r.quantity,0));
  else
   legs:=jsonb_build_array(hotel_private.pi07_leg(r.location_id,r.item_id,r.lot_key,-r.quantity,0,0));
  end if;
 elsif op='release' and r.kind='reserve' and r.status='posted' then
  movement:='release'; next_status:='released';
  legs:=jsonb_build_array(hotel_private.pi07_leg(r.location_id,r.item_id,r.lot_key,0,-r.quantity,0));
 else raise exception 'invalid_transition' using errcode='23514';
 end if;
 if legs is not null then eid:=hotel_private.pi07_post(c,movement,key,a,why,legs,r.reviewed_by); end if;
 update hotel_private.pi07_requests set status=next_status where company_id=c and id=rid;
 insert into hotel_private.pi07_actions(company_id,request_id,action_key,action,actor,reason,status_after,event_id)
 values(c,rid,key,op,a,btrim(why),next_status,eid);
 return next_status;
end $$;
revoke all on function hotel_private.pi07_transition(uuid,uuid,uuid,uuid,text,text) from public,anon,authenticated,service_role;
commit;

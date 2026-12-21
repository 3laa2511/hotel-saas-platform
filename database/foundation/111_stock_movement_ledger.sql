-- Integrated movement slice from pinned PI-07 commit decefae029fff2842cadebae1a89844f3c2b48a1.
-- Canonical PI-05 master and 110 branch scope required. No supplier receipt/return adapter is exposed yet.
-- One physical ledger. Counts create initial balances only after independent review.
begin;

-- PI-05 provides identity/lot/scope adapters. PI-07 adds operation-specific approval authority.

create function hotel_private.pi07_can_act(c uuid,a uuid,l uuid,d uuid,op text) returns boolean
language sql stable security invoker set search_path='' as $$
 select hotel_private.pi07_authorized(c,a,l,d,op) and (
 op not in ('approve','reject','reverse') or hotel_private.supplier_governor(c)
 or exists(select 1 from hotel_private.stock_locations loc
 join hotel_private.stock_warehouses w on w.company_id=loc.company_id and w.id=loc.warehouse_id
 join public.hotel_property_grants g on g.company_id=w.company_id and g.property_id=w.property_id
 where loc.company_id=c and loc.id=l and g.user_id=a and g.role='propertyManager'
 and g.starts_at<=now() and g.revoked_at is null and (g.ends_at is null or g.ends_at>clock_timestamp()))
 )
$$;
revoke all on function hotel_private.pi07_can_act(uuid,uuid,uuid,uuid,text) from public,anon,authenticated,service_role;

-- Requires PI-05 canonical tables and PI-07 master adapter.

create table hotel_private.pi07_events (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null references public.hotel_companies(id),
 source_kind text not null check (source_kind in ('receipt','supplier_return','issue','dispatch','receive','count','waste','reserve','release','department_return','consumption','reversal')),
 source_id uuid not null,
 actor uuid not null,
 approved_by uuid not null,
 entered_unit uuid, factor_snapshot numeric,
 reason text not null check(length(btrim(reason)) between 1 and 500),
 payload jsonb not null,
 reverses uuid,
 occurred_at timestamptz not null default clock_timestamp(),
 unique(company_id,id), unique(company_id,source_kind,source_id),
 unique(company_id,reverses),
 foreign key(company_id,actor) references public.hotel_memberships(company_id,user_id),
 foreign key(company_id,approved_by) references public.hotel_memberships(company_id,user_id),
 foreign key(company_id,reverses) references hotel_private.pi07_events(company_id,id),
 check((source_kind='reversal')=(reverses is not null))
);
-- PI-05 no longer defines a competing ledger. This is the only physical quantity journal.
create table hotel_private.stock_ledger (
 company_id uuid not null, id uuid not null default gen_random_uuid(), item_id uuid not null, location_id uuid not null, lot_id uuid,
 source_module text not null check(source_module in ('PI-06','PI-07','POS')),
 source_id uuid not null, line_no integer not null check(line_no>0), leg_no integer not null check(leg_no>0),
 state text not null check(state in ('available','reserved','quarantined','damaged','in_transit')),
 delta numeric(18,6) not null check(delta<>0 and abs(delta)<1000000000000),
 entered_quantity numeric(18,6) not null check(entered_quantity>0 and entered_quantity<1000000000000),
 unit_id uuid not null, factor_snapshot numeric(18,6) not null check(factor_snapshot>0 and factor_snapshot<1000000000000),
 approved_by uuid not null, actor_id uuid not null, recorded_at timestamptz not null default clock_timestamp(),
 pi07_event_id uuid not null,
 primary key(company_id,id), unique(company_id,source_module,source_id,line_no,leg_no),
 foreign key(company_id,item_id) references hotel_private.stock_items(company_id,id),
 foreign key(company_id,location_id) references hotel_private.stock_locations(company_id,id),
 foreign key(company_id,item_id,lot_id) references hotel_private.stock_lots(company_id,item_id,id),
 foreign key(company_id,item_id,unit_id) references hotel_private.stock_item_units(company_id,item_id,unit_id),
 foreign key(company_id,approved_by) references public.hotel_memberships(company_id,user_id),
 foreign key(company_id,actor_id) references public.hotel_memberships(company_id,user_id),
 foreign key(company_id,pi07_event_id) references hotel_private.pi07_events(company_id,id),
 check(abs(delta)=entered_quantity*factor_snapshot)
);
create index stock_ledger_position on hotel_private.stock_ledger(company_id,location_id,item_id,lot_id,state);
alter table hotel_private.stock_ledger enable row level security;
revoke all on hotel_private.stock_ledger from public,anon,authenticated,service_role;
create index pi07_event_legs_lookup on hotel_private.stock_ledger(company_id,pi07_event_id);
alter table hotel_private.pi07_events enable row level security;
revoke all on hotel_private.pi07_events from public,anon,authenticated,service_role;
create view hotel_private.pi07_legs with (security_invoker=true) as
 select l.company_id,l.pi07_event_id as event_id,l.location_id,l.item_id,coalesce(lot.code,'') as lot_key,
 coalesce(sum(delta) filter(where state in ('available','reserved')),0) as on_hand,
 coalesce(sum(delta) filter(where state='reserved'),0) as reserved,
 coalesce(sum(delta) filter(where state='in_transit'),0) as transit
 from hotel_private.stock_ledger l left join hotel_private.stock_lots lot on lot.company_id=l.company_id and lot.item_id=l.item_id and lot.id=l.lot_id
 group by l.company_id,l.pi07_event_id,l.location_id,l.item_id,lot.code;
revoke all on hotel_private.pi07_legs from public,anon,authenticated,service_role;
create view hotel_private.stock_balances with (security_invoker=true) as
 select company_id,location_id,item_id,lot_id,
 coalesce(sum(delta) filter(where state='available'),0) available,
 coalesce(sum(delta) filter(where state='reserved'),0) reserved,
 coalesce(sum(delta) filter(where state='quarantined'),0) quarantined,
 coalesce(sum(delta) filter(where state='damaged'),0) damaged,
 coalesce(sum(delta) filter(where state='in_transit'),0) in_transit
 from hotel_private.stock_ledger group by company_id,location_id,item_id,lot_id;
revoke all on hotel_private.stock_balances from public,anon,authenticated,service_role;

create function hotel_private.pi07_immutable() returns trigger
language plpgsql set search_path='' as $$
begin raise exception 'immutable_stock_ledger' using errcode='55000'; end $$;
revoke all on function hotel_private.pi07_immutable() from public,anon,authenticated,service_role;
create trigger pi07_event_immutable before update or delete or truncate on hotel_private.pi07_events
 for each statement execute function hotel_private.pi07_immutable();
create trigger pi07_leg_immutable before update or delete or truncate on hotel_private.stock_ledger
 for each statement execute function hotel_private.pi07_immutable();

create view hotel_private.pi07_balances with (security_invoker=true) as
 select company_id,location_id,item_id,lot_key,sum(on_hand) as on_hand,sum(reserved) as reserved,
 sum(on_hand)-sum(reserved) as available,sum(transit) as in_transit
 from hotel_private.pi07_legs group by company_id,location_id,item_id,lot_key;
revoke all on hotel_private.pi07_balances from public,anon,authenticated,service_role;

-- All writers MUST call this private primitive in the same transaction as their approved source.
-- No authenticated grant, no public RPC. Serialize by company for correctness at MVP scale.
create function hotel_private.pi07_post(c uuid,k text,src uuid,a uuid,why text,legs jsonb,approver uuid,undo uuid default null,entered_unit uuid default null,factor_snapshot numeric default null)
returns uuid language plpgsql security invoker set search_path='' as $$
declare
 prior hotel_private.pi07_events%rowtype;
 x record; eid uuid; normalized jsonb;
 oh numeric; rs numeric; tr numeric; y record; base_unit uuid; lot_uuid uuid; f numeric; u uuid; entered numeric; legno integer:=0;
begin
 if c is null or src is null or a is null or approver is null or k is null or why is null or
    length(btrim(why)) not between 1 and 500 or
    jsonb_typeof(legs) is distinct from 'array' or ((entered_unit is null)<>(factor_snapshot is null)) then
  raise exception 'invalid_movement' using errcode='22023';
 end if;
 if jsonb_array_length(legs) not between 1 and 100 then
  raise exception 'invalid_legs' using errcode='22023';
 end if;
 if current_setting('transaction_isolation') <> 'read committed' then
  raise exception 'pi07_requires_read_committed' using errcode='25000';
 end if;
 perform pg_advisory_xact_lock(hashtextextended('pi07:'||c::text,0));
 -- Explicitly reject excess precision rather than rounding; no floating point stock.
 if exists(select 1 from jsonb_to_recordset(legs) as v(location_id uuid,item_id uuid,lot_key text,on_hand numeric,reserved numeric,transit numeric)
 where location_id is null or item_id is null or lot_key is null or length(lot_key)>128
 or on_hand is null or reserved is null or transit is null
 or abs(on_hand)>=1000000000000 or abs(reserved)>=1000000000000 or abs(transit)>=1000000000000
 or scale(on_hand)>6 or scale(reserved)>6 or scale(transit)>6
 or (on_hand=0 and reserved=0 and transit=0)) then
  raise exception 'invalid_leg' using errcode='22023';
 end if;
 select jsonb_agg(to_jsonb(v) order by location_id,item_id,lot_key) into normalized
 from jsonb_to_recordset(legs) as v(location_id uuid,item_id uuid,lot_key text,on_hand numeric,reserved numeric,transit numeric);
 if (select count(*) from (select distinct location_id,item_id,lot_key from jsonb_to_recordset(normalized)
  as v(location_id uuid,item_id uuid,lot_key text)) q) <> jsonb_array_length(normalized) then
  raise exception 'duplicate_leg' using errcode='22023';
 end if;
 select * into prior from hotel_private.pi07_events
 where company_id=c and source_kind=k and source_id=src;
 if found then
  if prior.actor is distinct from a or prior.approved_by is distinct from approver or prior.entered_unit is distinct from entered_unit or prior.factor_snapshot is distinct from factor_snapshot or prior.reason is distinct from btrim(why) or
     prior.payload is distinct from normalized or prior.reverses is distinct from undo then
   raise exception 'movement_replay_conflict' using errcode='23505';
  end if;
  return prior.id;
 end if;
 if k='reversal' then
  select * into prior from hotel_private.pi07_events where company_id=c and id=undo;
  if not found or prior.source_kind not in ('issue','waste','count','department_return') or prior.actor=approver or approver=a then
   raise exception 'reversal_forbidden' using errcode='42501';
  end if;
  if normalized is distinct from (select jsonb_agg(jsonb_build_object('location_id',location_id,'item_id',item_id,'lot_key',lot_key,
     'on_hand',-on_hand,'reserved',-reserved,'transit',-transit) order by location_id,item_id,lot_key)
     from hotel_private.pi07_legs where company_id=c and event_id=undo) then
   raise exception 'invalid_reversal' using errcode='22023';
  end if;
 elsif undo is not null then raise exception 'invalid_reversal' using errcode='22023';
 end if;
 for x in select * from jsonb_to_recordset(normalized) as v(location_id uuid,item_id uuid,lot_key text,on_hand numeric,reserved numeric,transit numeric)
 loop
  -- Unimplemented adapter fails closed. It must also reject cross-company locations and invalid lots.
  if hotel_private.pi07_master_allows(c,x.location_id,x.item_id,x.lot_key) is distinct from true then
   raise exception 'stock_master_forbidden' using errcode='42501';
  end if;
  select coalesce(sum(l.on_hand),0),coalesce(sum(l.reserved),0),coalesce(sum(l.transit),0)
   into oh,rs,tr from hotel_private.pi07_legs l where l.company_id=c and l.location_id=x.location_id
   and l.item_id=x.item_id and l.lot_key=x.lot_key;
  if oh+x.on_hand<0 or rs+x.reserved<0 or rs+x.reserved>oh+x.on_hand or tr+x.transit<0 then
   raise exception 'insufficient_stock' using errcode='23514';
  end if;
 end loop;
 insert into hotel_private.pi07_events(company_id,source_kind,source_id,actor,approved_by,reason,payload,reverses,entered_unit,factor_snapshot)
 values(c,k,src,a,approver,btrim(why),normalized,undo,entered_unit,factor_snapshot) returning id into eid;
 for x in select * from jsonb_to_recordset(normalized) as v(location_id uuid,item_id uuid,lot_key text,on_hand numeric,reserved numeric,transit numeric)
 loop
  select item.base_unit_id into strict base_unit from hotel_private.stock_items item where item.company_id=c and item.id=x.item_id;
  lot_uuid:=null;
  if x.lot_key<>'' then
   select lot.id into strict lot_uuid from hotel_private.stock_lots lot where lot.company_id=c and lot.item_id=x.item_id and lot.code=x.lot_key;
  end if;
  u:=coalesce(entered_unit,base_unit);
  select conv.factor into strict f from hotel_private.stock_item_units conv where conv.company_id=c and conv.item_id=x.item_id and conv.unit_id=u;
  if f is distinct from coalesce(factor_snapshot,1) then raise exception 'unit_snapshot_conflict' using errcode='23514';end if;
  for y in select * from (values ('available',x.on_hand-x.reserved),('reserved',x.reserved),('in_transit',x.transit)) as bucket(state,delta) where delta<>0
  loop
   entered:=round(abs(y.delta)/f,6);
   if entered<=0 or entered>=1000000000000 or entered*f<>abs(y.delta) then raise exception 'inexact_conversion' using errcode='22023';end if;
   legno:=legno+1;
   insert into hotel_private.stock_ledger(company_id,item_id,location_id,lot_id,source_module,source_id,line_no,leg_no,state,delta,entered_quantity,unit_id,factor_snapshot,approved_by,actor_id,pi07_event_id)
   values(c,x.item_id,x.location_id,lot_uuid,
    case when k in ('receipt','supplier_return') then 'PI-06' when k='consumption' then 'POS' else 'PI-07' end,
    src,1,legno,y.state,y.delta,entered,u,f,approver,a,eid);
  end loop;
 end loop;
 return eid;
end $$;
revoke all on function hotel_private.pi07_post(uuid,text,uuid,uuid,text,jsonb,uuid,uuid,uuid,numeric) from public,anon,authenticated,service_role;

-- PI-07 single-line operational workflow candidate; install after ledger candidate.
-- Required adapter: pi07_authorized(company, actor, location, department, action) -> boolean.
-- Must enforce current signed session, active membership and delegated scope; central access explicit.
-- Required adapter: pi07_issuable(company,item,lot) -> boolean (expiry/quarantine policy).

create table hotel_private.pi07_requests (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null references public.hotel_companies(id),
 request_key uuid not null,
 kind text not null check(kind in ('issue','transfer','count','waste','reserve','reversal')),
 location_id uuid not null, destination_id uuid, item_id uuid not null, lot_key text not null,
 department_id uuid, quantity numeric(18,6) not null check(quantity>=0),
 received_quantity numeric(18,6) not null default 0 check(received_quantity>=0 and received_quantity<=quantity),
 count_mode text check(count_mode in ('periodic','surprise','spot','full')),
 reversal_event_id uuid,
 snapshot numeric, reason text not null check(length(btrim(reason)) between 1 and 500),
 created_by uuid not null, created_at timestamptz not null default clock_timestamp(),
 status text not null default 'pending' check(status in ('pending','approved','rejected','in_transit','posted','released')),
 reviewed_by uuid, reviewed_at timestamptz, review_reason text,
 unique(company_id,request_key), unique(company_id,id),
 foreign key(company_id,created_by) references public.hotel_memberships(company_id,user_id),
 foreign key(company_id,reviewed_by) references public.hotel_memberships(company_id,user_id),
 foreign key(company_id,reversal_event_id) references hotel_private.pi07_events(company_id,id),
 check(created_by<>reviewed_by),
 check((kind='transfer')=(destination_id is not null)),
 check(destination_id is distinct from location_id),
 check((kind='count')=(snapshot is not null)),
 check((kind='count')=(count_mode is not null)),
 check((kind='reversal')=(reversal_event_id is not null)),
 check(kind='transfer' or received_quantity=0),
 check(kind='count' or quantity>0),
 check(kind<>'issue' or department_id is not null)
);
create unique index pi07_one_active_reversal on hotel_private.pi07_requests(company_id,reversal_event_id) where reversal_event_id is not null and status<>'rejected';
create table hotel_private.pi07_actions (
 company_id uuid not null, request_id uuid not null, action_key uuid not null,
 action text not null, actor uuid not null, reason text not null,
 status_after text not null, event_id uuid, input_quantity numeric, at timestamptz not null default clock_timestamp(),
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

create function hotel_private.pi07_submit(c uuid,a uuid,key uuid,k text,loc uuid,dest uuid,it uuid,lot text,dept uuid,q numeric,why text,mode text default null)
returns uuid language plpgsql security invoker set search_path='' as $$
declare r hotel_private.pi07_requests%rowtype; snap numeric; rid uuid;
begin
 if c is null or a is null or key is null or loc is null or it is null or lot is null or
    k is null or k not in ('issue','transfer','count','waste','reserve') or q is null or
    q<0 or q>=1000000000000 or scale(q)>6 or (k<>'count' and q=0) or
    why is null or length(btrim(why)) not between 1 and 500 or (mode is not null and (k<>'count' or mode not in ('periodic','surprise','spot','full'))) or
    ((k='transfer')<>(dest is not null)) or (dest=loc) or (k='issue' and dept is null) then
  raise exception 'invalid_stock_request' using errcode='22023';
 end if;
 if hotel_private.pi07_can_act(c,a,loc,dept,'submit') is distinct from true
 or hotel_private.pi07_master_allows(c,loc,it,lot) is distinct from true
 or (dest is not null and (hotel_private.pi07_can_act(c,a,dest,null,'transfer_request') is distinct from true
 or hotel_private.pi07_master_allows(c,dest,it,lot) is distinct from true)) then
  raise exception 'scope_forbidden' using errcode='42501';
 end if;
 if current_setting('transaction_isolation') <> 'read committed' then
  raise exception 'pi07_requires_read_committed' using errcode='25000';
 end if;
 perform pg_advisory_xact_lock(hashtextextended('pi07:'||c::text,0));
 select * into r from hotel_private.pi07_requests where company_id=c and request_key=key;
 if found then
  if row(r.created_by,r.kind,r.location_id,r.destination_id,r.item_id,r.lot_key,r.department_id,r.quantity,r.reason,r.count_mode)
  is distinct from row(a,k,loc,dest,it,lot,dept,q,btrim(why),case when k='count' then coalesce(mode,'periodic') end) then
   raise exception 'request_replay_conflict' using errcode='23505';
  end if;
  return r.id;
 end if;
 if k='count' then
  select coalesce(sum(on_hand),0) into snap from hotel_private.pi07_legs
  where company_id=c and location_id=loc and item_id=it and lot_key=lot;
 end if;
 insert into hotel_private.pi07_requests(company_id,request_key,kind,location_id,destination_id,item_id,lot_key,
 department_id,quantity,snapshot,reason,created_by,count_mode)
 values(c,key,k,loc,dest,it,lot,dept,q,snap,btrim(why),a,case when k='count' then coalesce(mode,'periodic') end) returning id into rid;
 return rid;
end $$;
revoke all on function hotel_private.pi07_submit(uuid,uuid,uuid,text,uuid,uuid,uuid,text,uuid,numeric,text,text) from public,anon,authenticated,service_role;

create function hotel_private.pi07_transition(c uuid,a uuid,rid uuid,key uuid,op text,why text,receive_qty numeric default null)
returns text language plpgsql security invoker set search_path='' as $$
declare r hotel_private.pi07_requests%rowtype; prev hotel_private.pi07_actions%rowtype;
 next_status text; eid uuid; legs jsonb; movement text; current_qty numeric; delta numeric; actual_received numeric; orig hotel_private.pi07_events%rowtype;
begin
 if c is null or a is null or rid is null or key is null or op is null or
 op not in ('approve','reject','post','dispatch','receive','release') or why is null
 or length(btrim(why)) not between 1 and 500 or (receive_qty is not null and (op<>'receive' or receive_qty<=0 or scale(receive_qty)>6 or receive_qty>=1000000000000)) then raise exception 'invalid_action' using errcode='22023'; end if;
 if current_setting('transaction_isolation') <> 'read committed' then
  raise exception 'pi07_requires_read_committed' using errcode='25000';
 end if;
 perform pg_advisory_xact_lock(hashtextextended('pi07:'||c::text,0));
 select * into r from hotel_private.pi07_requests where company_id=c and id=rid for update;
 if not found or hotel_private.pi07_can_act(c,a,r.location_id,r.department_id,op) is distinct from true
 or (r.destination_id is not null and hotel_private.pi07_can_act(c,a,r.destination_id,null,op) is distinct from true) then
  raise exception 'scope_forbidden' using errcode='42501';
 end if;
 select * into prev from hotel_private.pi07_actions where company_id=c and action_key=key;
 if found then
  if row(prev.request_id,prev.actor,prev.action,prev.reason,prev.input_quantity) is distinct from row(rid,a,op,btrim(why),receive_qty) then
   raise exception 'action_replay_conflict' using errcode='23505';
  end if;
  return prev.status_after;
 end if;
 if op in ('approve','reject') and r.status='pending' then
  if r.created_by=a then raise exception 'self_review_forbidden' using errcode='42501'; end if;
  if op='approve' and r.reversal_event_id is not null and exists(select 1 from hotel_private.pi07_events e where e.company_id=c and e.id=r.reversal_event_id and e.actor=a) then
   raise exception 'reversal_approval_forbidden' using errcode='42501'; end if;
  next_status:=case when op='approve' then 'approved' else 'rejected' end;
  update hotel_private.pi07_requests set reviewed_by=a,reviewed_at=clock_timestamp(),review_reason=btrim(why)
  where company_id=c and id=rid;
 elsif op='dispatch' and r.kind='transfer' and r.status='approved' then
  if hotel_private.pi07_issuable(c,r.item_id,r.lot_key) is distinct from true then
   raise exception 'lot_not_issuable' using errcode='23514'; end if;
  movement:='dispatch'; next_status:='in_transit';
  legs:=jsonb_build_array(hotel_private.pi07_leg(r.location_id,r.item_id,r.lot_key,-r.quantity,0,r.quantity));
 elsif op='receive' and r.kind='transfer' and r.status='in_transit' then
  actual_received:=coalesce(receive_qty,r.quantity-r.received_quantity);
  if actual_received<=0 or actual_received>r.quantity-r.received_quantity then raise exception 'transfer_receipt_exceeds_transit' using errcode='23514';end if;
  movement:='receive'; next_status:=case when actual_received+r.received_quantity=r.quantity then 'posted' else 'in_transit' end;
  legs:=jsonb_build_array(hotel_private.pi07_leg(r.location_id,r.item_id,r.lot_key,0,0,-actual_received),
  hotel_private.pi07_leg(r.destination_id,r.item_id,r.lot_key,actual_received,0,0));
 elsif op='post' and r.status='approved' and r.kind<>'transfer' then
  movement:=r.kind; next_status:='posted';
  if r.kind in ('issue','reserve') and hotel_private.pi07_issuable(c,r.item_id,r.lot_key) is distinct from true then
   raise exception 'lot_not_issuable' using errcode='23514'; end if;
  if r.kind='reversal' then
   select * into orig from hotel_private.pi07_events where company_id=c and id=r.reversal_event_id;
   if not found or r.reviewed_by=orig.actor then raise exception 'reversal_approval_forbidden' using errcode='42501';end if;
   select jsonb_agg(hotel_private.pi07_leg(location_id,item_id,lot_key,-on_hand,-reserved,-transit) order by location_id,item_id,lot_key) into legs
   from hotel_private.pi07_legs where company_id=c and event_id=r.reversal_event_id;
  elsif r.kind='count' then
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
 if legs is not null then eid:=hotel_private.pi07_post(c,movement,key,a,why,legs,r.reviewed_by,r.reversal_event_id); end if;
 update hotel_private.pi07_requests set status=next_status,received_quantity=received_quantity+coalesce(actual_received,0) where company_id=c and id=rid;
 insert into hotel_private.pi07_actions(company_id,request_id,action_key,action,actor,reason,status_after,event_id,input_quantity)
 values(c,rid,key,op,a,btrim(why),next_status,eid,receive_qty);
 return next_status;
end $$;
revoke all on function hotel_private.pi07_transition(uuid,uuid,uuid,uuid,text,text,numeric) from public,anon,authenticated,service_role;

create function hotel_private.pi07_request_reversal(c uuid,a uuid,key uuid,original uuid,why text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare e hotel_private.pi07_events%rowtype; prior hotel_private.pi07_requests%rowtype; leg record; dept uuid; rid uuid;
begin
 if c is null or a is null or key is null or original is null or why is null or length(btrim(why)) not between 1 and 500 then
 raise exception 'invalid_reversal_request' using errcode='22023';end if;
 if current_setting('transaction_isolation') <> 'read committed' then raise exception 'pi07_requires_read_committed' using errcode='25000';end if;
 perform pg_advisory_xact_lock(hashtextextended('pi07:'||c::text,0));
 select * into e from hotel_private.pi07_events where company_id=c and id=original and source_kind in ('issue','waste','count','department_return');
 if not found or (select count(*) from hotel_private.pi07_legs where company_id=c and event_id=original)<>1 then
 raise exception 'reversal_forbidden' using errcode='42501';end if;
 select * into leg from hotel_private.pi07_legs where company_id=c and event_id=original;
 select r.department_id into dept from hotel_private.pi07_actions act join hotel_private.pi07_requests r on r.company_id=act.company_id and r.id=act.request_id
 where act.company_id=c and act.event_id=original;
 if hotel_private.pi07_can_act(c,a,leg.location_id,dept,'submit') is distinct from true then raise exception 'scope_forbidden' using errcode='42501';end if;
 select * into prior from hotel_private.pi07_requests where company_id=c and request_key=key;
 if found then
 if prior.kind<>'reversal' or prior.reversal_event_id is distinct from original or prior.created_by<>a or prior.reason<>btrim(why)
 then raise exception 'request_replay_conflict' using errcode='23505';end if;
 return prior.id;
 end if;
 if exists(select 1 from hotel_private.pi07_events where company_id=c and reverses=original) then raise exception 'already_reversed' using errcode='23514';end if;
 insert into hotel_private.pi07_requests(company_id,request_key,kind,location_id,item_id,lot_key,department_id,quantity,reason,created_by,reversal_event_id)
 values(c,key,'reversal',leg.location_id,leg.item_id,leg.lot_key,dept,abs(leg.on_hand),btrim(why),a,original) returning id into rid;
 return rid;
end $$;
revoke all on function hotel_private.pi07_request_reversal(uuid,uuid,uuid,uuid,text) from public,anon,authenticated,service_role;

create function hotel_private.pi07_command(c uuid,p uuid,body jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare a uuid:=auth.uid(); op text; loc uuid; r uuid; status text; allowed text[];
begin
 if not hotel_private.stock_scope(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if jsonb_typeof(body) is distinct from 'object' or octet_length(body::text)>4000 then raise exception 'invalid_request' using errcode='22023';end if;
 op:=body->>'action';
 allowed:=case op when 'submit' then array['action','requestId','kind','locationId','destinationId','itemId','lotKey','departmentId','quantity','reason','countMode']
 when 'transition' then array['action','requestId','itemId','operation','reason','receivedQuantity']
 when 'requestReversal' then array['action','requestId','eventId','reason'] end;
 if allowed is null or exists(select 1 from jsonb_object_keys(body) k where not(k=any(allowed))) then raise exception 'invalid_request' using errcode='22023';end if;
 if op='submit' then
  loc:=(body->>'locationId')::uuid;
  if not hotel_private.stock_location_visible(c,p,loc) then raise exception 'scope_forbidden' using errcode='42501';end if;
  if jsonb_typeof(body->'quantity') is distinct from 'string' or (body->>'quantity') !~ '^(0|[1-9][0-9]{0,11})(\.[0-9]{1,6})?$' then raise exception 'invalid_quantity' using errcode='22023';end if;
  r:=hotel_private.pi07_submit(c,a,(body->>'requestId')::uuid,body->>'kind',loc,
  (body->>'destinationId')::uuid,(body->>'itemId')::uuid,body->>'lotKey',(body->>'departmentId')::uuid,(body->>'quantity')::numeric,body->>'reason',body->>'countMode');
  return jsonb_build_object('id',r);
 end if;
 if op='requestReversal' then
  if not exists(select 1 from hotel_private.pi07_legs l where l.company_id=c and l.event_id=(body->>'eventId')::uuid and hotel_private.stock_location_visible(c,p,l.location_id))
  then raise exception 'scope_forbidden' using errcode='42501';end if;
  r:=hotel_private.pi07_request_reversal(c,a,(body->>'requestId')::uuid,(body->>'eventId')::uuid,body->>'reason');
  return jsonb_build_object('id',r);
 end if;
 if body->>'receivedQuantity' is not null and (jsonb_typeof(body->'receivedQuantity')<>'string' or (body->>'receivedQuantity') !~ '^(0|[1-9][0-9]{0,11})(\.[0-9]{1,6})?$') then raise exception 'invalid_quantity' using errcode='22023';end if;
 r:=(body->>'itemId')::uuid;
 select location_id into loc from hotel_private.pi07_requests where company_id=c and id=r;
 if not found or not hotel_private.stock_location_visible(c,p,loc) then raise exception 'scope_forbidden' using errcode='42501';end if;
 status:=hotel_private.pi07_transition(c,a,r,(body->>'requestId')::uuid,body->>'operation',body->>'reason',(body->>'receivedQuantity')::numeric);
 return jsonb_build_object('id',r,'status',status);
end $$;

create function hotel_private.pi07_read(c uuid,p uuid,kind text,term text,page int) returns jsonb
language plpgsql security definer set search_path='' as $$
declare a uuid:=auth.uid(); rows jsonb; requested_kind text:=kind; needle text:=lower(btrim(term));
begin
 if not hotel_private.stock_scope(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if kind is null or kind not in ('requests','balances','events','items','locations','lots','departments') or
 page is null or page not between 0 and 10000 or term is null or length(term)>100
 then raise exception 'invalid_query' using errcode='22023'; end if;
 with records as (
 select r.created_at::text||r.id::text as sort,
 jsonb_build_object('id',r.id,'kind',r.kind,'status',r.status,'quantity',r.quantity::text,'received',r.received_quantity::text,'countMode',r.count_mode,'reason',r.reason,
 'item',it.sku,'location',loc.code,'destination',dst.code,'createdAt',r.created_at::text,
 'canReview',r.status='pending' and r.created_by<>a and (r.reversal_event_id is null or not exists(select 1 from hotel_private.pi07_events orig where orig.company_id=c and orig.id=r.reversal_event_id and orig.actor=a)) and hotel_private.pi07_can_act(c,a,r.location_id,r.department_id,'approve')
 and (r.destination_id is null or hotel_private.pi07_can_act(c,a,r.destination_id,null,'approve')),
 'canOperate',hotel_private.pi07_can_act(c,a,r.location_id,r.department_id,'post') and
 (r.destination_id is null or hotel_private.pi07_can_act(c,a,r.destination_id,null,'post'))) data
 from hotel_private.pi07_requests r join hotel_private.stock_items it on it.company_id=r.company_id and it.id=r.item_id
 join hotel_private.stock_locations loc on loc.company_id=r.company_id and loc.id=r.location_id
 left join hotel_private.stock_locations dst on dst.company_id=r.company_id and dst.id=r.destination_id
 where requested_kind='requests' and r.company_id=c and hotel_private.stock_location_visible(c,p,r.location_id)
 and hotel_private.pi07_can_act(c,a,r.location_id,r.department_id,'read')
 and (r.destination_id is null or hotel_private.pi07_can_act(c,a,r.destination_id,null,'read'))
 union all
 select b.location_id::text||b.item_id::text||coalesce(b.lot_id::text,''),jsonb_build_object('id',b.location_id::text||':'||b.item_id::text||':'||coalesce(b.lot_id::text,''),
 'item',it.sku,'location',loc.code,'lot',lot.code,'available',b.available::text,'reserved',b.reserved::text,
 'quarantined',b.quarantined::text,'damaged',b.damaged::text,'inTransit',b.in_transit::text,
 'onHand',(b.available+b.reserved+b.quarantined+b.damaged)::text,'expiresOn',lot.expires_on::text)
 from hotel_private.stock_balances b join hotel_private.stock_items it on it.company_id=b.company_id and it.id=b.item_id
 join hotel_private.stock_locations loc on loc.company_id=b.company_id and loc.id=b.location_id
 left join hotel_private.stock_lots lot on lot.company_id=b.company_id and lot.item_id=b.item_id and lot.id=b.lot_id
 where requested_kind='balances' and b.company_id=c and hotel_private.stock_location_visible(c,p,b.location_id) and hotel_private.pi07_can_act(c,a,b.location_id,null,'read')
 union all
 select e.occurred_at::text||l.id::text,jsonb_build_object('id',l.id,'eventId',e.id,'kind',e.source_kind,'sourceId',e.source_id,
 'item',it.sku,'location',loc.code,'state',l.state,'delta',l.delta::text,'canReverse',e.source_kind in ('issue','waste','count','department_return') and not exists(select 1 from hotel_private.pi07_requests r where r.company_id=c and r.reversal_event_id=e.id and r.status<>'rejected'),'reason',e.reason,'createdAt',e.occurred_at::text)
 from hotel_private.stock_ledger l join hotel_private.pi07_events e on e.company_id=l.company_id and e.id=l.pi07_event_id
 join hotel_private.stock_items it on it.company_id=l.company_id and it.id=l.item_id
 join hotel_private.stock_locations loc on loc.company_id=l.company_id and loc.id=l.location_id
 where requested_kind='events' and l.company_id=c and hotel_private.stock_location_visible(c,p,l.location_id) and hotel_private.pi07_can_act(c,a,l.location_id,null,'read')
 union all
 select it.sku||it.id::text,jsonb_build_object('id',it.id,'labelAr',it.sku||' — '||it.name_ar,'labelEn',it.sku||' — '||it.name_en,'tracking',it.tracking)
 from hotel_private.stock_items it where requested_kind='items' and it.company_id=c and it.active and it.item_type='stock'
 union all
 select w.code||loc.code||loc.id::text,jsonb_build_object('id',loc.id,'labelAr',w.code||' / '||loc.name_ar,'labelEn',w.code||' / '||loc.name_en,
 'sourceAllowed',hotel_private.stock_location_visible(c,p,loc.id),'propertyId',w.property_id)
 from hotel_private.stock_locations loc join hotel_private.stock_warehouses w on w.company_id=loc.company_id and w.id=loc.warehouse_id
 where requested_kind='locations' and loc.company_id=c and hotel_private.pi07_can_act(c,a,loc.id,null,'read')
 union all
 select lot.code||lot.id::text,jsonb_build_object('id',lot.code,'labelAr',lot.code,'labelEn',lot.code,'itemId',lot.item_id,'expiresOn',lot.expires_on::text)
 from hotel_private.stock_lots lot where requested_kind='lots' and lot.company_id=c
 and exists(select 1 from hotel_private.stock_items i where i.company_id=c and i.id=lot.item_id and i.active and i.item_type='stock')
 union all
 select dep.code||dep.id::text,jsonb_build_object('id',dep.id,'labelAr',dep.name,'labelEn',dep.name,'propertyId',dep.property_id)
 from public.hotel_departments dep where requested_kind='departments' and dep.company_id=c and dep.property_id=p and dep.active
 )
 select coalesce(jsonb_agg(q.data order by q.sort desc),'[]'::jsonb) into rows
 from(select data,sort from records where needle='' or strpos(lower(data::text),needle)>0 order by sort desc limit 51 offset page*50) q;
 return jsonb_build_object('companyId',c,'propertyId',p,'kind',kind,'page',page,'more',jsonb_array_length(rows)>50,'items',rows-50);
end $$;
create function public.hotel_pi07_command(c uuid,p uuid,body jsonb) returns jsonb language sql security invoker set search_path='' as $$select hotel_private.pi07_command(c,p,body)$$;
create function public.hotel_pi07_read(c uuid,p uuid,kind text,term text,page int) returns jsonb language sql security invoker set search_path='' as $$select hotel_private.pi07_read(c,p,kind,term,page)$$;
revoke all on function hotel_private.pi07_command(uuid,uuid,jsonb),hotel_private.pi07_read(uuid,uuid,text,text,int),
public.hotel_pi07_command(uuid,uuid,jsonb),public.hotel_pi07_read(uuid,uuid,text,text,int) from public,anon,authenticated,service_role;
grant execute on function hotel_private.pi07_command(uuid,uuid,jsonb),hotel_private.pi07_read(uuid,uuid,text,text,int),
public.hotel_pi07_command(uuid,uuid,jsonb),public.hotel_pi07_read(uuid,uuid,text,text,int) to authenticated;

commit;

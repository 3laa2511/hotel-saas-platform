-- PI-07 candidate, NOT a numbered migration. Do not deploy before PI-05/06 agreement.
-- Install after the current PI-05 master candidate; PI-07 owns the sole stock_ledger.
-- Requires PI-05 canonical tables and PI-07 master adapter.
begin;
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
commit;

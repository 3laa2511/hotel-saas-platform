-- PI-07 candidate, NOT a numbered migration. Do not deploy before PI-05/06 agreement.
-- Required PI-05 adapter: hotel_private.pi07_master_allows(uuid,uuid,uuid,text) -> boolean
-- Resolves company, location, item and lot ('' = non-lot); no duplicated catalogue.
begin;
create table hotel_private.pi07_events (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null references public.hotel_companies(id),
 source_kind text not null check (source_kind in ('receipt','supplier_return','issue','dispatch','receive','count','waste','reserve','release','department_return','consumption','reversal')),
 source_id uuid not null,
 actor uuid not null,
 reason text not null check(length(btrim(reason)) between 1 and 500),
 payload jsonb not null,
 reverses uuid,
 occurred_at timestamptz not null default clock_timestamp(),
 unique(company_id,id), unique(company_id,source_kind,source_id),
 unique(company_id,reverses),
 foreign key(company_id,actor) references public.hotel_memberships(company_id,user_id),
 foreign key(company_id,reverses) references hotel_private.pi07_events(company_id,id),
 check((source_kind='reversal')=(reverses is not null))
);
create table hotel_private.pi07_legs (
 company_id uuid not null,
 event_id uuid not null,
 location_id uuid not null,
 item_id uuid not null,
 lot_key text not null default '' check(length(lot_key)<=128),
 on_hand numeric(20,6) not null,
 reserved numeric(20,6) not null,
 transit numeric(20,6) not null,
 primary key(company_id,event_id,location_id,item_id,lot_key),
 foreign key(company_id,event_id) references hotel_private.pi07_events(company_id,id),
 check(on_hand <> 0 or reserved <> 0 or transit <> 0)
);
create index pi07_balance_lookup on hotel_private.pi07_legs(company_id,location_id,item_id,lot_key);
alter table hotel_private.pi07_events enable row level security;
alter table hotel_private.pi07_legs enable row level security;
revoke all on hotel_private.pi07_events,hotel_private.pi07_legs from public,anon,authenticated;

create function hotel_private.pi07_immutable() returns trigger
language plpgsql set search_path='' as $$
begin raise exception 'immutable_stock_ledger' using errcode='55000'; end $$;
revoke all on function hotel_private.pi07_immutable() from public,anon,authenticated;
create trigger pi07_event_immutable before update or delete or truncate on hotel_private.pi07_events
 for each statement execute function hotel_private.pi07_immutable();
create trigger pi07_leg_immutable before update or delete or truncate on hotel_private.pi07_legs
 for each statement execute function hotel_private.pi07_immutable();

create view hotel_private.pi07_balances with (security_invoker=true) as
 select company_id,location_id,item_id,lot_key,sum(on_hand) as on_hand,sum(reserved) as reserved,
 sum(on_hand)-sum(reserved) as available,sum(transit) as in_transit
 from hotel_private.pi07_legs group by company_id,location_id,item_id,lot_key;
revoke all on hotel_private.pi07_balances from public,anon,authenticated;

-- All writers MUST call this private primitive in the same transaction as their approved source.
-- No authenticated grant, no public RPC. Serialize by company for correctness at MVP scale.
create function hotel_private.pi07_post(c uuid,k text,src uuid,a uuid,why text,legs jsonb,undo uuid default null)
returns uuid language plpgsql security invoker set search_path='' as $$
declare
 prior hotel_private.pi07_events%rowtype;
 x record; eid uuid; normalized jsonb;
 oh numeric; rs numeric; tr numeric;
begin
 if c is null or src is null or a is null or k is null or why is null or
    length(btrim(why)) not between 1 and 500 or
    jsonb_typeof(legs) is distinct from 'array' then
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
 or abs(on_hand)>=100000000000000 or abs(reserved)>=100000000000000 or abs(transit)>=100000000000000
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
  if prior.actor is distinct from a or prior.reason is distinct from btrim(why) or
     prior.payload is distinct from normalized or prior.reverses is distinct from undo then
   raise exception 'movement_replay_conflict' using errcode='23505';
  end if;
  return prior.id;
 end if;
 if k='reversal' then
  select * into prior from hotel_private.pi07_events where company_id=c and id=undo;
  if not found or prior.source_kind in ('reversal','dispatch','receive','reserve','release') or prior.actor=a then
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
 insert into hotel_private.pi07_events(company_id,source_kind,source_id,actor,reason,payload,reverses)
 values(c,k,src,a,btrim(why),normalized,undo) returning id into eid;
 insert into hotel_private.pi07_legs(company_id,event_id,location_id,item_id,lot_key,on_hand,reserved,transit)
 select c,eid,location_id,item_id,lot_key,on_hand,reserved,transit
 from jsonb_to_recordset(normalized) as v(location_id uuid,item_id uuid,lot_key text,on_hand numeric,reserved numeric,transit numeric);
 return eid;
end $$;
revoke all on function hotel_private.pi07_post(uuid,text,uuid,uuid,text,jsonb,uuid) from public,anon,authenticated;
commit;

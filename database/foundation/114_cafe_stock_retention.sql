-- Cafe consumables are never returned to the supplier after receipt.
-- Classification is company-wide and one-way. Expired lots remain traceable until
-- an independently approved write-off posts to the canonical stock ledger.
begin;
alter table hotel_private.stock_items
 add column cafe_consumable boolean not null default false,
 add constraint stock_cafe_consumable_type check(not cafe_consumable or item_type='stock');

create function hotel_private.stock_cafe_policy_guard() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if old.cafe_consumable and not new.cafe_consumable then
  raise exception 'cafe_return_policy_permanent' using errcode='23514';
 end if;
 return new;
end $$;
revoke all on function hotel_private.stock_cafe_policy_guard() from public,anon,authenticated,service_role;
create trigger stock_cafe_policy_permanent before update of cafe_consumable on hotel_private.stock_items
 for each row execute function hotel_private.stock_cafe_policy_guard();

-- Defense in depth: every supplier-return ledger leg is checked, including future PI-06 adapters.
create function hotel_private.stock_cafe_supplier_return_guard() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if exists(select 1 from hotel_private.pi07_events e
  join hotel_private.stock_items i on i.company_id=e.company_id and i.id=new.item_id
  where e.company_id=new.company_id and e.id=new.pi07_event_id
  and e.source_kind='supplier_return' and i.cafe_consumable) then
  raise exception 'cafe_supplier_return_forbidden' using errcode='23514';
 end if;
 return new;
end $$;
revoke all on function hotel_private.stock_cafe_supplier_return_guard() from public,anon,authenticated,service_role;
create trigger stock_cafe_no_supplier_return before insert on hotel_private.stock_ledger
 for each row execute function hotel_private.stock_cafe_supplier_return_guard();

alter table hotel_private.pi07_requests drop constraint pi07_requests_kind_check;
alter table hotel_private.pi07_requests add constraint pi07_requests_kind_check
 check(kind in ('issue','transfer','count','waste','expiry_writeoff','reserve','reversal','consumption')),
 add constraint pi07_expiry_writeoff_lot check(kind<>'expiry_writeoff' or lot_key<>'');

create or replace function hotel_private.stock_master_write(c uuid,p uuid,kind text,req uuid,d jsonb) returns uuid
language plpgsql security definer set search_path='' as $$
declare governor boolean:=hotel_private.supplier_governor(c); old hotel_private.stock_master_events%rowtype;
 item uuid; loc uuid; wh uuid; prop uuid; dep uuid; base uuid; dim text; tr text; ident uuid; expected int; allowed text[];
begin
 if not hotel_private.stock_scope(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if req is null or d is null or jsonb_typeof(d)<>'object' then raise exception 'invalid_payload' using errcode='22023';end if;
 if kind in ('category','unit','item','conversion','lot','item_update') and not governor then raise exception 'scope_forbidden' using errcode='42501';end if;
 allowed:=case kind
 when 'category' then array['code','name_ar','name_en']
 when 'unit' then array['code','name_ar','name_en','dimension']
 when 'item' then array['sku','barcode','name_ar','name_en','category_id','base_unit_id','tracking','item_type','cafe_consumable']
 when 'item_update' then array['item_id','version','name_ar','name_en','active','cafe_consumable']
 when 'conversion' then array['item_id','unit_id','factor']
 when 'warehouse' then array['code','name_ar','name_en','kind','property_id','department_id']
 when 'location' then array['code','name_ar','name_en','warehouse_id','parent_id']
 when 'policy' then array['item_id','location_id','minimum','reorder_point','maximum','version']
 when 'lot' then array['item_id','code','expires_on'] end;
 if allowed is null or exists(select 1 from jsonb_object_keys(d) k where not(k=any(allowed))) then raise exception 'invalid_payload' using errcode='22023';end if;
 if exists(select 1 from jsonb_each(d) e where e.key in ('factor','minimum','reorder_point','maximum') and (jsonb_typeof(e.value)<>'string' or (e.value#>>'{}') !~ '^[0-9]{1,12}([.][0-9]{1,6})?$')) then raise exception 'invalid_decimal' using errcode='22023';end if;
 if exists(select 1 from jsonb_each(d) e where e.key in ('name_ar','name_en','sku','barcode','code') and jsonb_typeof(e.value)<>'null' and (jsonb_typeof(e.value)<>'string' or (e.value#>>'{}') ~ '[[:cntrl:]]')) then raise exception 'invalid_text' using errcode='22023';end if;
 if d ? 'cafe_consumable' and jsonb_typeof(d->'cafe_consumable') is distinct from 'boolean' then raise exception 'invalid_cafe_policy' using errcode='22023';end if;
 -- Replays serialized by company/request. No stock quantity fields accepted.
 perform pg_advisory_xact_lock(hashtextextended('stock-master:'||c::text||':'||req::text,0));
 select * into old from hotel_private.stock_master_events where company_id=c and request_id=req;
 if found then
  if old.property_id<>p or old.actor_id<>auth.uid() or old.entity<>kind or old.payload<>d then raise exception 'replay_conflict' using errcode='22023';end if;
  return req;
 end if;
 if kind='category' then
  insert into hotel_private.stock_categories(company_id,id,code,name_ar,name_en) values(c,req,upper(btrim(d->>'code')),btrim(d->>'name_ar'),btrim(d->>'name_en'));
 elsif kind='unit' then
  insert into hotel_private.stock_units(company_id,id,code,name_ar,name_en,dimension) values(c,req,upper(btrim(d->>'code')),btrim(d->>'name_ar'),btrim(d->>'name_en'),d->>'dimension');
 elsif kind='item' then
  base:=(d->>'base_unit_id')::uuid;
  select u.dimension into strict dim from hotel_private.stock_units u where u.company_id=c and u.id=base;
  insert into hotel_private.stock_items(company_id,id,sku,barcode,name_ar,name_en,category_id,base_unit_id,dimension,tracking,item_type,cafe_consumable)
  values(c,req,upper(btrim(d->>'sku')),nullif(upper(btrim(d->>'barcode')),''),btrim(d->>'name_ar'),btrim(d->>'name_en'),(d->>'category_id')::uuid,base,dim,d->>'tracking',coalesce(d->>'item_type','stock'),coalesce((d->>'cafe_consumable')::boolean,false));
  insert into hotel_private.stock_item_units values(c,req,base,dim,1);
 elsif kind='item_update' then
  item:=(d->>'item_id')::uuid;expected:=(d->>'version')::int;
  if d ? 'cafe_consumable' then
   if current_setting('transaction_isolation')<>'read committed' then raise exception 'stock_requires_read_committed' using errcode='25000';end if;
   perform pg_advisory_xact_lock(hashtextextended('pi07:'||c::text,0));
  end if;
  if (d->>'active')::boolean is false and to_regclass('hotel_private.pi07_balances') is not null then
   if current_setting('transaction_isolation')<>'read committed' then raise exception 'stock_requires_read_committed' using errcode='25000';end if;
   perform pg_advisory_xact_lock(hashtextextended('pi07:'||c::text,0));
   if exists(select 1 from hotel_private.stock_balance_rows(c) b where b.item_id=item and (b.on_hand<>0 or b.reserved<>0 or b.in_transit<>0)) then raise exception 'item_has_stock' using errcode='22023';end if;
  end if;
  update hotel_private.stock_items set name_ar=btrim(d->>'name_ar'),name_en=btrim(d->>'name_en'),active=(d->>'active')::boolean,cafe_consumable=coalesce((d->>'cafe_consumable')::boolean,cafe_consumable),version=version+1
  where company_id=c and id=item and version=expected;
  if not found then raise exception 'stale_item' using errcode='22023';end if;
 elsif kind='conversion' then
  item:=(d->>'item_id')::uuid;
  select x.dimension into strict dim from hotel_private.stock_items x where x.company_id=c and x.id=item and x.active;
  insert into hotel_private.stock_item_units values(c,item,(d->>'unit_id')::uuid,dim,(d->>'factor')::numeric);
 elsif kind='warehouse' then
  prop:=(d->>'property_id')::uuid;dep:=(d->>'department_id')::uuid;
  if (not governor and (prop is distinct from p or d->>'kind'='central')) or
  (prop is not null and not exists(select 1 from public.hotel_properties h where h.company_id=c and h.id=prop and h.active)) or
  (dep is not null and not exists(select 1 from public.hotel_departments h where h.company_id=c and h.property_id=prop and h.id=dep and h.active))
  then raise exception 'scope_forbidden' using errcode='42501';end if;
  insert into hotel_private.stock_warehouses(company_id,id,property_id,department_id,code,name_ar,name_en,kind)
  values(c,req,prop,dep,upper(btrim(d->>'code')),btrim(d->>'name_ar'),btrim(d->>'name_en'),d->>'kind');
 elsif kind='location' then
  wh:=(d->>'warehouse_id')::uuid;
  if not exists(select 1 from hotel_private.stock_warehouses w where w.company_id=c and w.id=wh and (governor or w.property_id=p)) then raise exception 'scope_forbidden' using errcode='42501';end if;
  insert into hotel_private.stock_locations(company_id,id,warehouse_id,parent_id,code,name_ar,name_en)
  values(c,req,wh,(d->>'parent_id')::uuid,upper(btrim(d->>'code')),btrim(d->>'name_ar'),btrim(d->>'name_en'));
 elsif kind='policy' then
  item:=(d->>'item_id')::uuid;loc:=(d->>'location_id')::uuid;expected:=(d->>'version')::int;
  if not hotel_private.stock_location_visible(c,p,loc) or not exists(select 1 from hotel_private.stock_items x where x.company_id=c and x.id=item and x.item_type='stock' and x.active) then raise exception 'scope_forbidden' using errcode='42501';end if;
  if expected=0 then
   insert into hotel_private.stock_policies(company_id,item_id,location_id,minimum,reorder_point,maximum) values(c,item,loc,(d->>'minimum')::numeric,(d->>'reorder_point')::numeric,(d->>'maximum')::numeric);
  else
   update hotel_private.stock_policies set minimum=(d->>'minimum')::numeric,reorder_point=(d->>'reorder_point')::numeric,maximum=(d->>'maximum')::numeric,version=version+1
   where company_id=c and item_id=item and location_id=loc and version=expected;
   if not found then raise exception 'stale_policy' using errcode='22023';end if;
  end if;
 elsif kind='lot' then
  item:=(d->>'item_id')::uuid;
  select x.tracking into strict tr from hotel_private.stock_items x where x.company_id=c and x.id=item and x.active and x.item_type='stock';
  if tr='none' or (tr='expiry' and d->>'expires_on' is null) then raise exception 'invalid_tracking' using errcode='22023';end if;
  insert into hotel_private.stock_lots(company_id,id,item_id,code,expires_on) values(c,req,item,upper(btrim(d->>'code')),(d->>'expires_on')::date);
 end if;
 insert into hotel_private.stock_master_events(company_id,request_id,property_id,actor_id,entity,payload) values(c,req,p,auth.uid(),kind,d);
 return req;
end $$;

create or replace function hotel_private.pi07_post(c uuid,k text,src uuid,a uuid,why text,legs jsonb,approver uuid,undo uuid default null,entered_unit uuid default null,factor_snapshot numeric default null)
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
  if k='supplier_return' and exists(select 1 from hotel_private.stock_items i where i.company_id=c and i.id=x.item_id and i.cafe_consumable) then
   raise exception 'cafe_supplier_return_forbidden' using errcode='23514';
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

create or replace function hotel_private.pi07_submit(c uuid,a uuid,key uuid,k text,loc uuid,dest uuid,it uuid,lot text,dept uuid,q numeric,why text,mode text default null)
returns uuid language plpgsql security invoker set search_path='' as $$
declare r hotel_private.pi07_requests%rowtype; snap numeric; rid uuid;
begin
 if c is null or a is null or key is null or loc is null or it is null or lot is null or
    k is null or k not in ('issue','transfer','count','waste','expiry_writeoff','reserve') or q is null or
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
 if k='expiry_writeoff' and not exists(select 1 from hotel_private.stock_lots b where b.company_id=c and b.item_id=it and b.code=lot and b.expires_on<current_date) then
  raise exception 'lot_not_expired' using errcode='23514';end if;
 if k='count' then
  select coalesce(sum(on_hand),0) into snap from hotel_private.pi07_legs
  where company_id=c and location_id=loc and item_id=it and lot_key=lot;
 end if;
 insert into hotel_private.pi07_requests(company_id,request_key,kind,location_id,destination_id,item_id,lot_key,
 department_id,quantity,snapshot,reason,created_by,count_mode)
 values(c,key,k,loc,dest,it,lot,dept,q,snap,btrim(why),a,case when k='count' then coalesce(mode,'periodic') end) returning id into rid;
 return rid;
end $$;

create or replace function hotel_private.pi07_submit_guest_consumption(c uuid,p uuid,a uuid,key uuid,ticket uuid,loc uuid,it uuid,lot text,dept uuid,factor numeric,why text)
returns uuid language plpgsql security invoker set search_path='' as $$
declare src hotel_private.guest_consumption_events%rowtype; r hotel_private.pi07_requests%rowtype; q numeric; rid uuid;
begin
 if a is distinct from auth.uid() or not hotel_private.stock_scope(c,p) or key is null or ticket is null or loc is null or it is null or lot is null or dept is null
 or factor is null or factor<=0 or factor>=1000000000000 or scale(factor)>6 or why is null
 or length(btrim(why)) not between 1 and 500 or why ~ '[[:cntrl:]]' then
  raise exception 'invalid_consumption_request' using errcode='22023';end if;
 if current_setting('transaction_isolation') <> 'read committed' then raise exception 'pi07_requires_read_committed' using errcode='25000';end if;
 perform pg_advisory_xact_lock(hashtextextended('pi07:'||c::text,0));
 select * into src from hotel_private.guest_consumption_events e where e.ticket=pi07_submit_guest_consumption.ticket and e.company_id=c and e.property_id=p;
 if not found or not exists(select 1 from hotel_private.stock_locations l join hotel_private.stock_warehouses w on w.company_id=l.company_id and w.id=l.warehouse_id
   where l.company_id=c and l.id=loc and w.property_id=p)
 or hotel_private.pi07_can_act(c,a,loc,dept,'submit') is distinct from true
 or hotel_private.pi07_master_allows(c,loc,it,lot) is distinct from true
 then raise exception 'scope_forbidden' using errcode='42501';end if;
 q:=src.qty*factor;
 if q<=0 or q>=1000000000000 then raise exception 'invalid_quantity' using errcode='22023';end if;
 select * into r from hotel_private.pi07_requests x where x.company_id=c and x.request_key=key;
 if found then
  if row(r.created_by,r.kind,r.guest_ticket,r.location_id,r.item_id,r.lot_key,r.department_id,r.quantity,r.consumption_factor,r.reason)
   is distinct from row(a,'consumption'::text,ticket,loc,it,lot,dept,q,factor,btrim(why))
  then raise exception 'request_replay_conflict' using errcode='23505';end if;
  return r.id;
 end if;
 if exists(select 1 from hotel_private.guest_menu m where m.id=src.menu_item and m.kind='cafe')
 and not exists(select 1 from hotel_private.stock_items i where i.company_id=c and i.id=it and i.cafe_consumable) then
  raise exception 'cafe_stock_policy_required' using errcode='23514';end if;
 if exists(select from hotel_private.pi07_requests x where x.guest_ticket=ticket and x.status<>'rejected')
 or exists(select from hotel_private.pi07_events e where e.company_id=c and e.source_kind='consumption' and e.source_id=ticket)
 then raise exception 'guest_stock_already_linked' using errcode='23505';end if;
 insert into hotel_private.pi07_requests(company_id,request_key,kind,guest_ticket,consumption_factor,location_id,item_id,lot_key,department_id,quantity,reason,created_by)
 values(c,key,'consumption',ticket,factor,loc,it,lot,dept,q,btrim(why),a) returning id into rid;
 return rid;
end $$;

create or replace function hotel_private.pi07_transition(c uuid,a uuid,rid uuid,key uuid,op text,why text,receive_qty numeric default null)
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
  movement:=case when r.kind='expiry_writeoff' then 'waste' else r.kind end; next_status:='posted';
  if r.kind='expiry_writeoff' and not exists(select 1 from hotel_private.stock_lots b
    where b.company_id=c and b.item_id=r.item_id and b.code=r.lot_key and b.expires_on<current_date) then
   raise exception 'lot_not_expired' using errcode='23514';end if;
  if r.kind='consumption' and exists(select 1 from hotel_private.guest_consumption_events g join hotel_private.guest_menu m on m.id=g.menu_item
    where g.ticket=r.guest_ticket and g.company_id=c and m.kind='cafe')
   and not exists(select 1 from hotel_private.stock_items i where i.company_id=c and i.id=r.item_id and i.cafe_consumable) then
   raise exception 'cafe_stock_policy_required' using errcode='23514';end if;
  if r.kind in ('issue','reserve','consumption') and hotel_private.pi07_issuable(c,r.item_id,r.lot_key) is distinct from true then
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
 if legs is not null then eid:=hotel_private.pi07_post(c,movement,case when r.kind='consumption' then r.guest_ticket else key end,a,why,legs,r.reviewed_by,r.reversal_event_id); end if;
 update hotel_private.pi07_requests set status=next_status,received_quantity=received_quantity+coalesce(actual_received,0) where company_id=c and id=rid;
 insert into hotel_private.pi07_actions(company_id,request_id,action_key,action,actor,reason,status_after,event_id,input_quantity)
 values(c,rid,key,op,a,btrim(why),next_status,eid,receive_qty);
 return next_status;
end $$;

create or replace function hotel_private.pi07_read(c uuid,p uuid,kind text,term text,page int) returns jsonb
language plpgsql security definer set search_path='' as $$
declare a uuid:=auth.uid(); rows jsonb; requested_kind text:=kind; needle text:=lower(btrim(term));
begin
 if not hotel_private.stock_scope(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if kind is null or kind not in ('requests','balances','events','items','locations','lots','departments','guestSources') or
 page is null or page not between 0 and 10000 or term is null or length(term)>100
 then raise exception 'invalid_query' using errcode='22023'; end if;
 with records as (
 select r.created_at::text||r.id::text as sort,
 jsonb_build_object('id',r.id,'kind',r.kind,'status',r.status,'quantity',r.quantity::text,'received',r.received_quantity::text,'countMode',r.count_mode,'reason',r.reason,
 'item',it.sku,'location',loc.code,'destination',dst.code,'createdAt',r.created_at::text,
 'guestTicket',r.guest_ticket,'quantityPerUnit',r.consumption_factor::text,
 'guestService',(select m.title from hotel_private.guest_consumption_events g join hotel_private.guest_menu m on m.id=g.menu_item where g.ticket=r.guest_ticket),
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
 'onHand',(b.available+b.reserved+b.quarantined+b.damaged)::text,'expiresOn',lot.expires_on::text,
 'expired',coalesce(lot.expires_on<current_date,false),'usable',(case when lot.expires_on<current_date then 0 else b.available end)::text,
 'cafeConsumable',it.cafe_consumable)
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
 select it.sku||it.id::text,jsonb_build_object('id',it.id,'labelAr',it.sku||' — '||it.name_ar,'labelEn',it.sku||' — '||it.name_en,'tracking',it.tracking,'cafeConsumable',it.cafe_consumable)
 from hotel_private.stock_items it where requested_kind='items' and it.company_id=c and it.active and it.item_type='stock'
 union all
 select w.code||loc.code||loc.id::text,jsonb_build_object('id',loc.id,'labelAr',w.code||' / '||loc.name_ar,'labelEn',w.code||' / '||loc.name_en,
 'sourceAllowed',hotel_private.stock_location_visible(c,p,loc.id),'propertyId',w.property_id)
 from hotel_private.stock_locations loc join hotel_private.stock_warehouses w on w.company_id=loc.company_id and w.id=loc.warehouse_id
 where requested_kind='locations' and loc.company_id=c and hotel_private.pi07_can_act(c,a,loc.id,null,'read')
 union all
 select lot.code||lot.id::text,jsonb_build_object('id',lot.code,'labelAr',lot.code,'labelEn',lot.code,'itemId',lot.item_id,'expiresOn',lot.expires_on::text,'expired',coalesce(lot.expires_on<current_date,false))
 from hotel_private.stock_lots lot where requested_kind='lots' and lot.company_id=c
 and exists(select 1 from hotel_private.stock_items i where i.company_id=c and i.id=lot.item_id and i.active and i.item_type='stock')
 union all
 select dep.code||dep.id::text,jsonb_build_object('id',dep.id,'labelAr',dep.name,'labelEn',dep.name,'propertyId',dep.property_id)
 from public.hotel_departments dep where requested_kind='departments' and dep.company_id=c and dep.property_id=p and dep.active
 union all
 select g.occurred_at::text||g.ticket::text,jsonb_build_object('id',g.ticket,'labelAr',m.title||' × '||g.qty::text,'labelEn',m.title||' × '||g.qty::text,
 'quantity',g.qty::text,'kind',m.kind,'createdAt',g.occurred_at::text,
 'status',coalesce((select r.status from hotel_private.pi07_requests r where r.guest_ticket=g.ticket and r.status<>'rejected'),'unlinked'))
 from hotel_private.guest_consumption_events g join hotel_private.guest_menu m on m.id=g.menu_item
 where requested_kind='guestSources' and g.company_id=c and g.property_id=p
 )
 select coalesce(jsonb_agg(q.data order by q.sort desc),'[]'::jsonb) into rows
 from(select data,sort from records where needle='' or strpos(lower(data::text),needle)>0 order by sort desc limit 51 offset page*50) q;
 return jsonb_build_object('companyId',c,'propertyId',p,'kind',kind,'page',page,'more',jsonb_array_length(rows)>50,'items',rows-50);
end $$;

commit;

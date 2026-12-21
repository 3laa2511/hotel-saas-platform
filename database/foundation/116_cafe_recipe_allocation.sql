-- Reserve exact recipe ingredients on order acceptance; finalize stock consumption
-- at the staff dispatch boundary. Guest cancellation releases untouched allocations.
begin;
create table hotel_private.cafe_recipe_versions(
 id uuid primary key,company_id uuid not null,property_id uuid not null,menu_item uuid not null references hotel_private.guest_menu(id),
 version int not null check(version>0),created_by uuid not null,created_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,menu_item,version),unique(company_id,id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 foreign key(company_id,created_by) references public.hotel_memberships(company_id,user_id)
);
create table hotel_private.cafe_recipe_lines(
 company_id uuid not null,recipe_id uuid not null,item_id uuid not null,location_id uuid not null,
 quantity numeric(18,6) not null check(quantity>0),primary key(recipe_id,item_id),
 foreign key(company_id,recipe_id) references hotel_private.cafe_recipe_versions(company_id,id),
 foreign key(company_id,item_id) references hotel_private.stock_items(company_id,id),
 foreign key(company_id,location_id) references hotel_private.stock_locations(company_id,id)
);
create table hotel_private.cafe_stock_orders(
 ticket uuid primary key references hotel_private.guest_tickets(id),company_id uuid not null,property_id uuid not null,recipe_id uuid not null,
 state text not null check(state in ('held','released','consumed')),held_at timestamptz not null default clock_timestamp(),resolved_at timestamptz,
 resolved_by uuid,event_id uuid,unique(company_id,ticket),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 foreign key(company_id,recipe_id) references hotel_private.cafe_recipe_versions(company_id,id),
 foreign key(company_id,event_id) references hotel_private.pi07_events(company_id,id),
 check((state='held')=(resolved_at is null)),check((state='consumed')=(event_id is not null))
);
create table hotel_private.cafe_stock_allocations(
 company_id uuid not null,ticket uuid not null,location_id uuid not null,item_id uuid not null,lot_key text not null,
 quantity numeric(18,6) not null check(quantity>0),primary key(ticket,location_id,item_id,lot_key),
 foreign key(company_id,ticket) references hotel_private.cafe_stock_orders(company_id,ticket),
 foreign key(company_id,item_id) references hotel_private.stock_items(company_id,id),
 foreign key(company_id,location_id) references hotel_private.stock_locations(company_id,id)
);
create index cafe_allocated_position on hotel_private.cafe_stock_allocations(company_id,location_id,item_id,lot_key);
create index cafe_held_orders on hotel_private.cafe_stock_orders(company_id,state,ticket);
do $$ declare t text;begin foreach t in array array['cafe_recipe_versions','cafe_recipe_lines','cafe_stock_orders','cafe_stock_allocations'] loop
 execute format('alter table hotel_private.%I enable row level security',t);
 execute format('revoke all on hotel_private.%I from public,anon,authenticated,service_role',t);
end loop;end $$;
create trigger cafe_recipe_versions_immutable before update or delete or truncate on hotel_private.cafe_recipe_versions for each statement execute function hotel_private.pi07_immutable();
create trigger cafe_recipe_lines_immutable before update or delete or truncate on hotel_private.cafe_recipe_lines for each statement execute function hotel_private.pi07_immutable();
create trigger cafe_stock_allocations_immutable before update or delete or truncate on hotel_private.cafe_stock_allocations for each statement execute function hotel_private.pi07_immutable();

create view hotel_private.cafe_held_positions with (security_invoker=true) as
 select l.company_id,l.location_id,l.item_id,l.lot_key,sum(l.quantity) as held
 from hotel_private.cafe_stock_allocations l join hotel_private.cafe_stock_orders o on o.company_id=l.company_id and o.ticket=l.ticket
 where o.state='held' group by l.company_id,l.location_id,l.item_id,l.lot_key;
revoke all on hotel_private.cafe_held_positions from public,anon,authenticated,service_role;

-- Reserved commitments are not physical movements. Keep one physical ledger and
-- expose net availability to every stock consumer and reporting view.
create or replace view hotel_private.pi07_balances with (security_invoker=true) as
 select b.company_id,b.location_id,b.item_id,coalesce(l.code,'') as lot_key,
 b.available+b.reserved+b.quarantined+b.damaged as on_hand,
 b.reserved+coalesce(h.held,0) as reserved,b.available-coalesce(h.held,0) as available,b.in_transit
 from hotel_private.stock_balances b left join hotel_private.stock_lots l on l.company_id=b.company_id and l.item_id=b.item_id and l.id=b.lot_id
 left join hotel_private.cafe_held_positions h on h.company_id=b.company_id and h.location_id=b.location_id and h.item_id=b.item_id and h.lot_key=coalesce(l.code,'');
revoke all on hotel_private.pi07_balances from public,anon,authenticated,service_role;

create function hotel_private.cafe_recipe_capacity(c uuid,p uuid,m uuid) returns int language sql stable security invoker set search_path='' as $$
 with latest as (select id from hotel_private.cafe_recipe_versions where company_id=c and property_id=p and menu_item=m order by version desc limit 1),
 limits as (select case when not i.active or not i.cafe_consumable then 0 else floor(coalesce(sum(b.available) filter(where hotel_private.pi07_issuable(c,l.item_id,b.lot_key)),0)/l.quantity) end as cap
 from latest join hotel_private.cafe_recipe_lines l on l.recipe_id=latest.id
 join hotel_private.stock_items i on i.company_id=c and i.id=l.item_id
 left join hotel_private.pi07_balances b on b.company_id=c and b.item_id=l.item_id and b.location_id=l.location_id
 group by l.item_id,l.location_id,l.quantity,i.active,i.cafe_consumable)
 select greatest(0,least(999,coalesce(min(cap),0)))::int from limits
$$;
revoke all on function hotel_private.cafe_recipe_capacity(uuid,uuid,uuid) from public,anon,authenticated,service_role;

create function hotel_private.cafe_recipe_command(c uuid,p uuid,b jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare a uuid:=auth.uid(); op text:=b->>'action'; m uuid; req uuid; ver int; prior hotel_private.cafe_recipe_versions%rowtype;
begin
 if a is null or not hotel_private.stock_manager(c,p) then raise insufficient_privilege;end if;
 if jsonb_typeof(b) is distinct from 'object' or octet_length(b::text)>12000 then raise invalid_parameter_value;end if;
 if op='read' then
  return jsonb_build_object('companyId',c,'propertyId',p,
  'menu',coalesce((select jsonb_agg(x) from (select m0.id,m0.title,m0.active,hotel_private.cafe_recipe_capacity(c,p,m0.id) capacity,
   coalesce((select v.version from hotel_private.cafe_recipe_versions v where v.company_id=c and v.property_id=p and v.menu_item=m0.id order by v.version desc limit 1),0) version,
   coalesce((select jsonb_agg(jsonb_build_object('itemId',l.item_id,'locationId',l.location_id,'quantity',l.quantity::text) order by l.item_id)
      from hotel_private.cafe_recipe_lines l where l.recipe_id=(select v.id from hotel_private.cafe_recipe_versions v where v.company_id=c and v.property_id=p and v.menu_item=m0.id order by v.version desc limit 1)),'[]') lines
   from hotel_private.guest_menu m0 where m0.company_id=c and m0.property_id=p and m0.kind='cafe' order by m0.title limit 200) x),'[]'),
  'items',coalesce((select jsonb_agg(x) from (select i.id,i.sku||' / '||i.name_ar as "nameAr",i.sku||' / '||i.name_en as "nameEn",u.code as unit
   from hotel_private.stock_items i join hotel_private.stock_units u on u.company_id=i.company_id and u.id=i.base_unit_id where i.company_id=c and i.active and i.cafe_consumable order by i.sku limit 500) x),'[]'),
  'locations',coalesce((select jsonb_agg(x) from (select l.id,w.code||' / '||l.code as name from hotel_private.stock_locations l join hotel_private.stock_warehouses w on w.company_id=l.company_id and w.id=l.warehouse_id where l.company_id=c and w.property_id=p order by w.code,l.code limit 500) x),'[]'));
 end if;
 m:=(b->>'menuId')::uuid;req:=(b->>'requestId')::uuid;ver:=(b->>'version')::int;
 if op<>'save' or m is null or req is null or ver is null or current_setting('transaction_isolation')<>'read committed'
 or jsonb_typeof(b->'lines') is distinct from 'array' or jsonb_array_length(b->'lines') not between 1 and 20
 or exists(select 1 from jsonb_array_elements(b->'lines') j where jsonb_typeof(j->'itemId') is distinct from 'string' or jsonb_typeof(j->'locationId') is distinct from 'string' or jsonb_typeof(j->'quantity') is distinct from 'string' or j->>'quantity' !~ '^(0|[1-9][0-9]{0,11})([.][0-9]{1,6})?$' or (j->>'quantity')::numeric<=0)
 or (select count(distinct j->>'itemId') from jsonb_array_elements(b->'lines') j)<>jsonb_array_length(b->'lines')
 then raise invalid_parameter_value;end if;
 perform pg_advisory_xact_lock(hashtextextended('pi07:'||c::text,0));
 select * into prior from hotel_private.cafe_recipe_versions where id=req;
 if found then
  if prior.company_id<>c or prior.property_id<>p or prior.menu_item<>m or prior.version<>ver+1 or prior.created_by<>a or
   exists(select 1 from jsonb_array_elements(b->'lines') j where not exists(select 1 from hotel_private.cafe_recipe_lines l where l.recipe_id=req and l.item_id=(j->>'itemId')::uuid and l.location_id=(j->>'locationId')::uuid and l.quantity=(j->>'quantity')::numeric))
   or (select count(*) from hotel_private.cafe_recipe_lines l where l.recipe_id=req)<>jsonb_array_length(b->'lines') then raise exception 'recipe_replay_conflict' using errcode='23505';end if;
  return jsonb_build_object('id',req);
 end if;
 if not exists(select 1 from hotel_private.guest_menu where id=m and company_id=c and property_id=p and kind='cafe')
 or ver<>coalesce((select max(v.version) from hotel_private.cafe_recipe_versions v where v.company_id=c and v.property_id=p and v.menu_item=m),0)
 or exists(select 1 from jsonb_array_elements(b->'lines') j where not exists(select 1 from hotel_private.stock_items i where i.company_id=c and i.id=(j->>'itemId')::uuid and i.active and i.cafe_consumable)
   or not exists(select 1 from hotel_private.stock_locations l join hotel_private.stock_warehouses w on w.company_id=l.company_id and w.id=l.warehouse_id where l.company_id=c and l.id=(j->>'locationId')::uuid and w.property_id=p))
 then raise invalid_parameter_value;end if;
 insert into hotel_private.cafe_recipe_versions(id,company_id,property_id,menu_item,version,created_by) values(req,c,p,m,ver+1,a);
 insert into hotel_private.cafe_recipe_lines select c,req,(j->>'itemId')::uuid,(j->>'locationId')::uuid,(j->>'quantity')::numeric from jsonb_array_elements(b->'lines') j;
 return jsonb_build_object('id',req);
end $$;
create function public.hotel_cafe_recipe(c uuid,p uuid,b jsonb) returns jsonb language sql security invoker set search_path='' as $$select hotel_private.cafe_recipe_command(c,p,b)$$;
revoke all on function hotel_private.cafe_recipe_command(uuid,uuid,jsonb),public.hotel_cafe_recipe(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function hotel_private.cafe_recipe_command(uuid,uuid,jsonb),public.hotel_cafe_recipe(uuid,uuid,jsonb) to authenticated;

create function hotel_private.cafe_hold_order(c uuid,p uuid,t uuid) returns void language plpgsql security invoker set search_path='' as $$
declare k hotel_private.guest_tickets%rowtype; recipe hotel_private.cafe_recipe_versions%rowtype; ingredient record; bucket record; need numeric; take numeric; n int:=0;
begin
 -- Called only after the authorized guest service transition, under the company stock lock.
 select g.* into strict k from hotel_private.guest_tickets g join hotel_private.reservation_stays s on s.reservation_id=g.res where g.id=t and s.company_id=c and s.property_id=p and g.kind='cafe';
 if exists(select 1 from hotel_private.cafe_stock_orders o where o.ticket=t) then return;end if;
 select * into recipe from hotel_private.cafe_recipe_versions v where v.company_id=c and v.property_id=p and v.menu_item=k.item order by v.version desc limit 1;
 if not found or hotel_private.cafe_recipe_capacity(c,p,k.item)<k.qty then raise exception 'cafe_stock_unavailable' using errcode='23514';end if;
 insert into hotel_private.cafe_stock_orders(ticket,company_id,property_id,recipe_id,state) values(t,c,p,recipe.id,'held');
 for ingredient in select * from hotel_private.cafe_recipe_lines l where l.recipe_id=recipe.id order by l.item_id loop
  need:=ingredient.quantity*k.qty;
  if need>=1000000000000 then raise invalid_parameter_value;end if;
  for bucket in select b.lot_key,b.available from hotel_private.pi07_balances b left join hotel_private.stock_lots l on l.company_id=b.company_id and l.item_id=b.item_id and l.code=b.lot_key
   where b.company_id=c and b.location_id=ingredient.location_id and b.item_id=ingredient.item_id and b.available>0 and hotel_private.pi07_issuable(c,b.item_id,b.lot_key)
   order by l.expires_on nulls last,b.lot_key loop
   take:=least(need,bucket.available);
   if take>0 then
    n:=n+1;if n>100 then raise exception 'too_many_recipe_lots' using errcode='23514';end if;
    insert into hotel_private.cafe_stock_allocations values(c,t,ingredient.location_id,ingredient.item_id,bucket.lot_key,take);
    need:=need-take;
   end if;
   exit when need=0;
  end loop;
  if need>0 then raise exception 'cafe_stock_unavailable' using errcode='23514';end if;
 end loop;
 if n=0 then raise invalid_parameter_value;end if;
end $$;
revoke all on function hotel_private.cafe_hold_order(uuid,uuid,uuid) from public,anon,authenticated,service_role;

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
  if oh+x.on_hand<0 or rs+x.reserved<0 or rs+x.reserved>oh+x.on_hand or tr+x.transit<0
   or oh+x.on_hand-rs-x.reserved<coalesce((select h.held from hotel_private.cafe_held_positions h where h.company_id=c and h.location_id=x.location_id and h.item_id=x.item_id and h.lot_key=x.lot_key),0) then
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
 'item',it.sku,'location',loc.code,'lot',lot.code,'available',(b.available-coalesce(h.held,0))::text,'reserved',(b.reserved+coalesce(h.held,0))::text,'cafeHeld',coalesce(h.held,0)::text,
 'quarantined',b.quarantined::text,'damaged',b.damaged::text,'inTransit',b.in_transit::text,
 'onHand',(b.available+b.reserved+b.quarantined+b.damaged)::text,'expiresOn',lot.expires_on::text,
 'expired',coalesce(lot.expires_on<current_date,false),'usable',(case when lot.expires_on<current_date then 0 else b.available-coalesce(h.held,0) end)::text,
 'cafeConsumable',it.cafe_consumable)
 from hotel_private.stock_balances b join hotel_private.stock_items it on it.company_id=b.company_id and it.id=b.item_id
 join hotel_private.stock_locations loc on loc.company_id=b.company_id and loc.id=b.location_id
 left join hotel_private.stock_lots lot on lot.company_id=b.company_id and lot.item_id=b.item_id and lot.id=b.lot_id
 left join hotel_private.cafe_held_positions h on h.company_id=b.company_id and h.location_id=b.location_id and h.item_id=b.item_id and h.lot_key=coalesce(lot.code,'')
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
 'status',case when exists(select 1 from hotel_private.cafe_stock_orders co where co.ticket=g.ticket and co.state='consumed') then 'posted' else coalesce((select r.status from hotel_private.pi07_requests r where r.guest_ticket=g.ticket and r.status<>'rejected'),'unlinked') end)
 from hotel_private.guest_consumption_events g join hotel_private.guest_menu m on m.id=g.menu_item
 where requested_kind='guestSources' and g.company_id=c and g.property_id=p
 )
 select coalesce(jsonb_agg(q.data order by q.sort desc),'[]'::jsonb) into rows
 from(select data,sort from records where needle='' or strpos(lower(data::text),needle)>0 order by sort desc limit 51 offset page*50) q;
 return jsonb_build_object('companyId',c,'propertyId',p,'kind',kind,'page',page,'more',jsonb_array_length(rows)>50,'items',rows-50);
end $$;

-- Preserve the original authorization, ticket, settlement and folio flow. A failed
-- reservation or posting aborts the ticket transition in the same transaction.
alter function hotel_private.guest_services(uuid,uuid,jsonb) rename to guest_services_v106;
revoke all on function hotel_private.guest_services_v106(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
create function hotel_private.guest_services(c uuid,p uuid,d jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb; op text:=d->>'op'; t uuid; k hotel_private.guest_tickets%rowtype; o hotel_private.cafe_stock_orders%rowtype; legs jsonb; manager uuid; eid uuid;
begin
 if auth.uid() is null or not hotel_private.branch_session(c,p,null) then raise insufficient_privilege;end if;
 if op in ('request','approve','reject','cancel','dispatch','fail','menu','toggle') then
  if current_setting('transaction_isolation')<>'read committed' then raise invalid_parameter_value;end if;
  perform pg_advisory_xact_lock(hashtextextended('pi07:'||c::text,0));
 end if;
 result:=hotel_private.guest_services_v106(c,p,d);
 if op='view' then
  return result||jsonb_build_object('menu',coalesce((select jsonb_agg(j||jsonb_build_object('stockAvailable',case when j->>'kind'='cafe' then hotel_private.cafe_recipe_capacity(c,p,(j->>'id')::uuid) else null end)) from jsonb_array_elements(result->'menu') j),'[]'));
 end if;
 if op not in ('request','approve','reject','cancel','dispatch','fail') then return result;end if;
 t:=(result->>'id')::uuid;
 select g.* into k from hotel_private.guest_tickets g join hotel_private.reservation_stays s on s.reservation_id=g.res where g.id=t and s.company_id=c and s.property_id=p and g.kind='cafe';
 if not found then return result;end if;
 if op in ('request','approve') and k.state='open' then
  perform hotel_private.cafe_hold_order(c,p,t);
 elsif op in ('reject','cancel') and k.state='rejected' then
  update hotel_private.cafe_stock_orders set state='released',resolved_at=clock_timestamp(),resolved_by=auth.uid() where ticket=t and company_id=c and state='held';
 elsif op='dispatch' and k.state='sent' then
  -- A legacy yet-undispatched ticket may be allocated at this point; already sent
  -- or historically delivered tickets never receive a retroactive automatic debit.
  perform hotel_private.cafe_hold_order(c,p,t);
  select * into strict o from hotel_private.cafe_stock_orders where ticket=t and company_id=c and property_id=p for update;
  if o.state<>'held' then raise invalid_parameter_value;end if;
  if exists(select 1 from hotel_private.cafe_stock_allocations l where l.ticket=t and hotel_private.pi07_issuable(c,l.item_id,l.lot_key) is distinct from true) then raise exception 'cafe_lot_expired' using errcode='23514';end if;
  select v.created_by into strict manager from hotel_private.cafe_recipe_versions v where v.company_id=c and v.id=o.recipe_id;
  select jsonb_agg(hotel_private.pi07_leg(location_id,item_id,lot_key,-quantity,0,0) order by location_id,item_id,lot_key) into legs from hotel_private.cafe_stock_allocations where ticket=t and company_id=c;
  -- Release the held commitment immediately before the atomic physical debit.
  update hotel_private.cafe_stock_orders set state='released',resolved_at=clock_timestamp(),resolved_by=auth.uid() where ticket=t;
  eid:=hotel_private.pi07_post(c,'consumption',t,auth.uid(),'Café recipe prepared and dispatched',legs,manager);
  update hotel_private.cafe_stock_orders set state='consumed',event_id=eid where ticket=t;
 end if;
 return result;
end $$;
create or replace function public.hotel_guest_services(c uuid,p uuid,d jsonb) returns jsonb
language sql security invoker set search_path='' as $$select hotel_private.guest_services(c,p,d)$$;
revoke all on function hotel_private.guest_services(uuid,uuid,jsonb),public.hotel_guest_services(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function hotel_private.guest_services(uuid,uuid,jsonb),public.hotel_guest_services(uuid,uuid,jsonb) to authenticated;
commit;

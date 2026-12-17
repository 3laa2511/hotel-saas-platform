-- PI-05: canonical company stock master. No hosted application, opening balances or movement RPC.
begin;
create table hotel_private.stock_categories (
 company_id uuid not null references public.hotel_companies(id), id uuid not null default gen_random_uuid(),
 code text not null check(code ~ '^[A-Z0-9][A-Z0-9_-]{0,63}$'), name_ar text not null check(length(btrim(name_ar)) between 1 and 160),
 name_en text not null check(length(btrim(name_en)) between 1 and 160),
 primary key(company_id,id), unique(company_id,code)
);
create table hotel_private.stock_units (
 company_id uuid not null references public.hotel_companies(id), id uuid not null default gen_random_uuid(),
 code text not null check(code ~ '^[A-Z0-9][A-Z0-9_-]{0,63}$'), name_ar text not null check(length(btrim(name_ar)) between 1 and 160),
 name_en text not null check(length(btrim(name_en)) between 1 and 160),
 dimension text not null check(dimension in ('count','mass','volume','length')),
 primary key(company_id,id), unique(company_id,code), unique(company_id,id,dimension)
);
create table hotel_private.stock_items (
 company_id uuid not null references public.hotel_companies(id), id uuid not null default gen_random_uuid(),
 sku text not null check(sku ~ '^[A-Z0-9][A-Z0-9_-]{0,63}$'),
 barcode text check(barcode ~ '^[A-Z0-9][A-Z0-9_-]{0,63}$'),
 name_ar text not null check(length(btrim(name_ar)) between 1 and 160),
 name_en text not null check(length(btrim(name_en)) between 1 and 160),
 category_id uuid not null, base_unit_id uuid not null, dimension text not null,
 tracking text not null check(tracking in ('none','lot','expiry')),
 item_type text not null default 'stock' check(item_type in ('stock','service','asset')),
 check(item_type='stock' or tracking='none'),
 active boolean not null default true, version int not null default 1 check(version>0),
 primary key(company_id,id), unique(company_id,sku), unique(company_id,barcode), unique(company_id,id,dimension),
 foreign key(company_id,category_id) references hotel_private.stock_categories(company_id,id),
 foreign key(company_id,base_unit_id,dimension) references hotel_private.stock_units(company_id,id,dimension)
);
create table hotel_private.stock_item_units (
 company_id uuid not null, item_id uuid not null, unit_id uuid not null, dimension text not null,
 factor numeric(18,6) not null check(factor>0 and factor<1000000000000),
 primary key(company_id,item_id,unit_id),
 foreign key(company_id,item_id,dimension) references hotel_private.stock_items(company_id,id,dimension),
 foreign key(company_id,unit_id,dimension) references hotel_private.stock_units(company_id,id,dimension)
);
create table hotel_private.stock_warehouses (
 company_id uuid not null references public.hotel_companies(id), id uuid not null default gen_random_uuid(),
 property_id uuid, department_id uuid,
 code text not null check(code ~ '^[A-Z0-9][A-Z0-9_-]{0,63}$'),
 name_ar text not null check(length(btrim(name_ar)) between 1 and 160), name_en text not null check(length(btrim(name_en)) between 1 and 160),
 kind text not null check(kind in ('central','property','department')),
 primary key(company_id,id), unique(company_id,code),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 foreign key(company_id,property_id,department_id) references public.hotel_departments(company_id,property_id,id),
 check((kind='central' and property_id is null and department_id is null) or
 (kind='property' and property_id is not null and department_id is null) or
 (kind='department' and property_id is not null and department_id is not null))
);
create table hotel_private.stock_locations (
 company_id uuid not null, id uuid not null default gen_random_uuid(), warehouse_id uuid not null, parent_id uuid,
 code text not null check(code ~ '^[A-Z0-9][A-Z0-9_-]{0,63}$'),
 name_ar text not null check(length(btrim(name_ar)) between 1 and 160), name_en text not null check(length(btrim(name_en)) between 1 and 160),
 primary key(company_id,id), unique(company_id,warehouse_id,id), unique(company_id,warehouse_id,code),
 foreign key(company_id,warehouse_id) references hotel_private.stock_warehouses(company_id,id),
 foreign key(company_id,warehouse_id,parent_id) references hotel_private.stock_locations(company_id,warehouse_id,id),
 check(parent_id is distinct from id)
);
create table hotel_private.stock_policies (
 company_id uuid not null, item_id uuid not null, location_id uuid not null,
 minimum numeric(18,6) not null, reorder_point numeric(18,6) not null, maximum numeric(18,6) not null,
 version int not null default 1 check(version>0),
 primary key(company_id,item_id,location_id),
 foreign key(company_id,item_id) references hotel_private.stock_items(company_id,id),
 foreign key(company_id,location_id) references hotel_private.stock_locations(company_id,id),
 check(minimum>=0 and minimum<=reorder_point and reorder_point<=maximum and maximum<1000000000000)
);
create table hotel_private.stock_lots (
 company_id uuid not null, id uuid not null default gen_random_uuid(), item_id uuid not null,
 code text not null check(code ~ '^[A-Z0-9][A-Z0-9_-]{0,63}$'), expires_on date check(isfinite(expires_on)),
 primary key(company_id,id), unique(company_id,item_id,id), unique(company_id,item_id,code),
 foreign key(company_id,item_id) references hotel_private.stock_items(company_id,id)
);
-- No ledger table here: PI-07 owns the single movement event/leg candidate.
-- This adapter resolves the real ledger lazily, never returns fabricated zero stock.
create function hotel_private.stock_balance_rows(c uuid)
returns table(company_id uuid,location_id uuid,item_id uuid,lot_key text,on_hand numeric,reserved numeric,available numeric,in_transit numeric)
language plpgsql stable security invoker set search_path='' as $$
begin
 if to_regclass('hotel_private.pi07_balances') is null then
  raise exception 'stock_ledger_not_integrated' using errcode='0A000';
 end if;
 return query execute 'select company_id,location_id,item_id,lot_key,on_hand,reserved,available,in_transit from hotel_private.pi07_balances where company_id=$1' using c;
end $$;
revoke all on function hotel_private.stock_balance_rows(uuid) from public,anon,authenticated;
create table hotel_private.stock_master_events (
 company_id uuid not null, request_id uuid not null, property_id uuid not null, actor_id uuid not null,
 entity text not null, payload jsonb not null, occurred_at timestamptz not null default clock_timestamp(),
 primary key(company_id,request_id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 foreign key(company_id,actor_id) references public.hotel_memberships(company_id,user_id)
);
do $$ declare t text; begin
 foreach t in array array['stock_categories','stock_units','stock_items','stock_item_units','stock_warehouses','stock_locations','stock_policies','stock_lots','stock_master_events'] loop
 execute format('alter table hotel_private.%I enable row level security',t);
 execute format('revoke all on hotel_private.%I from public,anon,authenticated',t);
 if exists(select 1 from pg_roles where rolname='service_role') then execute format('revoke all on hotel_private.%I from service_role',t); end if;
 end loop;
end $$;
revoke all on hotel_private.stock_balances from public,anon,authenticated;
do $ begin if exists(select 1 from pg_roles where rolname='service_role') then execute 'revoke all on hotel_private.stock_balances from service_role'; end if;end $;

create function hotel_private.stock_scope(c uuid,p uuid) returns boolean language sql stable security invoker set search_path='' as $$
 select hotel_private.current_session_exists() and exists(select 1 from public.hotel_properties h where h.company_id=c and h.id=p and h.active)
 and (hotel_private.supplier_governor(c) or hotel_private.supplier_operator(c,p))
$$;
create function hotel_private.stock_location_visible(c uuid,p uuid,l uuid) returns boolean language sql stable security invoker set search_path='' as $$
 select exists(select 1 from hotel_private.stock_locations x join hotel_private.stock_warehouses w on w.company_id=x.company_id and w.id=x.warehouse_id
 where x.company_id=c and x.id=l and (hotel_private.supplier_governor(c) or w.property_id=p))
$$;
create function hotel_private.stock_master_read(c uuid,p uuid,requested_kind text,term text,page int) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare rows jsonb; needle text:=lower(btrim(term)); governor boolean:=hotel_private.supplier_governor(c);
begin
 if not hotel_private.stock_scope(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if term is null or length(term)>100 or page is null or page not between 0 and 10000 then raise exception 'invalid_query' using errcode='22023';end if;
 if requested_kind in ('reorder','balance') then
  if to_regclass('hotel_private.pi07_balances') is null then raise exception 'stock_ledger_not_integrated' using errcode='0A000';end if;
  with ledger as materialized (select * from hotel_private.stock_balance_rows(c)), records as (
   select jsonb_build_object('item_id',x.item_id,'location_id',x.location_id,'available',coalesce(sum(b.available),0)::text,'reserved',coalesce(sum(b.reserved),0)::text,'minimum',x.minimum::text,'maximum',x.maximum::text,'reorder_point',x.reorder_point::text,'low_stock',coalesce(sum(b.available),0)<=x.reorder_point) data
    from hotel_private.stock_policies x left join ledger b using(company_id,item_id,location_id)
    where requested_kind='reorder' and x.company_id=c and hotel_private.stock_location_visible(c,p,x.location_id)
    group by x.company_id,x.item_id,x.location_id,x.minimum,x.maximum,x.reorder_point
   union all
   select jsonb_build_object('item_id',x.item_id,'location_id',x.location_id,'lot_id',l.id,'on_hand',x.on_hand::text,'available',x.available::text,'reserved',x.reserved::text,'in_transit',x.in_transit::text,'expired',coalesce(l.expires_on<current_date,false),'expiring',coalesce(l.expires_on between current_date and current_date+30,false),'expires_on',l.expires_on)
   from ledger x left join hotel_private.stock_lots l on l.company_id=x.company_id and l.item_id=x.item_id and l.code=x.lot_key
   where requested_kind='balance' and hotel_private.stock_location_visible(c,p,x.location_id)
  )
  select coalesce(jsonb_agg(q.data order by q.data::text),'[]'::jsonb) into rows
  from (select data from records where needle='' or strpos(lower(data::text),needle)>0 order by data::text limit 51 offset page*50) q;
  return jsonb_build_object('companyId',c,'propertyId',p,'kind',requested_kind,'page',page,'canManage',governor,'more',jsonb_array_length(rows)>50,'items',rows-50);
 end if;
 -- Every branch explicitly scopes by company; warehouse-dependent data is additionally property scoped.
 with records as (
 select to_jsonb(x) - 'company_id' as data from hotel_private.stock_categories x where requested_kind='category' and x.company_id=c
 union all select to_jsonb(x)-'company_id' from hotel_private.stock_units x where requested_kind='unit' and x.company_id=c
 union all select to_jsonb(x)-'company_id' from hotel_private.stock_items x where requested_kind='item' and x.company_id=c
 union all select (to_jsonb(x)-'company_id') || jsonb_build_object('factor',x.factor::text) from hotel_private.stock_item_units x where requested_kind='conversion' and x.company_id=c
 union all select to_jsonb(x)-'company_id' from hotel_private.stock_warehouses x where requested_kind='warehouse' and x.company_id=c and (governor or x.property_id=p)
 union all select to_jsonb(x)-'company_id' from hotel_private.stock_locations x where requested_kind='location' and x.company_id=c and hotel_private.stock_location_visible(c,p,x.id)
 union all select (to_jsonb(x)-'company_id') || jsonb_build_object('minimum',x.minimum::text,'maximum',x.maximum::text,'reorder_point',x.reorder_point::text) from hotel_private.stock_policies x where requested_kind='policy' and x.company_id=c and hotel_private.stock_location_visible(c,p,x.location_id)
 union all select to_jsonb(x)-'company_id' from hotel_private.stock_lots x where requested_kind='lot' and x.company_id=c and governor
 union all select jsonb_build_object('id',x.id,'name',x.name,'code',x.code) from public.hotel_properties x where requested_kind='property' and x.company_id=c and x.active and (governor or x.id=p)
 union all select jsonb_build_object('id',x.id,'name',x.name,'code',x.code,'property_id',x.property_id) from public.hotel_departments x where requested_kind='department' and x.company_id=c and x.active and (governor or x.property_id=p)

 )
 select coalesce(jsonb_agg(q.data order by q.data::text),'[]'::jsonb) into rows
 from (select data from records where needle='' or strpos(lower(data::text),needle)>0 order by data::text limit 51 offset page*50) q;
 if requested_kind is null or requested_kind not in ('category','unit','item','conversion','warehouse','location','policy','lot','property','department','reorder','balance') then raise exception 'invalid_kind' using errcode='22023';end if;
 return jsonb_build_object('companyId',c,'propertyId',p,'kind',requested_kind,'page',page,'canManage',governor,'more',jsonb_array_length(rows)>50,'items',rows-50);
end $$;

create function hotel_private.stock_master_write(c uuid,p uuid,kind text,req uuid,d jsonb) returns uuid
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
 when 'item' then array['sku','barcode','name_ar','name_en','category_id','base_unit_id','tracking','item_type']
 when 'item_update' then array['item_id','version','name_ar','name_en','active']
 when 'conversion' then array['item_id','unit_id','factor']
 when 'warehouse' then array['code','name_ar','name_en','kind','property_id','department_id']
 when 'location' then array['code','name_ar','name_en','warehouse_id','parent_id']
 when 'policy' then array['item_id','location_id','minimum','reorder_point','maximum','version']
 when 'lot' then array['item_id','code','expires_on'] end;
 if allowed is null or exists(select 1 from jsonb_object_keys(d) k where not(k=any(allowed))) then raise exception 'invalid_payload' using errcode='22023';end if;
 if exists(select 1 from jsonb_each(d) e where e.key in ('factor','minimum','reorder_point','maximum') and (jsonb_typeof(e.value)<>'string' or (e.value#>>'{}') !~ '^[0-9]{1,12}([.][0-9]{1,6})? No stock quantity fields accepted.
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
  insert into hotel_private.stock_items(company_id,id,sku,barcode,name_ar,name_en,category_id,base_unit_id,dimension,tracking,item_type)
  values(c,req,upper(btrim(d->>'sku')),nullif(upper(btrim(d->>'barcode')),''),btrim(d->>'name_ar'),btrim(d->>'name_en'),(d->>'category_id')::uuid,base,dim,d->>'tracking',coalesce(d->>'item_type','stock'));
  insert into hotel_private.stock_item_units values(c,req,base,dim,1);
 elsif kind='item_update' then
  item:=(d->>'item_id')::uuid;expected:=(d->>'version')::int;
  update hotel_private.stock_items set name_ar=btrim(d->>'name_ar'),name_en=btrim(d->>'name_en'),active=(d->>'active')::boolean,version=version+1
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

-- Private contract adapters for PI-03/04/06/07; no direct API execution grants.
create function hotel_private.pi07_master_allows(c uuid,loc uuid,it uuid,lot_key text) returns boolean
language sql stable security invoker set search_path='' as $
 select exists(
 select 1 from hotel_private.stock_items i
 join public.hotel_companies co on co.id=i.company_id and co.active
 join hotel_private.stock_locations l on l.company_id=i.company_id and l.id=loc
 join hotel_private.stock_warehouses w on w.company_id=l.company_id and w.id=l.warehouse_id
 left join public.hotel_properties h on h.company_id=w.company_id and h.id=w.property_id
 left join public.hotel_departments d on d.company_id=w.company_id and d.property_id=w.property_id and d.id=w.department_id
 where i.company_id=c and i.id=it and i.active and i.item_type='stock'
 and (w.property_id is null or h.active) and (w.department_id is null or d.active)
 and ((i.tracking='none' and lot_key='') or (i.tracking<>'none' and exists(
 select 1 from hotel_private.stock_lots b where b.company_id=c and b.item_id=it and b.code=lot_key and (i.tracking<>'expiry' or b.expires_on is not null)))))
$;
create function hotel_private.pi07_issuable(c uuid,it uuid,lot_key text) returns boolean
language sql stable security invoker set search_path='' as $
 select exists(select 1 from hotel_private.stock_items i where i.company_id=c and i.id=it and i.active and i.item_type='stock'
 and ((i.tracking='none' and lot_key='') or (i.tracking<>'none' and exists(
 select 1 from hotel_private.stock_lots b where b.company_id=c and b.item_id=it and b.code=lot_key and
 ((b.expires_on is null and i.tracking<>'expiry') or b.expires_on>=current_date)))))
$;
create function hotel_private.pi07_authorized(c uuid,a uuid,loc uuid,dept uuid,action text) returns boolean
language sql stable security invoker set search_path='' as $
 select coalesce(a=auth.uid(),false) and hotel_private.current_session_exists() and action is not null and exists(
 select 1 from hotel_private.stock_locations l join hotel_private.stock_warehouses w on w.company_id=l.company_id and w.id=l.warehouse_id
 where l.company_id=c and l.id=loc and (hotel_private.supplier_governor(c) or
 (w.property_id is not null and hotel_private.supplier_operator(c,w.property_id)))
 and (w.property_id is null or exists(select 1 from public.hotel_properties h where h.company_id=c and h.id=w.property_id and h.active))
 and (w.department_id is null or exists(select 1 from public.hotel_departments d where d.company_id=c and d.property_id=w.property_id and d.id=w.department_id and d.active))
 and (dept is null or (w.property_id is not null and (w.department_id is null or w.department_id=dept)
 and exists(select 1 from public.hotel_departments d where d.company_id=c and d.property_id=w.property_id and d.id=dept and d.active))))
$;
-- Current receipt adapter accepts a real property destination and a pre-registered tracked lot.
-- Central receiving and in-transaction creation of newly observed lots need explicit integration approval.
create function hotel_private.pi06_validate_destination(c uuid,p uuid,item uuid,location uuid,batch text,expiry date) returns void
language plpgsql stable security invoker set search_path='' as $
declare key text:=coalesce(upper(btrim(batch)),'');
begin
 if not hotel_private.stock_scope(c,p) or not hotel_private.pi07_master_allows(c,location,item,key)
 or not exists(select 1 from hotel_private.stock_locations l join hotel_private.stock_warehouses w on w.company_id=l.company_id and w.id=l.warehouse_id
 where l.company_id=c and l.id=location and w.property_id=p)
 or (key='' and expiry is not null)
 or (key<>'' and not exists(select 1 from hotel_private.stock_lots b where b.company_id=c and b.item_id=item and b.code=key and b.expires_on is not distinct from expiry))
 then raise exception 'stock_destination_forbidden' using errcode='42501';end if;
end $;
create function hotel_private.stock_resolve_unit(c uuid,it uuid,u uuid) returns numeric
language sql stable security invoker set search_path='' as $
 select x.factor from hotel_private.stock_item_units x join hotel_private.stock_items i on i.company_id=x.company_id and i.id=x.item_id
 where x.company_id=c and x.item_id=it and x.unit_id=u and i.active
$;
revoke all on function hotel_private.pi07_master_allows(uuid,uuid,uuid,text),hotel_private.pi07_issuable(uuid,uuid,text),hotel_private.pi07_authorized(uuid,uuid,uuid,uuid,text),hotel_private.pi06_validate_destination(uuid,uuid,uuid,uuid,text,date),hotel_private.stock_resolve_unit(uuid,uuid,uuid) from public,anon,authenticated;

create function public.hotel_stock_master_read(c uuid,p uuid,kind text,term text,page int) returns jsonb language sql stable security invoker set search_path='' as $$select hotel_private.stock_master_read(c,p,kind,term,page)$$;
create function public.hotel_stock_master_write(c uuid,p uuid,kind text,req uuid,d jsonb) returns uuid language sql security invoker set search_path='' as $$select hotel_private.stock_master_write(c,p,kind,req,d)$$;
revoke all on function hotel_private.stock_scope(uuid,uuid),hotel_private.stock_location_visible(uuid,uuid,uuid),
 hotel_private.stock_master_read(uuid,uuid,text,text,int),hotel_private.stock_master_write(uuid,uuid,text,uuid,jsonb),
 public.hotel_stock_master_read(uuid,uuid,text,text,int),public.hotel_stock_master_write(uuid,uuid,text,uuid,jsonb) from public,anon,authenticated;
do $ begin if exists(select 1 from pg_roles where rolname='service_role') then execute 'revoke all on function hotel_private.stock_master_read(uuid,uuid,text,text,int),hotel_private.stock_master_write(uuid,uuid,text,uuid,jsonb),public.hotel_stock_master_read(uuid,uuid,text,text,int),public.hotel_stock_master_write(uuid,uuid,text,uuid,jsonb) from service_role'; end if;end $;
grant execute on function hotel_private.stock_master_read(uuid,uuid,text,text,int),hotel_private.stock_master_write(uuid,uuid,text,uuid,jsonb),
 public.hotel_stock_master_read(uuid,uuid,text,text,int),public.hotel_stock_master_write(uuid,uuid,text,uuid,jsonb) to authenticated;
commit;
)) then raise exception 'invalid_decimal' using errcode='22023';end if;
 if exists(select 1 from jsonb_each(d) e where e.key in ('name_ar','name_en','sku','barcode','code') and jsonb_typeof(e.value)<>'null' and (jsonb_typeof(e.value)<>'string' or (e.value#>>'{}') ~ '[[:cntrl:]]')) then raise exception 'invalid_text' using errcode='22023';end if;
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
  insert into hotel_private.stock_items(company_id,id,sku,barcode,name_ar,name_en,category_id,base_unit_id,dimension,tracking)
  values(c,req,upper(btrim(d->>'sku')),nullif(upper(btrim(d->>'barcode')),''),btrim(d->>'name_ar'),btrim(d->>'name_en'),(d->>'category_id')::uuid,base,dim,d->>'tracking');
  insert into hotel_private.stock_item_units values(c,req,base,dim,1);
 elsif kind='item_update' then
  item:=(d->>'item_id')::uuid;expected:=(d->>'version')::int;
  update hotel_private.stock_items set name_ar=btrim(d->>'name_ar'),name_en=btrim(d->>'name_en'),active=(d->>'active')::boolean,version=version+1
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
  if not hotel_private.stock_location_visible(c,p,loc) then raise exception 'scope_forbidden' using errcode='42501';end if;
  if expected=0 then
   insert into hotel_private.stock_policies(company_id,item_id,location_id,minimum,reorder_point,maximum) values(c,item,loc,(d->>'minimum')::numeric,(d->>'reorder_point')::numeric,(d->>'maximum')::numeric);
  else
   update hotel_private.stock_policies set minimum=(d->>'minimum')::numeric,reorder_point=(d->>'reorder_point')::numeric,maximum=(d->>'maximum')::numeric,version=version+1
   where company_id=c and item_id=item and location_id=loc and version=expected;
   if not found then raise exception 'stale_policy' using errcode='22023';end if;
  end if;
 elsif kind='lot' then
  item:=(d->>'item_id')::uuid;
  select x.tracking into strict tr from hotel_private.stock_items x where x.company_id=c and x.id=item and x.active;
  if tr='none' or (tr='expiry' and d->>'expires_on' is null) then raise exception 'invalid_tracking' using errcode='22023';end if;
  insert into hotel_private.stock_lots(company_id,id,item_id,code,expires_on) values(c,req,item,upper(btrim(d->>'code')),(d->>'expires_on')::date);
 end if;
 insert into hotel_private.stock_master_events(company_id,request_id,property_id,actor_id,entity,payload) values(c,req,p,auth.uid(),kind,d);
 return req;
end $$;
create function public.hotel_stock_master_read(c uuid,p uuid,kind text,term text,page int) returns jsonb language sql stable security invoker set search_path='' as $$select hotel_private.stock_master_read(c,p,kind,term,page)$$;
create function public.hotel_stock_master_write(c uuid,p uuid,kind text,req uuid,d jsonb) returns uuid language sql security invoker set search_path='' as $$select hotel_private.stock_master_write(c,p,kind,req,d)$$;
revoke all on function hotel_private.stock_scope(uuid,uuid),hotel_private.stock_location_visible(uuid,uuid,uuid),
 hotel_private.stock_master_read(uuid,uuid,text,text,int),hotel_private.stock_master_write(uuid,uuid,text,uuid,jsonb),
 public.hotel_stock_master_read(uuid,uuid,text,text,int),public.hotel_stock_master_write(uuid,uuid,text,uuid,jsonb) from public,anon,authenticated;
do $ begin if exists(select 1 from pg_roles where rolname='service_role') then execute 'revoke all on function hotel_private.stock_master_read(uuid,uuid,text,text,int),hotel_private.stock_master_write(uuid,uuid,text,uuid,jsonb),public.hotel_stock_master_read(uuid,uuid,text,text,int),public.hotel_stock_master_write(uuid,uuid,text,uuid,jsonb) from service_role'; end if;end $;
grant execute on function hotel_private.stock_master_read(uuid,uuid,text,text,int),hotel_private.stock_master_write(uuid,uuid,text,uuid,jsonb),
 public.hotel_stock_master_read(uuid,uuid,text,text,int),public.hotel_stock_master_write(uuid,uuid,text,uuid,jsonb) to authenticated;
commit;

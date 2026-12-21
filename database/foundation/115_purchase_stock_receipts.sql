-- Live purchase orders from budget-reserved sourcing lines. Approved physical receipts
-- post to the canonical PI-07 ledger, never to a second balance table.
begin;
create table hotel_private.purchase_stock_orders (
 id uuid primary key, company_id uuid not null, property_id uuid not null, requisition_id uuid not null references hotel_private.purchase_requisitions(id),
 supplier_id uuid not null, currency text not null, quote_ref text not null check(length(quote_ref) between 1 and 160),
 total_minor bigint not null check(total_minor>0), status text not null default 'pending' check(status in ('pending','approved','rejected')),
 created_by uuid not null, created_at timestamptz not null default clock_timestamp(),
 reviewed_by uuid, reviewed_at timestamptz, review_reason text,
 unique(company_id,property_id,id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 foreign key(company_id,supplier_id) references hotel_private.supplier_master(company_id,id),
 foreign key(company_id,created_by) references public.hotel_memberships(company_id,user_id),
 foreign key(company_id,reviewed_by) references public.hotel_memberships(company_id,user_id),
 check(reviewed_by<>created_by),check((status='pending')=(reviewed_by is null))
);
create unique index stock_order_one_active on hotel_private.purchase_stock_orders(requisition_id) where status<>'rejected';
create table hotel_private.purchase_stock_order_lines (
 order_id uuid not null references hotel_private.purchase_stock_orders(id), commitment_line_id uuid not null references hotel_private.requisition_commitment_lines(id),
 unit_price_minor bigint not null check(unit_price_minor>0),primary key(order_id,commitment_line_id)
);
create table hotel_private.purchase_stock_receipts (
 id uuid primary key, company_id uuid not null, property_id uuid not null, order_id uuid not null, commitment_line_id uuid not null,
 location_id uuid not null, lot_code text not null, expires_on date, supplier_note text not null check(length(supplier_note) between 1 and 160),
 received_qty numeric(18,6) not null check(received_qty>0),accepted_qty numeric(18,6) not null check(accepted_qty>=0 and accepted_qty<=received_qty),
 reason text not null check(length(reason) between 1 and 500), status text not null default 'pending' check(status in ('pending','approved','rejected')),
 created_by uuid not null, created_at timestamptz not null default clock_timestamp(),reviewed_by uuid,reviewed_at timestamptz,review_reason text,
 event_id uuid,unique(company_id,property_id,id),unique(order_id,commitment_line_id,supplier_note,lot_code),
 foreign key(company_id,property_id,order_id) references hotel_private.purchase_stock_orders(company_id,property_id,id),
 foreign key(order_id,commitment_line_id) references hotel_private.purchase_stock_order_lines(order_id,commitment_line_id),
 foreign key(company_id,location_id) references hotel_private.stock_locations(company_id,id),
 foreign key(company_id,event_id) references hotel_private.pi07_events(company_id,id),
 foreign key(company_id,created_by) references public.hotel_memberships(company_id,user_id),
 foreign key(company_id,reviewed_by) references public.hotel_memberships(company_id,user_id),
 check(reviewed_by<>created_by),check((status='pending')=(reviewed_by is null)),
 check((event_id is not null)=(status='approved' and accepted_qty>0))
);
create index stock_receipt_line_status on hotel_private.purchase_stock_receipts(order_id,commitment_line_id,status);
create table hotel_private.purchase_stock_actions(
 company_id uuid not null,property_id uuid not null,request_id uuid not null,actor_id uuid not null,command jsonb not null,result jsonb not null,
 at timestamptz not null default clock_timestamp(),primary key(company_id,request_id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 foreign key(company_id,actor_id) references public.hotel_memberships(company_id,user_id)
);
do $$ declare t text; begin foreach t in array array['purchase_stock_orders','purchase_stock_order_lines','purchase_stock_receipts','purchase_stock_actions'] loop
 execute format('alter table hotel_private.%I enable row level security',t);
 execute format('revoke all on hotel_private.%I from public,anon,authenticated,service_role',t);
end loop;end $$;
create trigger stock_order_lines_immutable before update or delete or truncate on hotel_private.purchase_stock_order_lines for each statement execute function hotel_private.pi07_immutable();
create trigger stock_purchase_actions_immutable before update or delete or truncate on hotel_private.purchase_stock_actions for each statement execute function hotel_private.pi07_immutable();
create function hotel_private.stock_manager(c uuid,p uuid) returns boolean language sql stable security invoker set search_path='' as $$
 select hotel_private.stock_scope(c,p) and (hotel_private.supplier_governor(c) or exists(
 select 1 from public.hotel_property_grants g join public.hotel_memberships m using(company_id,user_id)
 where g.company_id=c and g.property_id=p and g.user_id=auth.uid() and m.active and g.role='propertyManager'
 and g.starts_at<=now() and g.revoked_at is null and (g.ends_at is null or g.ends_at>now())))
$$;
revoke all on function hotel_private.stock_manager(uuid,uuid) from public,anon,authenticated,service_role;
create function hotel_private.purchase_stock(c uuid,p uuid,b jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare a uuid:=auth.uid(); op text:=b->>'action'; req uuid; rid uuid; sid uuid; lineid uuid; review boolean:=hotel_private.stock_manager(c,p);
 q hotel_private.purchase_requisitions%rowtype; allocation hotel_private.requisition_allocations%rowtype;
 o hotel_private.purchase_stock_orders%rowtype; r hotel_private.purchase_stock_receipts%rowtype; cl hotel_private.requisition_commitment_lines%rowtype; it hotel_private.stock_items%rowtype;
 old hotel_private.purchase_stock_actions%rowtype; result jsonb; total numeric; entered numeric; accepted numeric; remain numeric; loc uuid; lot text; expiry date; why text; eid uuid; target text; today date;
begin
 if a is null or not hotel_private.stock_scope(c,p) then raise insufficient_privilege;end if;
 if jsonb_typeof(b) is distinct from 'object' or octet_length(b::text)>16000 then raise invalid_parameter_value;end if;
 if op='read' then
  return jsonb_build_object('companyId',c,'propertyId',p,'canReview',review,
  'requisitions',coalesce((select jsonb_agg(x) from (select q0.id,q0.currency,q0.reserved_minor::text as budget,q0.payload->>'justification' as title,
     (select jsonb_agg(jsonb_build_object('id',l.id,'sku',i.sku,'quantity',l.quantity::text,'unit',u.code,'price',l.estimated_unit_minor::text) order by l.ordinal)
     from hotel_private.requisition_commitment_lines l join hotel_private.stock_items i on i.company_id=l.company_id and i.id=l.item_id join hotel_private.stock_units u on u.company_id=l.company_id and u.id=l.unit_id where l.requisition_id=q0.id) lines
     from hotel_private.purchase_requisitions q0 where q0.company_id=c and q0.property_id=p and q0.status='sourcing'
     and not exists(select 1 from hotel_private.purchase_stock_orders z where z.requisition_id=q0.id and z.status<>'rejected')
     and not exists(select 1 from hotel_private.requisition_commitment_lines l join hotel_private.stock_items i on i.company_id=l.company_id and i.id=l.item_id where l.requisition_id=q0.id and (not i.active or i.item_type<>'stock'))
     order by q0.updated_at desc limit 100) x),'[]'),
  'suppliers',coalesce((select jsonb_agg(x) from (select m.id,m.business_name as name from hotel_private.supplier_master m join hotel_private.supplier_properties g on g.company_id=m.company_id and g.supplier_id=m.id where m.company_id=c and g.property_id=p and not m.suspended and m.valid_until>=current_date and hotel_private.supplier_commercial_current(c,m.id) order by m.business_name limit 200) x),'[]'),
  'locations',coalesce((select jsonb_agg(x) from (select l.id,w.code||' / '||l.code as name from hotel_private.stock_locations l join hotel_private.stock_warehouses w on w.company_id=l.company_id and w.id=l.warehouse_id where l.company_id=c and w.property_id=p order by w.code,l.code limit 500) x),'[]'),
  'orders',coalesce((select jsonb_agg(x) from (select z.id,z.requisition_id,z.status,z.currency,z.total_minor::text as total,z.quote_ref,m.business_name as supplier,(review and z.created_by<>a) as can_review,
    (select jsonb_agg(jsonb_build_object('id',l.id,'sku',i.sku,'unit',u.code,'tracking',i.tracking,'quantity',l.quantity::text,'price',ol.unit_price_minor::text,
      'remaining',(l.quantity-coalesce((select sum(rr.accepted_qty) from hotel_private.purchase_stock_receipts rr where rr.order_id=z.id and rr.commitment_line_id=l.id and rr.status='approved'),0))::text) order by l.ordinal)
     from hotel_private.purchase_stock_order_lines ol join hotel_private.requisition_commitment_lines l on l.id=ol.commitment_line_id join hotel_private.stock_items i on i.company_id=l.company_id and i.id=l.item_id join hotel_private.stock_units u on u.company_id=l.company_id and u.id=l.unit_id where ol.order_id=z.id) lines
    from hotel_private.purchase_stock_orders z join hotel_private.supplier_master m on m.company_id=z.company_id and m.id=z.supplier_id where z.company_id=c and z.property_id=p order by z.created_at desc limit 100) x),'[]'),
  'receipts',coalesce((select jsonb_agg(x) from (select rr.id,rr.order_id,rr.status,i.sku,rr.received_qty::text as received,rr.accepted_qty::text as accepted,rr.lot_code,rr.expires_on::text,rr.reason,(review and rr.created_by<>a) as can_review
    from hotel_private.purchase_stock_receipts rr join hotel_private.requisition_commitment_lines l on l.id=rr.commitment_line_id join hotel_private.stock_items i on i.company_id=l.company_id and i.id=l.item_id where rr.company_id=c and rr.property_id=p order by rr.created_at desc limit 100) x),'[]'));
 end if;
 req:=(b->>'requestId')::uuid; why:=nullif(btrim(b->>'reason'),'');
 if req is null or op not in ('issue','approveOrder','rejectOrder','receive','approveReceipt','rejectReceipt') or current_setting('transaction_isolation')<>'read committed' then raise invalid_parameter_value;end if;
 perform pg_advisory_xact_lock(hashtextextended('pi07:'||c::text,0));
 select * into old from hotel_private.purchase_stock_actions where company_id=c and request_id=req;
 if found then
  if old.actor_id<>a or old.property_id<>p or old.command<>b then raise exception 'purchase_replay_conflict' using errcode='23505';end if;
  return old.result;
 end if;
 if op in ('issue','approveOrder') then
  if op='issue' then rid:=(b->>'requisitionId')::uuid; sid:=(b->>'supplierId')::uuid;
  else
   select * into strict o from hotel_private.purchase_stock_orders where company_id=c and property_id=p and id=(b->>'orderId')::uuid for update;
   if not review or o.created_by=a or o.status<>'pending' or why is null then raise insufficient_privilege;end if;
   rid:=o.requisition_id;sid:=o.supplier_id;
  end if;
  select * into q from hotel_private.purchase_requisitions where id=rid and company_id=c and property_id=p and status='sourcing' for update;
  if not found then raise invalid_parameter_value;end if;
  select (clock_timestamp() at time zone h.time_zone)::date into today from public.hotel_properties h where h.company_id=c and h.id=p;
  select * into allocation from hotel_private.requisition_allocations x where x.company_id=c and x.property_id=p and x.department_id=q.department_id and x.cost_center_id=(q.payload->>'costCenterId')::uuid for update;
  if not found or allocation.revoked_at is not null or today not between allocation.valid_from and allocation.valid_until or allocation.currency<>q.currency
   or allocation.committed_minor<q.reserved_minor or q.policy_version<>allocation.policy_version or (q.payload->>'requiredBy')::date<today
  then raise exception 'purchase_budget_not_current' using errcode='23514';end if;
  perform hotel_private.require_eligible_supplier(c,p,sid);
  if not exists(select 1 from hotel_private.requisition_commitment_lines l where l.requisition_id=rid)
   or exists(select 1 from hotel_private.requisition_commitment_lines l join hotel_private.stock_items i on i.company_id=l.company_id and i.id=l.item_id where l.requisition_id=rid and (i.item_type<>'stock' or not i.active or hotel_private.stock_resolve_unit(c,l.item_id,l.unit_id) is distinct from l.unit_factor))
  then raise invalid_parameter_value;end if;
  if op='issue' then
   if nullif(btrim(b->>'quoteRef'),'') is null or jsonb_typeof(b->'lines') is distinct from 'array' or jsonb_array_length(b->'lines') not between 1 and 20
   or exists(select 1 from jsonb_array_elements(b->'lines') j where jsonb_typeof(j->'lineId') is distinct from 'string' or jsonb_typeof(j->'priceMinor') is distinct from 'string' or j->>'priceMinor' !~ '^[1-9][0-9]{0,15}$')
   or (select count(distinct j->>'lineId') from jsonb_array_elements(b->'lines') j)<>jsonb_array_length(b->'lines')
   or (select count(*) from hotel_private.requisition_commitment_lines l where l.requisition_id=rid)<>jsonb_array_length(b->'lines')
   then raise invalid_parameter_value;end if;
   select sum(l.quantity::numeric*(j->>'priceMinor')::numeric) into total from jsonb_array_elements(b->'lines') j join hotel_private.requisition_commitment_lines l on l.id=(j->>'lineId')::uuid and l.requisition_id=rid;
   if total is null or total>q.reserved_minor or total<=0 or (select count(*) from jsonb_array_elements(b->'lines') j join hotel_private.requisition_commitment_lines l on l.id=(j->>'lineId')::uuid and l.requisition_id=rid)<>jsonb_array_length(b->'lines') then raise invalid_parameter_value;end if;
   insert into hotel_private.purchase_stock_orders(id,company_id,property_id,requisition_id,supplier_id,currency,quote_ref,total_minor,created_by) values(req,c,p,rid,sid,q.currency,btrim(b->>'quoteRef'),total,a);
   insert into hotel_private.purchase_stock_order_lines select req,(j->>'lineId')::uuid,(j->>'priceMinor')::bigint from jsonb_array_elements(b->'lines') j;
   result:=jsonb_build_object('id',req);
  else
   if o.total_minor>q.reserved_minor then raise invalid_parameter_value;end if;
   update hotel_private.purchase_stock_orders set status='approved',reviewed_by=a,reviewed_at=clock_timestamp(),review_reason=why where id=o.id;
   result:=jsonb_build_object('id',o.id);
  end if;
 elsif op='rejectOrder' then
  select * into strict o from hotel_private.purchase_stock_orders where company_id=c and property_id=p and id=(b->>'orderId')::uuid for update;
  if not review or o.created_by=a or o.status<>'pending' or why is null then raise insufficient_privilege;end if;
  update hotel_private.purchase_stock_orders set status='rejected',reviewed_by=a,reviewed_at=clock_timestamp(),review_reason=why where id=o.id;
  result:=jsonb_build_object('id',o.id);
 else
  if op='receive' then
   select * into strict o from hotel_private.purchase_stock_orders where company_id=c and property_id=p and id=(b->>'orderId')::uuid and status='approved' for update;
   lineid:=(b->>'lineId')::uuid;loc:=(b->>'locationId')::uuid;lot:=upper(btrim(coalesce(b->>'lotCode','')));expiry:=(b->>'expiresOn')::date;
   if b->>'received' !~ '^(0|[1-9][0-9]{0,11})([.][0-9]{1,6})?$' or b->>'accepted' !~ '^(0|[1-9][0-9]{0,11})([.][0-9]{1,6})?$' or why is null or nullif(btrim(b->>'supplierNote'),'') is null then raise invalid_parameter_value;end if;
   entered:=(b->>'received')::numeric;accepted:=(b->>'accepted')::numeric;
  else
   select * into strict r from hotel_private.purchase_stock_receipts where company_id=c and property_id=p and id=(b->>'receiptId')::uuid and status='pending' for update;
   if not review or r.created_by=a or why is null then raise insufficient_privilege;end if;
   if op='rejectReceipt' then
    update hotel_private.purchase_stock_receipts set status='rejected',reviewed_by=a,reviewed_at=clock_timestamp(),review_reason=why where id=r.id;
    result:=jsonb_build_object('id',r.id);
    insert into hotel_private.purchase_stock_actions values(c,p,req,a,b,result,clock_timestamp());
    return result;
   end if;
   select * into strict o from hotel_private.purchase_stock_orders where company_id=c and property_id=p and id=r.order_id and status='approved' for update;
   lineid:=r.commitment_line_id;loc:=r.location_id;lot:=r.lot_code;expiry:=r.expires_on;entered:=r.received_qty;accepted:=r.accepted_qty;
  end if;
  select l.* into strict cl from hotel_private.requisition_commitment_lines l join hotel_private.purchase_stock_order_lines ol on ol.commitment_line_id=l.id and ol.order_id=o.id where l.id=lineid and l.company_id=c and l.property_id=p;
  select * into strict it from hotel_private.stock_items where company_id=c and id=cl.item_id and active and item_type='stock';
  if not exists(select 1 from hotel_private.stock_locations l join hotel_private.stock_warehouses w on w.company_id=l.company_id and w.id=l.warehouse_id where l.company_id=c and l.id=loc and w.property_id=p and (w.department_id is null or w.department_id=cl.department_id))
    or hotel_private.pi07_can_act(c,a,loc,cl.department_id,case when op='receive' then 'submit' else 'approve' end) is distinct from true
    or hotel_private.stock_resolve_unit(c,cl.item_id,cl.unit_id) is distinct from cl.unit_factor
    or entered is null or accepted is null or entered<=0 or accepted<0 or accepted>entered or scale(entered)>6 or scale(accepted)>6
    or accepted*cl.unit_factor>=1000000000000 or round(accepted*cl.unit_factor,6)<>accepted*cl.unit_factor
    or (it.tracking='none' and (lot<>'' or expiry is not null)) or (it.tracking<>'none' and lot !~ '^[A-Z0-9][A-Z0-9_-]{0,63}$')
    or (it.tracking='expiry' and expiry is null) or (expiry is not null and not isfinite(expiry)) or (accepted>0 and expiry<current_date)
  then raise invalid_parameter_value;end if;
  select cl.quantity-coalesce(sum(case when rr.status='pending' then rr.received_qty else rr.accepted_qty end),0) into remain
   from hotel_private.purchase_stock_receipts rr where rr.order_id=o.id and rr.commitment_line_id=lineid and rr.status in ('pending','approved') and (r.id is null or rr.id<>r.id);
  if entered>remain then raise exception 'receipt_above_order' using errcode='23514';end if;
  if op='receive' then
   insert into hotel_private.purchase_stock_receipts(id,company_id,property_id,order_id,commitment_line_id,location_id,lot_code,expires_on,supplier_note,received_qty,accepted_qty,reason,created_by)
   values(req,c,p,o.id,lineid,loc,lot,expiry,btrim(b->>'supplierNote'),entered,accepted,why,a);
   result:=jsonb_build_object('id',req);
  else
   if accepted>0 then
    if lot<>'' then
     insert into hotel_private.stock_lots(company_id,item_id,code,expires_on) values(c,it.id,lot,expiry) on conflict(company_id,item_id,code) do nothing;
    end if;
    perform hotel_private.pi06_validate_destination(c,p,it.id,loc,lot,expiry);
    eid:=hotel_private.pi07_post(c,'receipt',r.id,r.created_by,r.reason,jsonb_build_array(hotel_private.pi07_leg(loc,it.id,lot,round(accepted*cl.unit_factor,6),0,0)),a,null,cl.unit_id,cl.unit_factor);
   end if;
   update hotel_private.purchase_stock_receipts set status='approved',reviewed_by=a,reviewed_at=clock_timestamp(),review_reason=why,event_id=eid where id=r.id;
   result:=jsonb_build_object('id',r.id);
  end if;
 end if;
 insert into hotel_private.purchase_stock_actions values(c,p,req,a,b,result,clock_timestamp());
 return result;
end $$;
create function public.hotel_purchase_stock(c uuid,p uuid,b jsonb) returns jsonb language sql security invoker set search_path='' as $$select hotel_private.purchase_stock(c,p,b)$$;
revoke all on function hotel_private.purchase_stock(uuid,uuid,jsonb),public.hotel_purchase_stock(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function hotel_private.purchase_stock(uuid,uuid,jsonb),public.hotel_purchase_stock(uuid,uuid,jsonb) to authenticated;
commit;

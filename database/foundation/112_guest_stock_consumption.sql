-- Explicit reconciliation of delivered guest services to the one physical stock ledger.
-- One finished stock product/consumable per ticket in this slice, never automatic historical deduction.
begin;
alter table hotel_private.pi07_requests drop constraint pi07_requests_kind_check;
alter table hotel_private.pi07_requests add constraint pi07_requests_kind_check
 check(kind in ('issue','transfer','count','waste','reserve','reversal','consumption')),
 add column guest_ticket uuid references hotel_private.guest_consumption_events(ticket),
 add column consumption_factor numeric(18,6),
 add constraint pi07_guest_consumption_reference check(
  (kind='consumption' and guest_ticket is not null and consumption_factor is not null and consumption_factor>0 and department_id is not null)
  or (kind<>'consumption' and guest_ticket is null and consumption_factor is null));
create unique index pi07_one_active_guest_consumption on hotel_private.pi07_requests(guest_ticket)
 where guest_ticket is not null and status<>'rejected';
create trigger guest_consumption_source_immutable before update or delete or truncate on hotel_private.guest_consumption_events
 for each statement execute function hotel_private.pi07_immutable();

-- The source quantity comes from the delivered service record; operator specifies verified base units
-- consumed per service unit. Independent approval of that exact snapshot precedes posting.
create function hotel_private.pi07_submit_guest_consumption(c uuid,p uuid,a uuid,key uuid,ticket uuid,loc uuid,it uuid,lot text,dept uuid,factor numeric,why text)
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
 if exists(select from hotel_private.pi07_requests x where x.guest_ticket=ticket and x.status<>'rejected')
 or exists(select from hotel_private.pi07_events e where e.company_id=c and e.source_kind='consumption' and e.source_id=ticket)
 then raise exception 'guest_stock_already_linked' using errcode='23505';end if;
 insert into hotel_private.pi07_requests(company_id,request_key,kind,guest_ticket,consumption_factor,location_id,item_id,lot_key,department_id,quantity,reason,created_by)
 values(c,key,'consumption',ticket,factor,loc,it,lot,dept,q,btrim(why),a) returning id into rid;
 return rid;
end $$;
revoke all on function hotel_private.pi07_submit_guest_consumption(uuid,uuid,uuid,uuid,uuid,uuid,uuid,text,uuid,numeric,text) from public,anon,authenticated,service_role;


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
  movement:=r.kind; next_status:='posted';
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

create or replace function hotel_private.pi07_command(c uuid,p uuid,body jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare a uuid:=auth.uid(); op text; loc uuid; r uuid; status text; allowed text[];
begin
 if not hotel_private.stock_scope(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if jsonb_typeof(body) is distinct from 'object' or octet_length(body::text)>4000 then raise exception 'invalid_request' using errcode='22023';end if;
 op:=body->>'action';
 allowed:=case op when 'submit' then array['action','requestId','kind','locationId','destinationId','itemId','lotKey','departmentId','quantity','reason','countMode']
 when 'submitConsumption' then array['action','requestId','guestTicket','locationId','itemId','lotKey','departmentId','quantityPerUnit','reason']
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
 if op='submitConsumption' then
  if jsonb_typeof(body->'quantityPerUnit') is distinct from 'string' or body->>'quantityPerUnit' !~ '^(0|[1-9][0-9]{0,11})(\.[0-9]{1,6})?$'
  then raise exception 'invalid_quantity' using errcode='22023';end if;
  r:=hotel_private.pi07_submit_guest_consumption(c,p,a,(body->>'requestId')::uuid,(body->>'guestTicket')::uuid,(body->>'locationId')::uuid,
   (body->>'itemId')::uuid,body->>'lotKey',(body->>'departmentId')::uuid,(body->>'quantityPerUnit')::numeric,body->>'reason');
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

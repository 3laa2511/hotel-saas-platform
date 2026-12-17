-- PI-07 candidate signed HTTP/RPC boundary; install after PI-05, master-adapter, ledger, workflow.
begin;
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
 if body->>'receivedQuantity' is not null and (jsonb_typeof(body->'receivedQuantity')<>'string' or (body->>'receivedQuantity') !~ '^(0|[1-9][0-9]{0,11})(\.[0-9]{1,6})?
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
 and exists(select 1 from hotel_private.stock_ledger l where l.company_id=c and l.item_id=lot.item_id and l.lot_id=lot.id
 and hotel_private.stock_location_visible(c,p,l.location_id) and hotel_private.pi07_can_act(c,a,l.location_id,null,'read'))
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
) then raise exception 'invalid_quantity' using errcode='22023';end if;
 r:=(body->>'itemId')::uuid;
 select location_id into loc from hotel_private.pi07_requests where company_id=c and id=r;
 if not found or not hotel_private.stock_location_visible(c,p,loc) then raise exception 'scope_forbidden' using errcode='42501';end if;
 status:=hotel_private.pi07_transition(c,a,r,(body->>'requestId')::uuid,body->>'operation',body->>'reason');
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
 jsonb_build_object('id',r.id,'kind',r.kind,'status',r.status,'quantity',r.quantity::text,'reason',r.reason,
 'item',it.sku,'location',loc.code,'destination',dst.code,'createdAt',r.created_at::text,
 'canReview',r.status='pending' and r.created_by<>a and hotel_private.pi07_can_act(c,a,r.location_id,r.department_id,'approve')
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
 'item',it.sku,'location',loc.code,'state',l.state,'delta',l.delta::text,'reason',e.reason,'createdAt',e.occurred_at::text)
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
 and exists(select 1 from hotel_private.stock_ledger l where l.company_id=c and l.item_id=lot.item_id and l.lot_id=lot.id
 and hotel_private.stock_location_visible(c,p,l.location_id) and hotel_private.pi07_can_act(c,a,l.location_id,null,'read'))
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

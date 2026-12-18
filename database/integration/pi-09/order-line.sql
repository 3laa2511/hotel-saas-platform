-- Integration candidate for the foundation 092 and pinned PI-04/06/07 revisions. Disposable databases only.
-- The issuer must create the authorization and issue events under its own policy controls.
-- These helpers cannot create an order, approve a requisition or move a budget.
begin;
create function hotel_private.pi04_receipt_terms(c uuid,p uuid,po uuid) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare
 h hotel_private.pi04_orders%rowtype;
 q hotel_private.pi04_quotes%rowtype;
 r hotel_private.pi04_rfqs%rowtype;
 l hotel_private.pi04_quote_lines%rowtype;
 lines jsonb:='{}';
 factor numeric;
 approved hotel_private.purchase_requisitions%rowtype;
 source_line hotel_private.requisition_commitment_lines%rowtype;
 line_count int:=0; actual numeric:=0;
begin
 select * into h from hotel_private.pi04_orders
  where company_id=c and property_id=p and id=po for update;
 if not found then return null;end if;
 select * into r from hotel_private.pi04_rfqs
  where company_id=c and property_id=p and id=h.rfq_id and currency=h.currency for share;
 if not found then return null;end if;
 select * into q from hotel_private.pi04_quotes
  where company_id=c and property_id=p and rfq_id=h.rfq_id and id=h.quote_id and currency=h.currency for share;
 if not found then return null;end if;
 -- The accepted order must reuse exactly one reserved commitment for this approved version.
 select * into approved from hotel_private.purchase_requisitions a
 where a.company_id=c and a.property_id=p and a.id=r.requisition_id and exists(
    select 1 from hotel_private.purchase_requisition_events e where e.requisition_id=a.id and e.version=r.requisition_version and e.operation='approve')
   and a.currency=h.currency and a.status='sourcing' and a.id=h.commitment_id and a.reserved_minor>=h.total_minor
 for share;
 if not found then return null;end if;
 -- All writers use the order-header lock first. Capture every quoted line in stable order.
 for l in select * from hotel_private.pi04_quote_lines where company_id=c and property_id=p
  and rfq_id=h.rfq_id and quote_id=h.quote_id and currency=h.currency order by requisition_line_id for update
 loop
  -- PI-06 accepts at most 12 integer and 3 fractional digits. Never round down an authorization.
  if l.quantity_micros%1000<>0 or l.quantity_micros>=1000000000000000000 then
   raise exception 'unsupported_receipt_precision' using errcode='22023';
  end if;
  select iu.factor into factor from hotel_private.stock_item_units iu
   join hotel_private.stock_items i on i.company_id=iu.company_id and i.id=iu.item_id
   where iu.company_id=c and iu.item_id=l.item_id and iu.unit_id=l.unit_id and i.active and i.item_type='stock'
   for share of iu,i;
  if not found or factor is null or factor<=0 then raise exception 'invalid_stock_unit' using errcode='23514';end if;
  select * into source_line from hotel_private.requisition_commitment_lines z
   where z.company_id=c and z.property_id=p and z.requisition_id=approved.id and z.version=r.requisition_version
   and z.id=l.requisition_line_id and z.item_id=l.item_id and z.unit_id=l.unit_id
   and z.unit_factor=factor and z.quantity::bigint*1000000=l.quantity_micros for share;
  if not found then return null;end if;
  actual:=actual+(select total_minor from hotel_private.pi04_line_price(l.quantity_micros,l.unit_price_minor,l.discount_bps,l.tax_bps));
  line_count:=line_count+1;
  lines:=lines||jsonb_build_object(l.requisition_line_id::text,jsonb_build_object(
   'itemId',l.item_id,'unitId',l.unit_id,'factorSnapshot',factor::text,
   'authorized',(l.quantity_micros::numeric/1000000)::numeric(15,3)::text,
   'unitPriceMinor',l.unit_price_minor::text,'discountBps',l.discount_bps,'taxBps',l.tax_bps));
 end loop;
 if lines='{}'::jsonb then raise exception 'empty_order' using errcode='23514'; end if;
 actual:=actual+q.delivery_minor+round(q.delivery_minor::numeric*q.delivery_tax_bps/10000);
 if actual<>h.total_minor or line_count<>jsonb_array_length(approved.payload->'lines') then return null;end if;
 return jsonb_build_object('departmentId',approved.department_id,'costCenterId',approved.payload->>'costCenterId',
  'policyVersion',approved.policy_version,'reservedMinor',approved.reserved_minor::text,'companyId',c,'propertyId',p,'orderId',po,'commitmentId',h.commitment_id,
  'requisitionId',r.requisition_id,'requisitionVersion',r.requisition_version,'quote',to_jsonb(q),
  'currency',h.currency,'totalMinor',h.total_minor::text,'selectedBy',h.selected_by,'approvedBy',h.authorized_by,'lines',lines);
end $$;

create function hotel_private.pi06_lock_order_line(c uuid,p uuid,po uuid,line uuid) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare h hotel_private.pi04_orders%rowtype; terms jsonb; receipt_line jsonb; eligible boolean:=true;
begin
 if not hotel_private.current_session_exists() or not hotel_private.supplier_operator(c,p) then
  raise exception 'scope_forbidden' using errcode='42501';
 end if;
 select * into h from hotel_private.pi04_orders where company_id=c and property_id=p and id=po for update;
 if not found or h.status<>'issued' or h.issued_at is null or h.issued_at>clock_timestamp()
  or h.selected_by=h.authorized_by or h.version<2 then return null;end if;
 terms:=hotel_private.pi04_receipt_terms(c,p,po);
 if terms is null then return null;end if;
 receipt_line:=terms->'lines'->(line::text);
 if receipt_line is null then return null;end if;
 -- Require the previous authorization and the currently issued version to agree exactly.
 perform 1 from hotel_private.pi04_order_events a join hotel_private.pi04_order_events e
  on a.company_id=e.company_id and a.property_id=e.property_id and a.order_id=e.order_id
  where a.company_id=c and a.property_id=p and a.order_id=po and a.action='authorize'
   and a.actor_id=h.authorized_by and a.version=h.version-1 and e.version=h.version and e.action='issue'
   and a.occurred_at<=e.occurred_at and a.after_snapshot->'receiving'=terms and e.after_snapshot->'receiving'=terms
   for share of a,e;
 if not found then return null;end if;
 -- A suspended supplier may still take back goods, but no new receipt can be posted.
 begin
  perform hotel_private.require_eligible_supplier(c,p,(terms#>>'{quote,supplier_id}')::uuid);
 exception when insufficient_privilege then eligible:=false;
 end;
 return receipt_line||jsonb_build_object('approvedBy',h.authorized_by,'receivable',eligible);
end $$;
revoke all on function hotel_private.pi04_receipt_terms(uuid,uuid,uuid),
 hotel_private.pi06_lock_order_line(uuid,uuid,uuid,uuid) from public,anon,authenticated,service_role;
commit;

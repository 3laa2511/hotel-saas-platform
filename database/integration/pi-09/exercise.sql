-- Continue the transaction at the verified supplier checkpoint in the PI-02 disposable test.
reset role;
do $$
declare
 c uuid:='10000000-0000-0000-0000-000000000041'; p uuid:='20000000-0000-0000-0000-000000000041';
 s uuid:=current_setting('qa.master')::uuid; cat uuid:=gen_random_uuid(); i uuid:=gen_random_uuid();
 unit_id_var uuid:=gen_random_uuid(); pack uuid:=gen_random_uuid(); w uuid:=gen_random_uuid();
 loc uuid:=gen_random_uuid(); rfq uuid:=gen_random_uuid(); q uuid:=gen_random_uuid();
 po uuid:=gen_random_uuid(); l uuid; terms jsonb;
 dep uuid:=gen_random_uuid(); center uuid:=gen_random_uuid(); pr uuid; v jsonb;
 requester uuid:='00000000-0000-0000-0000-000000000041';
 buyer uuid:='00000000-0000-0000-0000-000000000043'; reviewer uuid:='00000000-0000-0000-0000-000000000044';
begin
 if has_function_privilege('authenticated','hotel_private.pi06_lock_order_line(uuid,uuid,uuid,uuid)','execute')
 or has_function_privilege('anon','hotel_private.pi04_receipt_terms(uuid,uuid,uuid)','execute') then raise exception 'direct access';end if;
 insert into hotel_private.stock_categories(company_id,id,code,name_ar,name_en) values(c,cat,'LINEN','بياضات','Linen');
 insert into hotel_private.stock_units(company_id,id,code,name_ar,name_en,dimension)
 values(c,unit_id_var,'EA','قطعة','Each','count'),(c,pack,'PAIR','زوج','Pair','count');
 insert into hotel_private.stock_items(company_id,id,sku,name_ar,name_en,category_id,base_unit_id,dimension,tracking)
 values(c,i,'SHEET','ملاءة','Sheet',cat,unit_id_var,'count','none');
 insert into hotel_private.stock_item_units values(c,i,unit_id_var,'count',1),(c,i,pack,'count',2);
 insert into hotel_private.stock_warehouses(company_id,id,code,name_ar,name_en,kind,property_id)
 values(c,w,'LINEN','مخزن','Store','property',p);
 insert into hotel_private.stock_locations(company_id,id,warehouse_id,code,name_ar,name_en)
 values(c,loc,w,'A','أ','A');
 -- Use the finance proposal and approval path before the department request. The RFQ, quote and order remain fixtures.
 insert into public.hotel_departments(id,company_id,property_id,code,name) values(dep,c,p,'housekeeping','Housekeeping');
 insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values
  (c,p,dep,requester,'housekeeping'),(c,p,dep,reviewer,'housekeeping');
 insert into public.hotel_company_grants(company_id,user_id,role) values(c,reviewer,'financeDirector');
 perform set_config('request.jwt.claim.sub',reviewer::text,true);
 perform set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000044"}',true);
 v:=public.hotel_requisition_funding('propose',c,p,dep,gen_random_uuid(),null,0,'test allocation',
  jsonb_build_object('name','Linen','currency','SAR','validFrom',current_date-1,'validUntil',current_date+60,
   'ceilingMinor',1000,'perRequestMinor',1000,'reviewerId',reviewer));
 perform set_config('request.jwt.claim.sub',buyer::text,true);
 perform set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000043"}',true);
 perform public.hotel_requisition_funding('approve',c,p,dep,gen_random_uuid(),(v->>'id')::uuid,null,'independent policy decision');
 center:=(public.hotel_requisition_funding('register',c,p,dep)#>>'{centers,0,cost_center_id}')::uuid;
 perform set_config('request.jwt.claim.sub',requester::text,true);
 perform set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000041"}',true);
 v:=jsonb_build_object('costCenterId',center,'requiredBy',current_date+7,'priority','normal','deliveryLocation','Store',
  'justification','Linen replacement','lines',jsonb_build_array(jsonb_build_object('itemId',i,'unitId',pack,'quantity',10,'estimatedUnitCostMinor',100)));
 pr:=(public.hotel_requisition_draft('create',c,p,dep,gen_random_uuid(),null,null,v)->>'id')::uuid;
 perform public.hotel_requisition_review('submit',c,p,dep,gen_random_uuid(),pr,1);
 perform set_config('request.jwt.claim.sub',reviewer::text,true);
 perform set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000044"}',true);
 perform public.hotel_requisition_review('approve',c,p,dep,gen_random_uuid(),pr,2,'Within assigned budget');
 select id into strict l from hotel_private.requisition_commitment_lines where requisition_id=pr and version=3;
 if (select committed_minor from hotel_private.requisition_allocations where cost_center_id=center) is distinct from 1000
 then raise exception 'unexpected reservation';end if;
 perform set_config('request.jwt.claim.sub',requester::text,true);
 perform set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000041"}',true);
 perform public.hotel_requisition_review('handoff',c,p,dep,gen_random_uuid(),pr,3,'internal sourcing request');
 if public.hotel_sourcing_inbox(c,p)#>>'{items,0,lines,0,lineId}' is distinct from l::text then raise exception 'wrong sourcing identity';end if;
 perform set_config('request.jwt.claim.sub',reviewer::text,true);
 perform set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000044"}',true);
 insert into hotel_private.pi04_rfqs(id,company_id,property_id,requisition_id,requisition_version,currency,status,version,created_by)
 values(rfq,c,p,pr,3,'SAR','closed',1,buyer);
 insert into hotel_private.pi04_quotes(id,company_id,property_id,rfq_id,supplier_id,currency,policy_version,valid_until,payment_terms,delivery_terms,
 quality_evidence,quality_score,delivery_days,delivery_minor,delivery_tax_bps,recorded_by)
 values(q,c,p,rfq,s,'SAR','test',current_date+10,'Net 30','Dock','Inspected',95,1,0,0,buyer);
 insert into hotel_private.pi04_quote_lines values(c,p,rfq,q,'SAR',l,i,pack,10000001,100,0,0);
 insert into hotel_private.pi04_orders(id,company_id,property_id,rfq_id,quote_id,currency,commitment_id,version,total_minor,status,selected_by,authorized_by,selection_reason,issued_at)
 values(po,c,p,rfq,q,'SAR',pr,2,1000,'issued',buyer,reviewer,'test order',now());
 begin perform hotel_private.pi04_receipt_terms(c,p,po); raise exception 'quantity rounded';
 exception when invalid_parameter_value then if sqlerrm<>'unsupported_receipt_precision' then raise;end if;end;
 update hotel_private.pi04_quote_lines set quantity_micros=10000000 where quote_id=q;
 terms:=hotel_private.pi04_receipt_terms(c,p,po);
 if (terms->>'commitmentId')::uuid is distinct from pr then raise exception 'unbound order';end if;
 update hotel_private.pi04_orders set commitment_id=gen_random_uuid() where id=po;
 if hotel_private.pi04_receipt_terms(c,p,po) is not null then raise exception 'different reservation';end if;
 update hotel_private.pi04_orders set commitment_id=pr,total_minor=1001 where id=po;
 if hotel_private.pi04_receipt_terms(c,p,po) is not null then raise exception 'excess commitment';end if;
 update hotel_private.pi04_orders set total_minor=1000 where id=po;
 update hotel_private.pi04_quote_lines set unit_price_minor=99 where quote_id=q;
 if hotel_private.pi04_receipt_terms(c,p,po) is not null then raise exception 'wrong quote total';end if;
 update hotel_private.pi04_quote_lines set unit_price_minor=100,unit_id=unit_id_var where quote_id=q;
 if hotel_private.pi04_receipt_terms(c,p,po) is not null then raise exception 'substituted unit';end if;
 update hotel_private.pi04_quote_lines set unit_id=pack where quote_id=q;
 update hotel_private.pi04_rfqs set requisition_version=2 where id=rfq;
 if hotel_private.pi04_receipt_terms(c,p,po) is not null then raise exception 'stale requisition';end if;
 update hotel_private.pi04_rfqs set requisition_version=3 where id=rfq;
 begin perform hotel_private.pi06_lock_order_line(c,p,po,l);raise exception 'reviewer cannot receive without operator access';
 exception when insufficient_privilege then null;end;
 perform set_config('request.jwt.claim.sub',requester::text,true);
 perform set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000041"}',true);
 if hotel_private.pi06_lock_order_line(c,p,po,l) is not null then raise exception 'missing approval passed';end if;
 insert into hotel_private.pi04_order_events(company_id,property_id,order_id,version,request_id,actor_id,action,reason,after_snapshot)
 values(c,p,po,1,gen_random_uuid(),reviewer,'authorize','QA authorization',jsonb_build_object('receiving',terms)),
       (c,p,po,2,gen_random_uuid(),buyer,'issue','QA issue',jsonb_build_object('receiving',terms));
 update hotel_private.pi04_quote_lines set quantity_micros=12000000 where quote_id=q;
 if hotel_private.pi06_lock_order_line(c,p,po,l) is not null then raise exception 'stale authorization passed';end if;
 update hotel_private.pi04_quote_lines set quantity_micros=10000000 where quote_id=q;
 update hotel_private.stock_item_units set factor=3 where company_id=c and item_id=i and stock_item_units.unit_id=pack;
 if hotel_private.pi06_lock_order_line(c,p,po,l) is not null then raise exception 'conversion changed';end if;
 update hotel_private.stock_item_units set factor=2 where company_id=c and item_id=i and stock_item_units.unit_id=pack;
 perform set_config('qa.order',po::text,true);
 perform set_config('qa.line',l::text,true);
 perform set_config('qa.location',loc::text,true);
end $$;
-- End of order fixture
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000041',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000041"}',true);
do $$
declare
 c uuid:='10000000-0000-0000-0000-000000000041'; p uuid:='20000000-0000-0000-0000-000000000041';
 po uuid:=current_setting('qa.order')::uuid; l uuid:=current_setting('qa.line')::uuid;
 loc uuid:=current_setting('qa.location')::uuid; req uuid:=gen_random_uuid(); body jsonb; line jsonb; report jsonb;
begin
 line:=jsonb_build_object('lineId',l,'accepted','6','rejected','1','locationId',loc,'reason','checked');
 body:=jsonb_build_object('action','receive','orderId',po,'lines',jsonb_build_array(line));
 begin perform public.hotel_pi06_write(c,'20000000-0000-0000-0000-000000000043',gen_random_uuid(),body);raise exception 'foreign hotel';
 exception when insufficient_privilege then null;end;
 perform public.hotel_pi06_write(c,p,req,body);
 perform public.hotel_pi06_write(c,p,req,body);
 begin perform public.hotel_pi06_write(c,p,req,body||'{"extra":1}');raise exception 'retry changed';exception when unique_violation then null;end;
 begin perform public.hotel_pi06_write(c,p,gen_random_uuid(),body);raise exception 'overflow';
 exception when check_violation then if sqlerrm<>'authorized_quantity_exceeded' then raise;end if;end;
 report:=public.hotel_pi06_report(c,p,po,l,0);
 if (report#>>'{totals,remaining}')::numeric<>4 or jsonb_array_length(report->'events')<>1 then raise exception 'incorrect receipt';end if;
 perform set_config('qa.source',report#>>'{events,0,id}',true);
end $$;
reset role;
update hotel_private.supplier_master set suspended=true where id=current_setting('qa.master')::uuid;
set local role authenticated;
do $$
declare
 c uuid:='10000000-0000-0000-0000-000000000041'; p uuid:='20000000-0000-0000-0000-000000000041';
 po uuid:=current_setting('qa.order')::uuid; l uuid:=current_setting('qa.line')::uuid;
 loc uuid:=current_setting('qa.location')::uuid; b jsonb; report jsonb;
begin
 b:=jsonb_build_object('action','receive','orderId',po,'lines',jsonb_build_array(jsonb_build_object('lineId',l,'accepted','1','rejected','0','locationId',loc,'reason','test')));
 begin perform public.hotel_pi06_write(c,p,gen_random_uuid(),b);raise exception 'suspended supplier';
 exception when check_violation then if sqlerrm<>'order_not_receivable' then raise;end if;end;
 b:=jsonb_build_object('action','return','orderId',po,'lineId',l,'kind','return_accepted','sourceId',current_setting('qa.source'),'quantity','2','reason','defect');
 perform public.hotel_pi06_write(c,p,gen_random_uuid(),b);
 begin perform public.hotel_pi06_write(c,p,gen_random_uuid(),b||'{"quantity":"5"}');raise exception 'excessive return';
 exception when check_violation then if sqlerrm<>'return_quantity_exceeded' then raise;end if;end;
 report:=public.hotel_pi06_report(c,p,po,l,0);
 if (report#>>'{totals,remaining}')::numeric is distinct from 6 or jsonb_array_length(report->'events')<>2 then raise exception 'incorrect return';end if;
 perform set_config('qa.totals',(report->'totals')::text,true);
end $$;
reset role;
do $$ begin
 if (select sum(available) from hotel_private.pi07_balances where location_id=current_setting('qa.location')::uuid) is distinct from 8
 or (select count(*) from hotel_private.pi06_commands where property_id='20000000-0000-0000-0000-000000000041')<>2
 or (select count(*) from hotel_private.pi07_events where company_id='10000000-0000-0000-0000-000000000041')<>2 then raise exception 'stock mismatch';end if;
end $$;
-- One disposable order, one line, no freight and no prior invoices. A match has no accounting effects.
select 'PI08_INPUT='||jsonb_build_object(
 'companyId',o.company_id,'propertyId',o.property_id,'orderId',o.id,'supplierId',q.supplier_id,
 'currency',o.currency,'authorized',o.status='issued' and o.authorized_by<>o.selected_by,'commitmentMinor',o.total_minor,
 'lines',jsonb_build_array(jsonb_build_object(
   'id',l.requisition_line_id,'unitId',l.unit_id,'costCentreId',r.payload->>'costCenterId',
   'ordered',(current_setting('qa.totals')::jsonb->>'ordered')::numeric,
   'accepted',(current_setting('qa.totals')::jsonb->>'accepted')::numeric,
   'returned',(current_setting('qa.totals')::jsonb->>'returnedAccepted')::numeric,
   'unitPriceMinor',l.unit_price_minor,'discountMinor',v.discount_minor,'taxMinor',v.tax_minor,
   'allocatedQuantity',0,'allocated',jsonb_build_object('net',0,'discount',0,'tax',0)
 )))::text as fixture
 from hotel_private.pi04_orders o
 join hotel_private.pi04_quotes q on q.company_id=o.company_id and q.property_id=o.property_id and q.id=o.quote_id
 join hotel_private.pi04_quote_lines l on l.company_id=o.company_id and l.property_id=o.property_id and l.quote_id=q.id
 join hotel_private.purchase_requisitions r on r.company_id=o.company_id and r.property_id=o.property_id and r.id=o.commitment_id
 cross join lateral hotel_private.pi04_line_price(l.quantity_micros,l.unit_price_minor,l.discount_bps,l.tax_bps) v
 where o.id=current_setting('qa.order')::uuid and l.requisition_line_id=current_setting('qa.line')::uuid and q.delivery_minor=0;
rollback;

-- Candidate PI-06 adapter; install before receipt.sql. PL/pgSQL resolves receipt relations at execution.
-- PI-04 must extend pi06_lock_order_line with verified approvedBy UUID and factorSnapshot decimal string.
-- Missing authority or conversion fails closed; never infer approver from receiving operator.
begin;
create function hotel_private.pi06_post_stock(c uuid,p uuid,event uuid,item uuid,unit uuid,location uuid,delta numeric,batch text,expiry date)
returns void language plpgsql security invoker set search_path='' as $$
declare rec record; authority jsonb; approver uuid; factor numeric; qty numeric; lot_key text:=coalesce(upper(btrim(batch)),''); kind text; actor uuid:=auth.uid();
begin
 if not hotel_private.stock_scope(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select e.*,cmd.actor_id into rec from hotel_private.pi06_events e
 join hotel_private.pi06_commands cmd using(company_id,property_id,request_id)
 where e.company_id=c and e.property_id=p and e.id=event;
 if not found or actor is null or rec.actor_id<>actor or rec.item_id<>item or rec.unit_id<>unit
 or rec.location_id<>location or coalesce(upper(btrim(rec.batch)),'')<>lot_key or rec.expiry is distinct from expiry
 or (rec.kind='receipt' and (delta<=0 or delta<>rec.accepted))
 or (rec.kind='return_accepted' and (delta>=0 or -delta<>rec.returned))
 or rec.kind not in ('receipt','return_accepted') then
  raise exception 'receipt_source_forbidden' using errcode='42501';end if;
 authority:=hotel_private.pi06_lock_order_line(c,p,rec.order_id,rec.line_id);
 if authority is null or jsonb_typeof(authority->'approvedBy') is distinct from 'string' or jsonb_typeof(authority->'factorSnapshot') is distinct from 'string'
 or (authority->>'itemId')::uuid is distinct from item or (authority->>'unitId')::uuid is distinct from unit
 or (authority->>'factorSnapshot') !~ '^(0|[1-9][0-9]{0,11})(\.[0-9]{1,6})?$'
 then raise exception 'purchase_authority_contract_missing' using errcode='23514';end if;
 approver:=(authority->>'approvedBy')::uuid; factor:=(authority->>'factorSnapshot')::numeric;
 if factor<=0 or factor is distinct from hotel_private.stock_resolve_unit(c,item,unit) then raise exception 'unit_snapshot_conflict' using errcode='23514';end if;
 perform hotel_private.pi06_validate_destination(c,p,item,location,batch,expiry);
 qty:=delta*factor;
 if qty=0 or abs(qty)>=1000000000000 or round(qty,6)<>qty then raise exception 'inexact_conversion' using errcode='22023';end if;
 if qty>0 and not hotel_private.pi07_issuable(c,item,lot_key) then raise exception 'expired_receipt' using errcode='23514';end if;
 kind:=case when delta>0 then 'receipt' else 'supplier_return' end;
 perform hotel_private.pi07_post(c,kind,event,actor,rec.reason,jsonb_build_array(hotel_private.pi07_leg(location,item,lot_key,round(qty,6),0,0)),approver,null,unit,factor);
end $$;
revoke all on function hotel_private.pi06_post_stock(uuid,uuid,uuid,uuid,uuid,uuid,numeric,text,date) from public,anon,authenticated,service_role;
commit;

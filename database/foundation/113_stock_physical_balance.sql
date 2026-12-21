-- The item register and movement report must agree on physical custody.
-- Only available stock may be issued. Transit is outside the on-site total.
begin;
create or replace view hotel_private.pi07_balances with (security_invoker=true) as
 select b.company_id,b.location_id,b.item_id,coalesce(l.code,'') as lot_key,
        b.available+b.reserved+b.quarantined+b.damaged as on_hand,
        b.reserved,b.available,b.in_transit
 from hotel_private.stock_balances b
 left join hotel_private.stock_lots l
   on l.company_id=b.company_id and l.item_id=b.item_id and l.id=b.lot_id;
revoke all on hotel_private.pi07_balances from public,anon,authenticated,service_role;
commit;

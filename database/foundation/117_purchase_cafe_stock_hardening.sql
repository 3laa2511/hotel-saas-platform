-- Permit a corrected submission only after a receipt was rejected; accepted
-- and pending supplier delivery references remain protected against duplication.
begin;
alter table hotel_private.purchase_stock_receipts drop constraint purchase_stock_receipts_order_id_commitment_line_id_supplie_key;
create unique index purchase_receipt_active_delivery_line on hotel_private.purchase_stock_receipts(order_id,commitment_line_id,supplier_note,lot_code) where status<>'rejected';
-- A disabled warehouse department/location must not contribute to sellable capacity.
create or replace function hotel_private.cafe_recipe_capacity(c uuid,p uuid,m uuid) returns int language sql stable security invoker set search_path='' as $$
 with latest as (select id from hotel_private.cafe_recipe_versions where company_id=c and property_id=p and menu_item=m order by version desc limit 1),
 limits as (select case when not i.active or not i.cafe_consumable then 0 else floor(coalesce(sum(b.available) filter(where hotel_private.pi07_issuable(c,l.item_id,b.lot_key) and hotel_private.pi07_master_allows(c,l.location_id,l.item_id,b.lot_key)),0)/l.quantity) end as cap
 from latest join hotel_private.cafe_recipe_lines l on l.recipe_id=latest.id
 join hotel_private.stock_items i on i.company_id=c and i.id=l.item_id
 left join hotel_private.pi07_balances b on b.company_id=c and b.item_id=l.item_id and b.location_id=l.location_id
 group by l.item_id,l.location_id,l.quantity,i.active,i.cafe_consumable)
 select greatest(0,least(999,coalesce(min(cap),0)))::int from limits
$$;

create or replace function hotel_private.cafe_hold_order(c uuid,p uuid,t uuid) returns void language plpgsql security invoker set search_path='' as $$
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
   where b.company_id=c and b.location_id=ingredient.location_id and b.item_id=ingredient.item_id and b.available>0 and hotel_private.pi07_issuable(c,b.item_id,b.lot_key) and hotel_private.pi07_master_allows(c,b.location_id,b.item_id,b.lot_key)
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
commit;

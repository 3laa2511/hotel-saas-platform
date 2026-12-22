-- PI-05 provides identity/lot/scope adapters. PI-07 adds operation-specific approval authority.
begin;
create function hotel_private.pi07_can_act(c uuid,a uuid,l uuid,d uuid,op text) returns boolean
language sql stable security invoker set search_path='' as $$
 select hotel_private.pi07_authorized(c,a,l,d,op) and (
 op not in ('approve','reject','reverse') or hotel_private.supplier_governor(c)
 or exists(select 1 from hotel_private.stock_locations loc
 join hotel_private.stock_warehouses w on w.company_id=loc.company_id and w.id=loc.warehouse_id
 join public.hotel_property_grants g on g.company_id=w.company_id and g.property_id=w.property_id
 where loc.company_id=c and loc.id=l and g.user_id=a and g.role='propertyManager'
 and g.starts_at<=now() and g.revoked_at is null and (g.ends_at is null or g.ends_at>clock_timestamp()))
 )
$$;
revoke all on function hotel_private.pi07_can_act(uuid,uuid,uuid,uuid,text) from public,anon,authenticated,service_role;
commit;

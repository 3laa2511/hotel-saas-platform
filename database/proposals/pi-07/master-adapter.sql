-- Install after the approved PI-05 stock master, before PI-07 workflows.
begin;
create function hotel_private.pi07_master_allows(c uuid,l uuid,i uuid,b text) returns boolean
language sql stable security invoker set search_path='' as $$
 select exists(select 1 from hotel_private.stock_items it
 join hotel_private.stock_locations loc on loc.company_id=it.company_id
 join hotel_private.stock_warehouses w on w.company_id=loc.company_id and w.id=loc.warehouse_id
 where it.company_id=c and it.id=i and it.active and loc.id=l
 and (w.property_id is null or exists(select 1 from public.hotel_properties p where p.company_id=c and p.id=w.property_id and p.active))
 and (w.department_id is null or exists(select 1 from public.hotel_departments d where d.company_id=c and d.property_id=w.property_id and d.id=w.department_id and d.active))
 and ((it.tracking='none' and b='') or (it.tracking<>'none' and exists(
 select 1 from hotel_private.stock_lots lot where lot.company_id=c and lot.item_id=i and lot.id::text=b
 and (it.tracking<>'expiry' or lot.expires_on is not null)))))
$$;
create function hotel_private.pi07_issuable(c uuid,i uuid,b text) returns boolean
language sql stable security invoker set search_path='' as $$
 select exists(select 1 from hotel_private.stock_items it where it.company_id=c and it.id=i and it.active
 and ((it.tracking='none' and b='') or (it.tracking<>'none' and exists(
 select 1 from hotel_private.stock_lots lot where lot.company_id=c and lot.item_id=i and lot.id::text=b
 and (lot.expires_on is null or lot.expires_on >= (now() at time zone 'Asia/Riyadh')::date)
 and (it.tracking<>'expiry' or lot.expires_on is not null)))))
$$;
-- Conservative first role matrix: no department-only role expansion before shared policy review.
create function hotel_private.pi07_authorized(c uuid,a uuid,l uuid,d uuid,op text) returns boolean
language sql stable security invoker set search_path='' as $$
 select a=auth.uid() and hotel_private.current_session_exists() and exists(
 select 1 from public.hotel_memberships m join public.hotel_companies co on co.id=m.company_id and co.active
 where m.company_id=c and m.user_id=a and m.active
 ) and exists(
 select 1 from hotel_private.stock_locations loc
 join hotel_private.stock_warehouses w on w.company_id=loc.company_id and w.id=loc.warehouse_id
 where loc.company_id=c and loc.id=l
 and (w.property_id is null or exists(select 1 from public.hotel_properties h where h.company_id=c and h.id=w.property_id and h.active))
 and (w.department_id is null or exists(select 1 from public.hotel_departments dep where dep.company_id=c and dep.property_id=w.property_id and dep.id=w.department_id and dep.active))
 and (d is null or exists(select 1 from public.hotel_departments dep where dep.company_id=c and dep.property_id=w.property_id and dep.id=d and dep.active))
 and (
 exists(select 1 from public.hotel_company_grants g where g.company_id=c and g.user_id=a
 and g.role in ('companyOwner','headOfficeAdmin') and g.starts_at<=now() and g.revoked_at is null and (g.ends_at is null or g.ends_at>clock_timestamp()))
 or exists(select 1 from public.hotel_property_grants g where g.company_id=c and g.property_id=w.property_id and g.user_id=a
 and (g.role='propertyManager' or (g.role='inventoryManager' and op not in ('approve','reject','reverse')))
 and g.starts_at<=now() and g.revoked_at is null and (g.ends_at is null or g.ends_at>clock_timestamp()))
 ))
$$;
revoke all on function hotel_private.pi07_master_allows(uuid,uuid,uuid,text),
hotel_private.pi07_issuable(uuid,uuid,text),hotel_private.pi07_authorized(uuid,uuid,uuid,uuid,text)
from public,anon,authenticated,service_role;
commit;

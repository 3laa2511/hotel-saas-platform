-- Materialize each approved version once, in the reservation transaction.
-- No automatic supplier selection or spending. A buyer must reuse the requisition ID as commitment ID.
begin;
create table hotel_private.requisition_commitment_lines (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null,property_id uuid not null,department_id uuid not null,
 requisition_id uuid not null,version int not null,ordinal int not null check(ordinal between 1 and 20),
 item_id uuid not null,unit_id uuid not null,unit_factor numeric(18,6) not null check(unit_factor>0),
 quantity int not null check(quantity between 1 and 1000000),
 estimated_unit_minor bigint not null check(estimated_unit_minor>0),
 unique(requisition_id,ordinal),
 foreign key(company_id,property_id,department_id,requisition_id)
  references hotel_private.purchase_requisitions(company_id,property_id,department_id,id),
 foreign key(requisition_id,version) references hotel_private.purchase_requisition_events(requisition_id,version),
 foreign key(company_id,item_id,unit_id) references hotel_private.stock_item_units(company_id,item_id,unit_id)
);
alter table hotel_private.requisition_commitment_lines enable row level security;
revoke all on hotel_private.requisition_commitment_lines from public,anon,authenticated;
create function hotel_private.capture_requisition_commitment() returns trigger
language plpgsql security invoker set search_path='' as $$
declare r hotel_private.purchase_requisitions%rowtype; booked numeric:=0; n int:=0; l record;
begin
 select * into strict r from hotel_private.purchase_requisitions
 where id=new.requisition_id and company_id=new.company_id and property_id=new.property_id and department_id=new.department_id
 and version=new.version and status='approved' and requester_id<>new.actor_id for update;
 if not exists(
  select 1 from public.hotel_department_grants g join public.hotel_memberships m using(company_id,user_id)
   join public.hotel_departments d on d.company_id=g.company_id and d.property_id=g.property_id and d.id=g.department_id
  where g.company_id=r.company_id and g.property_id=r.property_id and g.department_id=r.department_id
    and g.user_id=r.requester_id and m.active and d.active and public.hotel_department_role_matches(d.code,g.role)
    and g.starts_at<=clock_timestamp() and g.revoked_at is null and (g.ends_at is null or g.ends_at>clock_timestamp())
 ) then raise exception 'requester_access_expired' using errcode='42501';end if;
 for l in
  select x.ordinality,x.value,i.id,u.unit_id,u.factor
  from jsonb_array_elements(r.payload->'lines') with ordinality x
  join hotel_private.stock_items i on i.company_id=r.company_id and i.id=(x.value->>'itemId')::uuid and i.active
  join hotel_private.stock_item_units u on u.company_id=i.company_id and u.item_id=i.id and u.unit_id=(x.value->>'unitId')::uuid
  order by i.id,u.unit_id,x.ordinality for share of i,u
 loop
  insert into hotel_private.requisition_commitment_lines(company_id,property_id,department_id,requisition_id,version,ordinal,
   item_id,unit_id,unit_factor,quantity,estimated_unit_minor)
  values(r.company_id,r.property_id,r.department_id,r.id,r.version,l.ordinality,l.id,l.unit_id,l.factor,
   (l.value->>'quantity')::int,(l.value->>'estimatedUnitCostMinor')::bigint);
  n:=n+1;
  booked:=booked+(l.value->>'quantity')::numeric*(l.value->>'estimatedUnitCostMinor')::numeric;
 end loop;
 if n<>jsonb_array_length(r.payload->'lines') or booked<>r.reserved_minor then
  raise exception 'inconsistent_reservation' using errcode='23514';
 end if;
 return new;
end $$;
revoke all on function hotel_private.capture_requisition_commitment() from public,anon,authenticated;
create trigger capture_requisition_commitment after insert on hotel_private.purchase_requisition_events
 for each row when (new.operation='approve') execute function hotel_private.capture_requisition_commitment();
commit;

begin;
-- Preserve the actual creator and approver. Only an active platform session with
-- local pricing rights can publish a plan under one identity.
create function hotel_private.owner_pricing(c uuid,p uuid) returns boolean
language sql security definer set search_path='' as $$
 select coalesce(hotel_private.portal_session(null)='platform'
   and public.hotel_has_platform_role() and hotel_private.branch_session(c,p,null)
   and hotel_private.can_allocate_room(auth.uid(),c,p)
   and hotel_private.can_publish_offer(c,p),false)
$$;
revoke all on function hotel_private.owner_pricing(uuid,uuid) from public,anon,authenticated,service_role;

create function hotel_private.guard_rate_author() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if new.created_by=new.approved_by and
   (auth.uid() is distinct from new.created_by or not hotel_private.owner_pricing(new.company_id,new.property_id))
 then raise insufficient_privilege; end if;
 return new;
end $$;
revoke all on function hotel_private.guard_rate_author() from public,anon,authenticated,service_role;
create trigger guard_rate_author before insert or update of created_by,approved_by,company_id,property_id
 on hotel_private.rate_plans for each row execute function hotel_private.guard_rate_author();
alter table hotel_private.rate_plans drop constraint rate_plans_check;

alter function hotel_private.room_desk(uuid,uuid,jsonb) rename to room_desk_v130;
revoke all on function hotel_private.room_desk_v130(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
create function hotel_private.room_desk(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare op text:=d->>'op'; u uuid:=auth.uid(); cat jsonb; direct boolean;
 draft hotel_private.rate_submissions; sid uuid; plan uuid;
begin
 if op='catalog' then
  cat:=hotel_private.room_desk_v130(c,p,d);
  direct:=hotel_private.owner_pricing(c,p);
  if direct then
   cat:=jsonb_set(cat,'{rates}',coalesce((select jsonb_agg(
    item||jsonb_build_object('canApprove',not (item->>'approved')::boolean) order by pos)
    from jsonb_array_elements(cat->'rates') with ordinality as a(item,pos)),'[]'::jsonb));
  end if;
  return cat||jsonb_build_object('directPricing',direct);
 end if;
 if op not in ('publishRate','approve') or op is null then
  return hotel_private.room_desk_v130(c,p,d);
 end if;
 if not hotel_private.owner_pricing(c,p) then
  if op='publishRate' then raise insufficient_privilege;end if;
  return hotel_private.room_desk_v130(c,p,d);
 end if;
 if op='publishRate' then
  -- Reuse the full existing validation and audit trail in the same transaction.
  sid:=(hotel_private.room_desk_v130(c,p,d||'{"op":"rate"}'::jsonb)->>'id')::uuid;
 else
  sid:=(d->>'id')::uuid;
 end if;
 select v.* into strict draft from hotel_private.rate_submissions v
 join public.hotel_properties h on h.id=v.property_id and h.company_id=v.company_id and h.active and h.currency=v.currency
 join hotel_private.room_types t on t.id=v.room_type_id and t.company_id=c and t.property_id=p and t.active
 where v.id=sid and v.company_id=c and v.property_id=p and v.plan_id is null for update of v;
 if draft.author<>u then return hotel_private.room_desk_v130(c,p,d);end if;
 insert into hotel_private.rate_plans(company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,
  valid_from,valid_to,min_nights,max_nights,created_by,approved_by)
 values(c,p,draft.room_type_id,draft.name,draft.currency,draft.nightly_minor,draft.tax_bps,
  draft.starts,draft.ends,1,14,u,u) returning id into plan;
 update hotel_private.rate_submissions set plan_id=plan where id=sid;
 insert into hotel_private.room_setup_log(company_id,property_id,actor,operation,object_id)
 values(c,p,u,'ownerPublish',plan);
 return jsonb_build_object('id',plan);
end $$;
create or replace function public.hotel_room_desk(c uuid,p uuid,d jsonb) returns jsonb
language sql security invoker set search_path='' as $$select hotel_private.room_desk(c,p,d)$$;
revoke all on function hotel_private.room_desk(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function hotel_private.room_desk(uuid,uuid,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;

-- B1.3k: manager-only offer publication console queries.
begin;
create function hotel_private.staff_offer_catalog(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if not hotel_private.can_publish_offer(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 select jsonb_build_object(
 'plans',coalesce((select jsonb_agg(to_jsonb(x)) from (
 select rp.id,rp.name,rp.currency,rp.nightly_minor,rp.valid_from,rp.valid_to
 from hotel_private.rate_plans rp join public.hotel_properties pr on pr.id=rp.property_id and pr.company_id=rp.company_id
 where rp.company_id=c and rp.property_id=p and rp.active and rp.currency=pr.currency and rp.valid_to>=(now() at time zone pr.time_zone)::date
 order by rp.name,rp.id limit 100) x),'[]'::jsonb),
 'offers',coalesce((select jsonb_agg(to_jsonb(x)) from (
 select o.id,o.rate_plan_id,o.title,o.description,o.discount_bps,o.ends_at,o.withdrawn_at
 from hotel_private.special_offers o where o.company_id=c and o.property_id=p
 order by o.published_at desc,o.id limit 100) x),'[]'::jsonb),
 'subscribers',(select count(*) from hotel_private.offer_subscriptions s join auth.users u on u.id=s.user_id and u.email_confirmed_at is not null where s.company_id=c and s.property_id=p)
 ) into result;
 return result;
end $$;
revoke all on function hotel_private.staff_offer_catalog(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.staff_offer_catalog(uuid,uuid) to authenticated;
create function public.hotel_staff_offer_catalog(c uuid,p uuid) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.staff_offer_catalog(c,p) $$;
revoke all on function public.hotel_staff_offer_catalog(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_staff_offer_catalog(uuid,uuid) to authenticated;
commit;

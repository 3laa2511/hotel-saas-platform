-- Install after the foundation migrations. Membership and branch are checked on every protected call.
begin;
create or replace function hotel_private.portal_allowed(audience text) returns boolean
language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid(); br hotel_private.login_branches;
begin
 if u is null or not exists(select from auth.users a where a.id=u and a.email_confirmed_at is not null and a.deleted_at is null and not a.is_anonymous and (a.banned_until is null or a.banned_until<=now())) then return false;end if;
 if not hotel_private.auth_session_exists() then return false;end if;
 select * into br from hotel_private.login_branches where sid=(auth.jwt()->>'session_id')::uuid and actor=u;
 if audience='platform' then return br.sid is null and public.hotel_has_platform_role();end if;
 if audience='management' then
  return exists(select from public.hotel_memberships m join public.hotel_companies co on co.id=m.company_id
    where m.user_id=u and m.active and co.active and (
     (br.sid is null and exists(select from public.hotel_company_grants g where g.company_id=m.company_id and g.user_id=u and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())))
     or (br.company_id=m.company_id and (
      exists(select from public.hotel_property_grants g join public.hotel_properties h on h.id=g.property_id and h.company_id=g.company_id
       where g.company_id=m.company_id and g.property_id=br.property_id and h.active and g.user_id=u
       and g.role in ('propertyManager','revenueManager','inventoryManager') and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
      or exists(select from public.hotel_company_grants g where g.company_id=m.company_id and g.user_id=u
       and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
     ))));
 end if;
 if audience='staff' then return br.sid is not null and hotel_private.workforce_grant_eligible(br.company_id,br.property_id,u);end if;
 if audience='guest' then return br.sid is null and not public.hotel_has_platform_role() and not exists(select from public.hotel_memberships m where m.user_id=u and m.active);end if;
 return false;
end $$;
revoke all on function hotel_private.portal_allowed(text) from public,anon,authenticated,service_role;
grant execute on function hotel_private.portal_allowed(text) to authenticated;
commit;

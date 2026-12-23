-- Bind the authenticated Supabase session to one eligible portal. No service-role token.
begin;
create function hotel_private.portal_allowed(audience text) returns boolean
language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid(); br hotel_private.login_branches;
begin
 if not hotel_private.current_session_exists() then return false;end if;
 select * into br from hotel_private.login_branches where sid=(auth.jwt()->>'session_id')::uuid and actor=u;
 if audience='platform' then return br.sid is null and public.hotel_has_platform_role();end if;
 if audience='management' then
  return exists(select from public.hotel_memberships m join public.hotel_companies co on co.id=m.company_id
    where m.user_id=u and m.active and co.active and (
     (br.sid is null and exists(select from public.hotel_company_grants g where g.company_id=m.company_id and g.user_id=u and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())))
     or (br.company_id=m.company_id and exists(select from public.hotel_property_grants g join public.hotel_properties h on h.id=g.property_id
      where g.company_id=m.company_id and g.property_id=br.property_id and h.active and g.user_id=u and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())))));
 end if;
 if audience='staff' then return br.sid is not null and hotel_private.workforce_eligible(br.company_id,br.property_id,u);end if;
 if audience='guest' then return br.sid is null and not public.hotel_has_platform_role() and not exists(select from public.hotel_memberships m where m.user_id=u and m.active);end if;
 return false;
end $$;
revoke all on function hotel_private.portal_allowed(text) from public,anon;
grant execute on function hotel_private.portal_allowed(text) to authenticated;
create table hotel_private.portal_bindings(
 sid uuid primary key references auth.sessions(id) on delete cascade,
 actor uuid not null,
 audience text not null check(audience in ('platform','management','staff','guest'))
);
alter table hotel_private.portal_bindings enable row level security;
revoke all on hotel_private.portal_bindings from public,anon,authenticated,service_role;

create function hotel_private.portal_session(requested text)
returns text language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); s uuid; bound text;
begin
 if not hotel_private.current_session_exists() or not exists(
   select from auth.users where id=u and email_confirmed_at is not null and deleted_at is null
    and is_anonymous is false and (banned_until is null or banned_until<=now())
 ) then return null;end if;
 s:=(auth.jwt()->>'session_id')::uuid;
 if requested is not null then
  if not coalesce(hotel_private.portal_allowed(requested),false) then return null;end if;
  insert into hotel_private.portal_bindings(sid,actor,audience) values(s,u,requested) on conflict(sid) do nothing;
 end if;
 select audience into bound from hotel_private.portal_bindings where sid=s and actor=u;
 if bound is null or (requested is not null and requested<>bound)
  or not coalesce(hotel_private.portal_allowed(bound),false) then return null;end if;
 return bound;
end $$;
create function public.hotel_portal_session(requested text)
returns text language sql security invoker set search_path='' as $$select hotel_private.portal_session(requested)$$;
revoke all on function hotel_private.portal_session(text),public.hotel_portal_session(text) from public,anon,service_role;
grant execute on function hotel_private.portal_session(text),public.hotel_portal_session(text) to authenticated;
notify pgrst,'reload schema';
commit;

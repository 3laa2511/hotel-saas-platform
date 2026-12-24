begin;

-- Bind the requested portal to the verified Supabase Auth session. A browser
-- portal selector is never an authorization grant, and a session cannot switch
-- audiences after its first successful binding.
create table hotel_private.login_portals (
  sid uuid primary key references auth.sessions(id) on delete cascade,
  actor uuid not null references auth.users(id) on delete cascade,
  audience text not null check (audience in ('platform','management','staff','guest')),
  bound_at timestamptz not null default now()
);
alter table hotel_private.login_portals enable row level security;
revoke all on hotel_private.login_portals from public,anon,authenticated,service_role;

create function hotel_private.auth_session_exists() returns boolean
language sql stable security definer set search_path='' as $auth_session$
 select auth.uid() is not null
  and auth.jwt()->>'role'='authenticated'
  and auth.jwt()->>'is_anonymous' is distinct from 'true'
  and exists(
   select from auth.sessions s
   where s.id=(auth.jwt()->>'session_id')::uuid and s.user_id=auth.uid()
  )
$auth_session$;
revoke all on function hotel_private.auth_session_exists() from public,anon,authenticated,service_role;
grant execute on function hotel_private.auth_session_exists() to authenticated;

create function hotel_private.portal_allowed(audience text) returns boolean
language plpgsql stable security definer set search_path='' as $$
declare u uuid:=auth.uid(); br hotel_private.login_branches;
begin
 if u is null or not exists(
  select from auth.users a where a.id=u and a.email_confirmed_at is not null
   and a.deleted_at is null and not a.is_anonymous
   and (a.banned_until is null or a.banned_until<=now())
 ) then return false; end if;
 if not hotel_private.auth_session_exists() then return false; end if;
 select * into br from hotel_private.login_branches
  where sid=(auth.jwt()->>'session_id')::uuid and actor=u;
 if audience='platform' then
  return br.sid is null and public.hotel_has_platform_role();
 end if;
 if audience='management' then
  return exists(
   select from public.hotel_memberships m
   join public.hotel_companies co on co.id=m.company_id
   where m.user_id=u and m.active and co.active and (
    (br.sid is null and exists(
      select from public.hotel_company_grants g
      where g.company_id=m.company_id and g.user_id=u and g.revoked_at is null
       and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())
    ))
    or (br.company_id=m.company_id and (
      exists(
       select from public.hotel_property_grants g
       join public.hotel_properties h on h.id=g.property_id and h.company_id=g.company_id
       where g.company_id=m.company_id and g.property_id=br.property_id and h.active
        and g.user_id=u and g.role in ('propertyManager','revenueManager','inventoryManager')
        and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())
      )
      or exists(
       select from public.hotel_company_grants g
       where g.company_id=m.company_id and g.user_id=u and g.revoked_at is null
        and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())
      )
    ))
   )
  );
 end if;
 if audience='staff' then
  return br.sid is not null and hotel_private.workforce_eligible(br.company_id,br.property_id,u);
 end if;
 if audience='guest' then
  return br.sid is null and not public.hotel_has_platform_role()
   and not exists(select from public.hotel_memberships m where m.user_id=u and m.active);
 end if;
 return false;
end $$;
revoke all on function hotel_private.portal_allowed(text) from public,anon,authenticated,service_role;
grant execute on function hotel_private.portal_allowed(text) to authenticated;

create function hotel_private.bind_portal(requested_audience text) returns boolean
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); s uuid; saved hotel_private.login_portals;
begin
 if requested_audience not in ('platform','management','staff','guest')
  or not hotel_private.auth_session_exists()
  or not hotel_private.portal_allowed(requested_audience) then return false; end if;
 s:=(auth.jwt()->>'session_id')::uuid;
 insert into hotel_private.login_portals(sid,actor,audience)
  values(s,u,requested_audience) on conflict(sid) do nothing;
 select * into saved from hotel_private.login_portals where sid=s for update;
 if saved.sid is null then raise exception 'portal_session_binding_missing'; end if;
 if saved.actor is distinct from u then raise exception 'portal_session_actor_mismatch'; end if;
 if saved.audience is distinct from requested_audience then raise exception 'portal_session_audience_mismatch'; end if;
 if not hotel_private.portal_allowed(requested_audience) then raise exception 'portal_session_policy_changed'; end if;
 return true;
end $$;
revoke all on function hotel_private.bind_portal(text) from public,anon,authenticated,service_role;
grant execute on function hotel_private.bind_portal(text) to authenticated;

create function hotel_private.current_portal() returns text
language plpgsql stable security definer set search_path='' as $$
declare saved hotel_private.login_portals;
begin
 if not hotel_private.auth_session_exists() then return null; end if;
 select * into saved from hotel_private.login_portals
  where sid=(auth.jwt()->>'session_id')::uuid and actor=auth.uid();
 if not found or not hotel_private.portal_allowed(saved.audience) then return null; end if;
 return saved.audience;
end $$;
revoke all on function hotel_private.current_portal() from public,anon,authenticated,service_role;
grant execute on function hotel_private.current_portal() to authenticated;

-- Every normal authenticated request must use a session that has a valid,
-- immutable portal binding. Login bootstrap uses auth_session_exists() instead.
create or replace function hotel_private.current_session_exists() returns boolean
language sql stable security definer set search_path='' as $current_session$
 select hotel_private.auth_session_exists()
  and exists(
   select from hotel_private.login_portals p
   where p.sid=(auth.jwt()->>'session_id')::uuid
    and p.actor=auth.uid()
    and hotel_private.portal_allowed(p.audience)
  )
$current_session$;

-- Login branch selection runs before the portal binding exists, so it uses
-- the raw verified Auth session. All later business RPCs use current_session_exists().
create or replace function hotel_private.bind_login(branch text,renew boolean) returns boolean
language plpgsql security definer set search_path='' as $bind_login$
declare u uuid:=auth.uid(); s uuid; target record; saved hotel_private.login_branches;
begin
 if not hotel_private.auth_session_exists() then return false; end if;
 s:=(auth.jwt()->>'session_id')::uuid;
 select * into saved from hotel_private.login_branches where sid=s;
 if found then
  return saved.actor=u and exists(select from hotel_private.login_targets(u,branch) where c=saved.company_id and p=saved.property_id)
   and (renew or branch is not null);
 end if;
 if branch is null then
  return public.hotel_has_platform_role() or exists(
    select from public.hotel_company_grants g join public.hotel_memberships m using(company_id,user_id)
    join public.hotel_companies co on co.id=g.company_id where g.user_id=u and m.active and co.active
    and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
   or (not exists(select from public.hotel_memberships where user_id=u)
       and not exists(select from hotel_private.login_targets(u,null)));
 end if;
 if renew then return false; end if;
 select * into strict target from hotel_private.login_targets(u,branch);
 insert into hotel_private.login_branches values(s,u,target.c,target.p);
 return true;
exception when no_data_found or too_many_rows or unique_violation then return false;
end $bind_login$;

create function public.hotel_bind_portal(audience text) returns boolean
language sql security invoker set search_path='' as $$
 select hotel_private.bind_portal($1)
$$;
create function public.hotel_current_portal() returns text
language sql stable security invoker set search_path='' as $$
 select hotel_private.current_portal()
$$;
revoke all on function public.hotel_bind_portal(text),public.hotel_current_portal()
 from public,anon,authenticated,service_role;
grant execute on function public.hotel_bind_portal(text),public.hotel_current_portal()
 to authenticated;

notify pgrst, 'reload schema';
commit;

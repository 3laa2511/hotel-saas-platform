begin;
-- Only a digest of an independent, random server lookup secret belongs here.
create table hotel_private.login_lookup_key(singleton boolean primary key default true check(singleton), digest bytea not null check(octet_length(digest)=32));
create table hotel_private.login_branches(
 sid uuid primary key references auth.sessions(id) on delete cascade,
 actor uuid not null, company_id uuid not null, property_id uuid not null,
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
alter table hotel_private.login_lookup_key enable row level security;
alter table hotel_private.login_branches enable row level security;
revoke all on hotel_private.login_lookup_key, hotel_private.login_branches from public,anon,authenticated;

-- A pending invite permits reaching the acceptance form only. Existing grants
-- still control every operation, including discovery and invite acceptance.
create function hotel_private.login_targets(u uuid, branch text)
returns table(c uuid,p uuid) language sql stable security definer set search_path='' as $$
 select co.id,h.id from public.hotel_companies co join public.hotel_properties h on h.company_id=co.id
 join auth.users a on a.id=u and a.email_confirmed_at is not null
 where co.active and h.active and (branch is null or lower(h.code)=lower(branch)
  or lower(co.slug||'/'||h.code)=lower(branch)) and (
  (exists(select from public.hotel_memberships m where m.company_id=co.id and m.user_id=u and m.active)
   and (hotel_private.workforce_eligible(co.id,h.id,u) or exists(
    select from public.hotel_property_grants g where g.company_id=co.id and g.property_id=h.id and g.user_id=u
    and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
   or exists(select from public.hotel_company_grants g where g.company_id=co.id and g.user_id=u
    and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))))
  or exists(select from hotel_private.employee_invitations i where i.company_id=co.id and i.property_id=h.id
    and i.recipient_email=lower(a.email) and i.expires_at>now() and i.accepted_at is null and i.revoked_at is null));
$$;
revoke all on function hotel_private.login_targets(uuid,text) from public,anon,authenticated;

create function hotel_invite_private.login_alias(alias_name text,branch text,proof text) returns text
language plpgsql stable security definer set search_path='' as $$
declare result text;
begin
 if coalesce(length(proof),0)<32 or not exists(select from hotel_private.login_lookup_key where digest=sha256(convert_to(proof,'UTF8')))
 or nullif(btrim(branch),'') is null or length(branch)>96 then raise insufficient_privilege; end if;
 select min(a.email) into result from auth.users a
 where lower(split_part(a.email,'@',1))=lower(alias_name) and a.email_confirmed_at is not null
 and exists(select from hotel_private.login_targets(a.id,branch)) having count(*)=1;
 return result;
end $$;
create function public.hotel_login_alias(alias_name text,branch text,proof text) returns text
language sql stable security invoker set search_path='' as $$ select hotel_invite_private.login_alias(alias_name,branch,proof) $$;
-- The private schema is not exposed. Do not grant anon schema usage.
revoke all on function hotel_invite_private.login_alias(text,text,text),public.hotel_login_alias(text,text,text) from public,anon,authenticated;
grant execute on function hotel_invite_private.login_alias(text,text,text),public.hotel_login_alias(text,text,text) to anon;

create function hotel_private.bind_login(branch text,renew boolean) returns boolean
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); s uuid; target record; saved hotel_private.login_branches;
begin
 if not hotel_private.current_session_exists() then return false; end if;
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
end $$;
create function public.hotel_bind_login(branch text,renew boolean) returns boolean
language sql security invoker set search_path='' as $$select hotel_private.bind_login(branch,renew)$$;
revoke all on function hotel_private.bind_login(text,boolean),public.hotel_bind_login(text,boolean) from public,anon,authenticated;
grant execute on function hotel_private.bind_login(text,boolean),public.hotel_bind_login(text,boolean) to authenticated;

create function hotel_private.branch_directory(data jsonb) returns jsonb
language sql stable security definer set search_path='' as $$
 select coalesce((select jsonb_build_object('count',jsonb_array_length(q.items),'items',q.items)
 from hotel_private.login_branches b cross join lateral (
 select coalesce(jsonb_agg(x),'[]'::jsonb) items from jsonb_array_elements(data->'items') x
 where x->>'company_id'=b.company_id::text and x->>'property_id'=b.property_id::text) q
 where b.sid=(auth.jwt()->>'session_id')::uuid and b.actor=auth.uid()),data)
$$;
revoke all on function hotel_private.branch_directory(jsonb) from public,anon,authenticated;
grant execute on function hotel_private.branch_directory(jsonb) to authenticated;
create or replace function public.hotel_workspace_directory() returns jsonb language sql stable security invoker set search_path='' as $$select hotel_private.branch_directory(hotel_private.workspace_directory())$$;
create or replace function public.hotel_workforce_scopes() returns jsonb language sql stable security invoker set search_path='' as $$select hotel_private.branch_directory(hotel_private.workforce_scopes())$$;
-- Check the requested operating scope against the authenticated session.
-- This restricts a selection, never substitutes for underlying role checks.
create function hotel_private.branch_session(c uuid,p uuid,invite uuid) returns boolean
language plpgsql stable security definer set search_path='' as $$
declare b hotel_private.login_branches;
begin
 if not hotel_private.current_session_exists() then return false; end if;
 select * into b from hotel_private.login_branches where sid=(auth.jwt()->>'session_id')::uuid;
 if not found then return true; end if;
 if b.actor<>auth.uid() or not exists(select from hotel_private.login_targets(b.actor,null) t
   where t.c=b.company_id and t.p=b.property_id) then return false; end if;
 if invite is not null then
  return exists(select from hotel_private.employee_invitations i where i.id=invite and i.company_id=b.company_id and i.property_id=b.property_id);
 end if;
 return (c is null or c=b.company_id) and (p is null or p=b.property_id);
end $$;
create function public.hotel_branch_session(c uuid,p uuid,invite uuid) returns boolean
language sql stable security invoker set search_path='' as $$select hotel_private.branch_session(c,p,invite)$$;
revoke all on function hotel_private.branch_session(uuid,uuid,uuid),public.hotel_branch_session(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.branch_session(uuid,uuid,uuid),public.hotel_branch_session(uuid,uuid,uuid) to authenticated;
commit;

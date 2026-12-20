begin;
-- A scoped employee session must have a verified branch binding. Central grants and verified guest sessions retain their original authorized entry points.
create or replace function hotel_private.branch_session(c uuid,p uuid,invite uuid) returns boolean
language plpgsql stable security definer set search_path='' as $$
declare b hotel_private.login_branches;
begin
 if not hotel_private.current_session_exists() or not exists(select from auth.users a where a.id=auth.uid() and a.email_confirmed_at is not null and a.deleted_at is null and not a.is_anonymous and (a.banned_until is null or a.banned_until<=now())) then return false; end if;
 select * into b from hotel_private.login_branches where sid=(auth.jwt()->>'session_id')::uuid;
 if not found then
  if public.hotel_has_platform_role() then return true; end if;
  if exists(select from public.hotel_company_grants g join public.hotel_memberships m on m.company_id=g.company_id and m.user_id=g.user_id and m.active join public.hotel_companies co on co.id=g.company_id and co.active
    where g.user_id=auth.uid() and (c is null or g.company_id=c) and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())) then return true;end if;
  return not exists(select from public.hotel_memberships m where m.user_id=auth.uid()) and not exists(select from hotel_private.login_targets(auth.uid(),null));
 end if;
 if b.actor<>auth.uid() or not exists(select from hotel_private.login_targets(b.actor,null) t
   where t.c=b.company_id and t.p=b.property_id) then return false; end if;
 if invite is not null then
  return exists(select from hotel_private.employee_invitations i where i.id=invite and i.company_id=b.company_id and i.property_id=b.property_id);
 end if;
 return (c is null or c=b.company_id) and (p is null or p=b.property_id);
end $$;
create or replace function hotel_private.can_allocate_room(actor uuid,c uuid,p uuid)
returns boolean language sql stable security invoker set search_path='' as $$
 select actor is not null and actor=auth.uid() and hotel_private.branch_session(c,p,null)
 and exists(select 1 from public.hotel_companies co join public.hotel_properties pr on pr.company_id=co.id where co.id=c and pr.id=p and co.active and pr.active)
 and exists(select 1 from public.hotel_memberships m where m.company_id=c and m.user_id=actor and m.active)
 and (
 exists(select 1 from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=actor and g.role in ('propertyManager','revenueManager') and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) and g.revoked_at is null)
 or exists(select 1 from public.hotel_department_grants g join public.hotel_departments d on d.company_id=g.company_id and d.property_id=g.property_id and d.id=g.department_id where g.company_id=c and g.property_id=p and g.user_id=actor and g.role in ('frontDeskManager','frontDesk') and d.code='frontOffice' and d.active and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) and g.revoked_at is null)
 )
$$;
create or replace function hotel_private.can_publish_offer(c uuid,p uuid)
returns boolean language sql stable security invoker set search_path='' as $$
 select hotel_private.branch_session(c,p,null) and exists(
 select 1 from public.hotel_property_grants g
 join public.hotel_memberships m on m.company_id=g.company_id and m.user_id=g.user_id
 join public.hotel_properties pr on pr.company_id=g.company_id and pr.id=g.property_id
 join public.hotel_companies co on co.id=g.company_id
 where g.company_id=c and g.property_id=p and g.user_id=auth.uid()
 and g.role in ('propertyManager','revenueManager') and g.revoked_at is null and g.starts_at<=now()
 and (g.ends_at is null or g.ends_at>now()) and m.active and pr.active and co.active)
$$;
create or replace function hotel_private.can_record_settlement(c uuid,p uuid)
returns boolean language sql stable security invoker set search_path='' as $$
 select hotel_private.branch_session(c,p,null) and exists(
 select 1 from public.hotel_company_grants g
 join public.hotel_memberships m on m.company_id=g.company_id and m.user_id=g.user_id
 join public.hotel_companies co on co.id=g.company_id and co.active
 join public.hotel_properties pr on pr.company_id=g.company_id and pr.id=p and pr.active
 where g.company_id=c and g.user_id=auth.uid() and g.role='financeDirector' and m.active
 and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
$$;
create or replace function hotel_private.owns_booking(c uuid,p uuid,res uuid)
returns boolean language sql stable security invoker set search_path='' as $$
 select hotel_private.branch_session(c,p,null) and exists(
 select 1 from hotel_private.customer_reservation_links l join public.hotel_properties pr on pr.company_id=l.company_id and pr.id=l.property_id
 join public.hotel_companies co on co.id=pr.company_id where l.company_id=c and l.property_id=p and l.reservation_id=res and l.user_id=auth.uid() and l.revoked_at is null and pr.active and co.active)
$$;
create or replace function hotel_private.can_issue_staff_invite(actor uuid,c uuid,p uuid,d uuid,r text)
returns boolean language sql stable security invoker set search_path='' as $$
 select (auth.uid() is distinct from actor or hotel_private.branch_session(c,p,null)) and r in ('frontDesk','housekeeping','foodBeverageStaff','guestRelations')
 and exists(select 1 from public.hotel_companies x join public.hotel_properties y on y.company_id=x.id join public.hotel_departments z on z.company_id=y.company_id and z.property_id=y.id
 where x.id=c and y.id=p and z.id=d and x.active and y.active and z.active and public.hotel_department_role_matches(z.code,r))
 and exists(select 1 from public.hotel_memberships m where m.company_id=c and m.user_id=actor and m.active)
 and (
 exists(select 1 from public.hotel_company_grants g where g.company_id=c and g.user_id=actor and g.role in ('companyOwner','headOfficeAdmin','hrManager') and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
 or exists(select 1 from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=actor and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
 )
$$;
commit;

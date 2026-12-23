-- Independent PostgreSQL profile only. Install after foundation/portal.
-- A confirmed account with a live invitation may reach the acceptance form,
-- but must not acquire any operational access from the invitation itself.
begin;
create function hotel_private.portal_pending_staff_invite() returns boolean
language sql stable security definer set search_path='' as $$
 select hotel_private.current_session_exists() and exists (
  select 1 from hotel_private.login_branches b
  join auth.users u on u.id=b.actor
  join hotel_private.employee_invitations i on i.company_id=b.company_id and i.property_id=b.property_id
   and i.recipient_email=lower(btrim(u.email))
  where b.sid=(auth.jwt()->>'session_id')::uuid and b.actor=auth.uid()
   and u.email_confirmed_at is not null and u.deleted_at is null and not u.is_anonymous
   and (u.banned_until is null or u.banned_until<=now())
   and i.issued_by<>b.actor and i.accepted_at is null and i.revoked_at is null and i.expires_at>now()
   and hotel_private.can_issue_staff_invite(i.issued_by,i.company_id,i.property_id,i.department_id,i.assigned_role)
 );
$$;
revoke all on function hotel_private.portal_pending_staff_invite() from public,anon;
grant execute on function hotel_private.portal_pending_staff_invite() to authenticated;
commit;

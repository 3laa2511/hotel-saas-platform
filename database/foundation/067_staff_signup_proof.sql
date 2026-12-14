-- Invitation proof before account signup; no membership or grant mutation.
begin;
-- Public entry point intentionally callable without an Auth session. A valid random
-- invitation secret, matching recipient and still-authorized issuer are all required.
-- Returns a boolean only; never returns email, scope, account existence or token.
create function public.hotel_staff_signup_allowed(inv uuid,secret text,email text) returns boolean
language sql volatile security definer set search_path='' as $$
 select coalesce(inv is not null and length(secret)=64 and secret ~ '^[0-9a-f]{64}$'
 and length(email) between 3 and 254 and exists(
 select 1 from hotel_private.employee_invitations i
 where i.id=inv and i.token_hash=sha256(convert_to(secret,'UTF8')) and i.recipient_email=lower(btrim(email))
 and i.accepted_at is null and i.revoked_at is null and i.expires_at>clock_timestamp()
 and hotel_private.can_issue_staff_invite(i.issued_by,i.company_id,i.property_id,i.department_id,i.assigned_role)),false)
$$;
revoke all on function public.hotel_staff_signup_allowed(uuid,text,text) from public,anon,authenticated;
grant execute on function public.hotel_staff_signup_allowed(uuid,text,text) to anon;
commit;

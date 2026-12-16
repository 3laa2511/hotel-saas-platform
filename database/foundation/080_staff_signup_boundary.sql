-- Keep the anonymous proof API narrow. Never grant anon USAGE on hotel_private.
-- This helper schema must stay outside the Data API exposed schema list.
begin;
create schema hotel_invite_private;
revoke all on schema hotel_invite_private from public, anon, authenticated;
grant usage on schema hotel_invite_private to anon;

-- Preserve 067's checks and its empty search_path, including issuer authorization,
-- expiry, single-recipient binding and revocation. No direct table grants.
alter function public.hotel_staff_signup_allowed(uuid,text,text)
  set schema hotel_invite_private;
revoke all on function hotel_invite_private.hotel_staff_signup_allowed(uuid,text,text)
  from public, anon, authenticated;
grant execute on function hotel_invite_private.hotel_staff_signup_allowed(uuid,text,text) to anon;

create function public.hotel_staff_signup_allowed(inv uuid, secret text, email text)
returns boolean language sql volatile security invoker set search_path = '' as $$
  select case
    when inv is not null and octet_length(secret) = 64 and octet_length(email) between 3 and 1016
      then hotel_invite_private.hotel_staff_signup_allowed(inv,secret,email)
    else false
  end
$$;
revoke all on function public.hotel_staff_signup_allowed(uuid,text,text)
  from public, anon, authenticated;
grant execute on function public.hotel_staff_signup_allowed(uuid,text,text) to anon;
commit;

begin;
-- First-time walk-in guests can register using the same privately handed booking claim.
-- The proof creates no users, roles or memberships; Supabase Auth confirms the email.
create function hotel_invite_private.guest_signup_allowed(c uuid,p uuid,res uuid,secret text,email_address text)
returns boolean language sql volatile security definer set search_path='' as $$
 select coalesce(length(secret)=64 and secret ~ '^[0-9a-f]{64}$' and length(email_address) between 3 and 254 and exists(
 select from hotel_private.customer_reservation_links l
 join hotel_private.reservations r on r.id=l.reservation_id and r.company_id=l.company_id and r.property_id=l.property_id
 join public.hotel_properties h on h.id=l.property_id and h.company_id=l.company_id and h.active
 join public.hotel_companies co on co.id=l.company_id and co.active
 where l.company_id=c and l.property_id=p and l.reservation_id=res and l.token_hash=sha256(convert_to(secret,'UTF8'))
 and l.user_id is null and l.revoked_at is null and l.expires_at>clock_timestamp()
 and r.status in ('confirmed','hold') and r.guest_email=lower(btrim(email_address))),false)
$$;
revoke all on function hotel_invite_private.guest_signup_allowed(uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function hotel_invite_private.guest_signup_allowed(uuid,uuid,uuid,text,text) to anon;
create function public.hotel_guest_signup_allowed(c uuid,p uuid,res uuid,secret text,email_address text)
returns boolean language sql volatile security invoker set search_path='' as $$
 select case when c is not null and p is not null and res is not null and octet_length(secret)=64 and octet_length(email_address) between 3 and 1016
 then hotel_invite_private.guest_signup_allowed(c,p,res,secret,email_address) else false end
$$;
revoke all on function public.hotel_guest_signup_allowed(uuid,uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function public.hotel_guest_signup_allowed(uuid,uuid,uuid,text,text) to anon;
commit;

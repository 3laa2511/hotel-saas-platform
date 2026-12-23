-- Independent PostgreSQL forward installation. No account is created until
-- both the email confirmation token and the chosen password are presented.
begin;
create table auth.pending_staff_signup(
 invitation_id uuid primary key references hotel_private.employee_invitations(id) on delete cascade,
 email text not null,
 password_hash text not null,
 token_digest text not null unique check(token_digest ~ '^[0-9a-f]{64}$'),
 expires_at timestamptz not null,
 attempts int not null default 0 check(attempts between 0 and 5)
);
alter table auth.pending_staff_signup enable row level security;
revoke all on auth.pending_staff_signup from public,anon,authenticated,hotel_runtime;

create function auth.prepare_staff_signup(inv uuid,secret text,address text,new_hash text,fingerprint text)
returns boolean language plpgsql security definer set search_path='' as $$
declare tries int; k text:=encode(sha256(convert_to('staff-signup:'||inv::text,'UTF8')),'hex');
begin
 if not hotel_invite_private.hotel_staff_signup_allowed(inv,secret,address)
  or fingerprint !~ '^[0-9a-f]{64}$' or new_hash !~ '^\$2[aby]\$12\$[./A-Za-z0-9]{53}$'
  then return false; end if;
 if exists(select from auth.users where lower(email)=address and deleted_at is null) then return false; end if;
 insert into auth.attempts(identifier,since,attempts) values(k,now(),1)
 on conflict(identifier) do update set attempts=case when auth.attempts.since<now()-interval '15 minutes' then 1 else least(auth.attempts.attempts+1,4) end,
 since=case when auth.attempts.since<now()-interval '15 minutes' then now() else auth.attempts.since end returning auth.attempts.attempts into tries;
 if tries>3 then return false; end if;
 insert into auth.pending_staff_signup(invitation_id,email,password_hash,token_digest,expires_at)
 values(inv,address,new_hash,fingerprint,now()+interval '15 minutes')
 on conflict(invitation_id) do update set email=excluded.email,password_hash=excluded.password_hash,token_digest=excluded.token_digest,expires_at=excluded.expires_at,attempts=0;
 return true;
end $$;

create function auth.staff_signup_password(fingerprint text) returns text
language sql volatile security definer set search_path='' as $$
 update auth.pending_staff_signup set attempts=attempts+1 where token_digest=fingerprint and expires_at>now() and attempts<5 returning password_hash;
$$;

create function auth.cancel_staff_signup(fingerprint text) returns void
language sql security definer set search_path='' as $$
 delete from auth.pending_staff_signup where token_digest=fingerprint;
$$;

create function auth.finish_staff_signup(fingerprint text,verified_hash text) returns boolean
language plpgsql security definer set search_path='' as $$
declare pending auth.pending_staff_signup; invite hotel_private.employee_invitations; actor uuid;
begin
 select * into pending from auth.pending_staff_signup where token_digest=fingerprint and expires_at>clock_timestamp() and password_hash=verified_hash for update;
 if not found then return false; end if;
 select * into invite from hotel_private.employee_invitations where id=pending.invitation_id for update;
 if not found or invite.revoked_at is not null or invite.accepted_at is not null or invite.expires_at<=clock_timestamp()
 or invite.recipient_email<>pending.email
 or not hotel_private.can_issue_staff_invite(invite.issued_by,invite.company_id,invite.property_id,invite.department_id,invite.assigned_role)
 then return false; end if;
 -- Existing accounts are never overwritten, even if one was created after issuance.
 insert into auth.users(email,encrypted_password,email_confirmed_at) values(pending.email,pending.password_hash,clock_timestamp())
 on conflict do nothing returning id into actor;
 if actor is null then return false; end if;
 delete from auth.pending_staff_signup where invitation_id=pending.invitation_id;
 return true;
end $$;
revoke all on function auth.prepare_staff_signup(uuid,text,text,text,text),auth.staff_signup_password(text),
 auth.cancel_staff_signup(text),auth.finish_staff_signup(text,text) from public,anon,authenticated;
grant execute on function auth.prepare_staff_signup(uuid,text,text,text,text),auth.staff_signup_password(text),
 auth.cancel_staff_signup(text),auth.finish_staff_signup(text,text) to hotel_runtime;
commit;

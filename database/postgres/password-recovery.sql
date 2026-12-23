-- Forward installation for the independent PostgreSQL profile only.
-- Run after bootstrap/foundation/portal in a disposable cluster first.
begin;
create table auth.password_recovery (
 user_id uuid primary key references auth.users(id) on delete cascade,
 email_at_issue text not null,
 token_digest text not null unique check(token_digest ~ '^[0-9a-f]{64}$'),
 expires_at timestamptz not null
);
alter table auth.password_recovery enable row level security;
revoke all on auth.password_recovery from public,anon,authenticated,hotel_runtime;

create function auth.issue_password_recovery(address text, fingerprint text, throttle_key text)
returns text language plpgsql security definer set search_path='' as $$
declare account auth.users; attempts int;
begin
 if fingerprint !~ '^[0-9a-f]{64}$' or throttle_key !~ '^[0-9a-f]{64}$' then return null; end if;
 insert into auth.attempts(identifier,since,attempts) values(throttle_key,now(),1)
 on conflict(identifier) do update set
 attempts=case when auth.attempts.since<now()-interval '15 minutes' then 1 else least(auth.attempts.attempts+1,4) end,
 since=case when auth.attempts.since<now()-interval '15 minutes' then now() else auth.attempts.since end
 returning auth.attempts.attempts into attempts;
 if attempts>3 then return null; end if;
 select * into account from auth.users u where lower(u.email)=address and u.email_confirmed_at is not null
 and u.deleted_at is null and not u.is_anonymous and (u.banned_until is null or u.banned_until<=now())
 for update;
 if not found then return null; end if;
 insert into auth.password_recovery(user_id,email_at_issue,token_digest,expires_at)
 values(account.id,account.email,fingerprint,now()+interval '15 minutes')
 on conflict(user_id) do update set email_at_issue=excluded.email_at_issue,token_digest=excluded.token_digest,expires_at=excluded.expires_at;
 return account.email;
end $$;

create function auth.cancel_password_recovery(fingerprint text) returns void
language sql security definer set search_path='' as $$
 delete from auth.password_recovery where token_digest=fingerprint;
$$;

create function auth.password_recovery_exists(fingerprint text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select from auth.password_recovery where token_digest=fingerprint and expires_at>now());
$$;

create function auth.consume_password_recovery(fingerprint text,new_hash text) returns boolean
language plpgsql security definer set search_path='' as $$
declare actor uuid; target_email text;
begin
 if new_hash !~ '^\$2[aby]\$12\$[./A-Za-z0-9]{53}$' then return false; end if;
 select user_id,email_at_issue into actor,target_email from auth.password_recovery where token_digest=fingerprint and expires_at>now();
 if not found then return false; end if;
 -- Serialize with password verification and new recovery issuance.
 perform 1 from auth.users u where u.id=actor and u.email=target_email and u.email_confirmed_at is not null
 and u.deleted_at is null and not u.is_anonymous and (u.banned_until is null or u.banned_until<=now()) for update;
 if not found then return false; end if;
 delete from auth.password_recovery where user_id=actor and token_digest=fingerprint and expires_at>clock_timestamp();
 if not found then return false; end if;
 update auth.users set encrypted_password=new_hash where id=actor;
 delete from auth.sessions where user_id=actor;
 return true;
end $$;

-- Prevent issuing a fresh session using an old hash verified before a reset.
create function auth.lock_login_account(actor uuid,verified_hash text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 perform 1 from auth.users u where u.id=actor and u.encrypted_password=verified_hash
 and u.email_confirmed_at is not null and u.deleted_at is null and not u.is_anonymous
 and (u.banned_until is null or u.banned_until<=now()) for update;
 return found;
end $$;
revoke all on function auth.issue_password_recovery(text,text,text),auth.cancel_password_recovery(text),
 auth.password_recovery_exists(text),auth.consume_password_recovery(text,text),auth.lock_login_account(uuid,text) from public,anon,authenticated;
grant execute on function auth.issue_password_recovery(text,text,text),auth.cancel_password_recovery(text),
 auth.password_recovery_exists(text),auth.consume_password_recovery(text,text),auth.lock_login_account(uuid,text) to hotel_runtime;
commit;

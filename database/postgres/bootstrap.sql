-- Clean PostgreSQL cluster only. Never run against a populated installation.
begin;
create role anon nologin;
create role authenticated nologin;
create role service_role nologin;
create role hotel_runtime nologin noinherit;
grant authenticated, anon to hotel_runtime;
revoke create on schema public from public;
create schema auth;
revoke all on schema auth from public;
create table auth.users(
 id uuid primary key default gen_random_uuid(),email text,email_confirmed_at timestamptz,
 deleted_at timestamptz,banned_until timestamptz,is_anonymous boolean not null default false,
 encrypted_password text
);
create unique index account_email on auth.users(lower(email)) where deleted_at is null;
create table auth.sessions(id uuid primary key,user_id uuid not null references auth.users(id) on delete cascade);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
grant usage on schema auth to anon,authenticated,hotel_runtime;
grant execute on function auth.uid(),auth.jwt() to anon,authenticated;
create table auth.portal_sessions(
 sid uuid primary key references auth.sessions(id) on delete cascade,
 audience text not null check(audience in ('platform','management','staff','guest')),
 access_digest text unique not null,refresh_digest text unique not null,
 access_until timestamptz not null,expires_at timestamptz not null
);
create table auth.attempts(identifier text primary key,since timestamptz not null,attempts int not null);
grant select on auth.users to hotel_runtime;
grant select,insert,delete on auth.sessions to hotel_runtime;
grant select,insert,update,delete on auth.portal_sessions,auth.attempts to hotel_runtime;
-- Metadata compatibility for historical DDL. No file reads/writes are permitted.
create schema storage;
create table storage.buckets(id text primary key,name text not null,public boolean not null default false,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text not null references storage.buckets(id),name text not null,metadata jsonb,unique(bucket_id,name));
alter table storage.objects enable row level security;
alter table storage.buckets enable row level security;
create function storage.allow_only_operation(op text) returns boolean language sql stable as $$ select false $$;
commit;

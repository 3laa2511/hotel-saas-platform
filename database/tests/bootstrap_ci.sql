-- Disposable CI database only. Never run against a hosted Auth schema.
create role anon nologin;
create role authenticated nologin;
-- Supabase creates this elevated API role; financial and stock migrations revoke from it.
create role service_role nologin bypassrls;
create schema auth;
create table auth.users(id uuid primary key);
create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
grant usage on schema auth to anon,authenticated;
grant execute on function auth.uid() to anon,authenticated;

-- Minimal session contract for isolated tests only; not a JWT verification implementation.
create table auth.sessions(id uuid primary key,user_id uuid not null references auth.users(id) on delete cascade);
create function auth.jwt() returns jsonb language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb $$;
revoke all on auth.sessions from public,anon,authenticated;
grant execute on function auth.jwt() to authenticated;

-- Minimal verified email fields for invitation acceptance tests.
alter table auth.users add column email text, add column email_confirmed_at timestamptz,
  add column deleted_at timestamptz, add column banned_until timestamptz,
  add column is_anonymous boolean not null default false;

-- B1.2d: session existence check for authenticated requests.
-- Apply only with a dedicated Supabase Auth schema; never expose hotel_private via Data API.
begin;
create schema hotel_private;
revoke all on schema hotel_private from public,anon,authenticated;
grant usage on schema hotel_private to authenticated;
-- Narrow privileged lookup: no arbitrary user/session arguments and no row contents returned.
create function hotel_private.current_session_exists()
returns boolean language plpgsql stable security definer set search_path='' as $$
declare
 caller_id uuid := auth.uid();
 claims jsonb := auth.jwt();
 session_text text := claims->>'session_id';
begin
 if caller_id is null or claims->>'role' is distinct from 'authenticated'
    or claims->>'is_anonymous' is distinct from 'false'
    or session_text is null
    or session_text !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
 then return false; end if;
 return exists(select 1 from auth.sessions s where s.id=session_text::uuid and s.user_id=caller_id);
end
$$;
revoke all on function hotel_private.current_session_exists() from public,anon,authenticated;
grant execute on function hotel_private.current_session_exists() to authenticated;
create function public.hotel_current_session_exists()
returns boolean language sql stable security invoker set search_path='' as $$
 select hotel_private.current_session_exists()
$$;
revoke all on function public.hotel_current_session_exists() from public,anon,authenticated;
grant execute on function public.hotel_current_session_exists() to authenticated;
-- Existence checks detect removed sessions, not every Auth timeout setting.
-- Require this gate again within future sensitive database mutations.
commit;

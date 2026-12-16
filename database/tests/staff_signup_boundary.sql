-- Run with the existing staff_signup_proof.sql suite after 080 on isolated PostgreSQL.
begin;
do $$
declare
  api regprocedure := 'public.hotel_staff_signup_allowed(uuid,text,text)'::regprocedure;
  proof regprocedure := 'hotel_invite_private.hotel_staff_signup_allowed(uuid,text,text)'::regprocedure;
begin
  if exists (
    select from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='public' and p.proname like 'hotel_%' and p.prosecdef
      and has_function_privilege('anon',p.oid,'EXECUTE')
  ) then raise exception 'privileged public hotel RPC callable by anon'; end if;
  if not has_function_privilege('anon',api,'EXECUTE')
    or not has_function_privilege('anon',proof,'EXECUTE')
    or has_function_privilege('authenticated',api,'EXECUTE')
    or has_function_privilege('authenticated',proof,'EXECUTE')
    or has_schema_privilege('anon','hotel_private','USAGE')
    or has_schema_privilege('anon','hotel_invite_private','CREATE')
    or has_schema_privilege('authenticated','hotel_invite_private','USAGE')
    or has_table_privilege('anon','hotel_private.employee_invitations','SELECT,INSERT,UPDATE,DELETE')
  then raise exception 'unexpected proof privileges'; end if;
end $$;
set local role anon;
do $$ begin
  if public.hotel_staff_signup_allowed(null,null,null) is distinct from false
    or public.hotel_staff_signup_allowed(gen_random_uuid(),repeat('f',65),'demo@example.test') is distinct from false
    or public.hotel_staff_signup_allowed(gen_random_uuid(),repeat('f',64),repeat('x',1017)) is distinct from false
  then raise exception 'invalid invitation shape accepted'; end if;
end $$;
reset role;
set local role authenticated;
do $$ begin
  begin
    perform public.hotel_staff_signup_allowed(gen_random_uuid(),repeat('f',64),'demo@example.test');
    raise exception 'signed-in role used anonymous proof';
  exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;

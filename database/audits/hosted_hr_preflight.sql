-- Read-only staging gate. Never seed auth or use CI adapters here.
select
 (select count(*) from supabase_migrations.schema_migrations) as migrations,
 (select count(*) from public.hotel_companies) as companies,
 (select count(*) from auth.users) as auth_accounts,
 (select count(*) from pg_tables where schemaname in ('public','hotel_private','hotel_invite_private') and not rowsecurity) as unprotected_tables,
 (select count(*) from pg_tables where schemaname in ('hotel_private','hotel_invite_private') and (has_table_privilege('anon',format('%I.%I',schemaname,tablename),'SELECT') or has_table_privilege('authenticated',format('%I.%I',schemaname,tablename),'SELECT'))) as directly_readable_private_tables,
 (select count(*) from pg_tables where schemaname in ('public','hotel_private','hotel_invite_private') and (has_table_privilege('anon',format('%I.%I',schemaname,tablename),'INSERT,UPDATE,DELETE') or has_table_privilege('authenticated',format('%I.%I',schemaname,tablename),'INSERT,UPDATE,DELETE'))) as directly_writable_tables,
 (select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='public' and p.proname like 'hotel_%' and p.prosecdef and has_function_privilege('anon',p.oid,'EXECUTE')) as anonymous_public_definers,
 has_schema_privilege('anon','hotel_private','USAGE') as anonymous_private_usage,
 (select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='hotel_invite_private' and has_function_privilege('anon',p.oid,'EXECUTE')) as anonymous_invite_helpers,
 public.hotel_staff_signup_allowed('00000000-0000-0000-0000-000000000000',repeat('0',64),'invalid@example.test') as invalid_invitation,
 (select coalesce(jsonb_agg(jsonb_build_object('id',id,'public',public,'file_size_limit',file_size_limit,'allowed_mime_types',allowed_mime_types)),'[]'::jsonb) from storage.buckets where id like '%hr%') as hr_buckets;

-- Dedicated hosted staging only. Read-only aggregate storage readiness; never change managed storage metadata.
select
 (select count(*) from storage.buckets where id='hotel-hr-private-v1' and not public and file_size_limit=4194304 and allowed_mime_types=array['application/pdf']::text[]) as valid_private_bucket,
 (select count(*) from pg_policies where schemaname='storage' and tablename='objects' and policyname in ('hr_private_anon_guard','hr_private_insert_guard','hr_private_read_guard','hr_private_update_guard','hr_private_delete_guard') and permissive='RESTRICTIVE') as restrictive_object_guards,
 (select count(*) from pg_policies where schemaname='storage' and tablename='buckets' and policyname in ('hr_private_bucket_insert_guard','hr_private_bucket_update_guard','hr_private_bucket_delete_guard') and permissive='RESTRICTIVE') as restrictive_bucket_guards,
 (select count(*) from pg_policies where schemaname='storage' and tablename='objects' and policyname in ('hr_private_insert','hr_private_read') and permissive='PERMISSIVE') as scoped_object_policies,
 (select count(*) from hotel_private.hr_file_scanners s join auth.users u on u.id=s.user_id where s.enabled and u.email_confirmed_at is not null and not exists(select 1 from public.hotel_memberships m where m.user_id=s.user_id and m.active)) as eligible_scanners,
 (select count(*) from hotel_private.hr_file_scanners where enabled) as enabled_scanners,
 (select count(*) from storage.objects where bucket_id='hotel-hr-private-v1') as stored_objects,
 (select count(*) from hotel_private.hr_document_files) as file_records,
 (select count(*) from hotel_private.hr_document_files where status in ('queued','scanning')) as waiting_for_scan,
 (select count(*) from pg_proc f join pg_namespace n on n.oid=f.pronamespace where n.nspname='public' and f.proname like 'hotel_hr_file_%' and has_function_privilege('anon',f.oid,'EXECUTE')) as anonymous_file_rpcs,
 (select count(*) from pg_tables where schemaname='hotel_private' and tablename in ('hr_file_scanners','hr_document_files','hr_file_access_events') and rowsecurity and not has_table_privilege('anon',format('%I.%I',schemaname,tablename),'SELECT,INSERT,UPDATE,DELETE') and not has_table_privilege('authenticated',format('%I.%I',schemaname,tablename),'SELECT,INSERT,UPDATE,DELETE')) as protected_file_tables;

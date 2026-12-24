-- 137: Publish the authenticated Guest CRM RPC through the PostgREST schema cache.
begin;
notify pgrst, 'reload schema';
commit;
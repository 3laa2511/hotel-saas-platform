-- Disposable storage metadata adapter. Not a Storage server; tests RLS/operation gates only.
create schema storage;
create table storage.buckets(id text primary key,name text not null,public boolean not null default false,file_size_limit bigint,allowed_mime_types text[]);
create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text not null references storage.buckets(id),name text not null,metadata jsonb,unique(bucket_id,name));
alter table storage.objects enable row level security;
alter table storage.buckets enable row level security;
grant select,insert,update,delete on storage.buckets to authenticated,anon;
create policy test_broad_buckets on storage.buckets for all to authenticated,anon using(true) with check(true);
grant usage on schema storage to authenticated,anon;
grant select,insert,update,delete on storage.objects to authenticated,anon;
create function storage.allow_only_operation(op text) returns boolean language sql stable as $$ select current_setting('hotel_test.storage_operation',true)=op $$;
grant execute on function storage.allow_only_operation(text) to authenticated,anon;
-- Intentionally broad existing policies to verify restrictive HR guards.
create policy test_broad on storage.objects for all to authenticated,anon using(true) with check(true);

-- Private immutable PDF attachment boundary. Apply only to a dedicated hotel Storage project.
begin;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('hotel-hr-private-v1','hotel-hr-private-v1',false,4194304,array['application/pdf']) on conflict(id) do nothing;
do $$ begin
 if not exists(select 1 from storage.buckets b where b.id='hotel-hr-private-v1' and not b.public and b.file_size_limit=4194304 and b.allowed_mime_types=array['application/pdf']::text[]) then raise exception 'unsafe_hr_bucket';end if;
end $$;
-- Existing broad bucket policies must not let ordinary accounts make the HR bucket public or remove it.
create policy hr_private_bucket_insert_guard on storage.buckets as restrictive for insert to anon,authenticated with check(id<>'hotel-hr-private-v1');
create policy hr_private_bucket_update_guard on storage.buckets as restrictive for update to anon,authenticated using(id<>'hotel-hr-private-v1') with check(id<>'hotel-hr-private-v1');
create policy hr_private_bucket_delete_guard on storage.buckets as restrictive for delete to anon,authenticated using(id<>'hotel-hr-private-v1');
create table hotel_private.hr_file_scanners(user_id uuid primary key references auth.users(id),enabled boolean not null default false);
create table hotel_private.hr_document_files(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,document_id uuid not null,
 request_id uuid not null,uploaded_by uuid not null,size_bytes int not null check(size_bytes between 5 and 4194304),
 expected_sha text not null check(expected_sha~'^[0-9a-f]{64}$'),created_at timestamptz not null default clock_timestamp(),
 reserved_until timestamptz not null default clock_timestamp()+interval '15 minutes',
 status text not null default 'reserved' check(status in ('reserved','queued','scanning','clean','rejected','failed')),
 object_id uuid,claim_id uuid,scanner_id uuid,lease_until timestamptz,finished_at timestamptz,observed_sha text,scanner_version text,
 unique(company_id,property_id,request_id),unique(object_id),
 foreign key(company_id,property_id,document_id) references hotel_private.hr_document_records(company_id,property_id,id),
 check(status<>'clean' or (object_id is not null and claim_id is not null and scanner_id is not null and finished_at is not null and observed_sha is not null and observed_sha=expected_sha and scanner_version is not null))
);
create unique index hr_document_file_one_active on hotel_private.hr_document_files(document_id) where status in ('reserved','queued','scanning','clean');
alter table hotel_private.hr_file_scanners enable row level security;
alter table hotel_private.hr_document_files enable row level security;
revoke all on hotel_private.hr_file_scanners,hotel_private.hr_document_files from public,anon,authenticated;
create function hotel_private.hr_file_scanner() returns boolean language sql stable security definer set search_path='' as $$
 select hotel_private.current_session_exists() and exists(select 1 from hotel_private.hr_file_scanners s join auth.users u on u.id=s.user_id where s.user_id=auth.uid() and s.enabled and u.email_confirmed_at is not null) and not exists(select 1 from public.hotel_memberships m where m.user_id=auth.uid() and m.active)
$$;
revoke all on function hotel_private.hr_file_scanner() from public,anon,authenticated;
create function hotel_private.hr_file_can_insert(path text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from hotel_private.hr_document_files f join hotel_private.hr_document_records d on d.id=f.document_id where path=f.id::text||'.pdf' and f.status='reserved' and f.reserved_until>clock_timestamp() and f.uploaded_by=auth.uid() and not d.archived and d.worker_id<>auth.uid() and hotel_private.workforce_manager(f.company_id,f.property_id))
$$;
create function hotel_private.hr_file_can_read(path text,oid uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from hotel_private.hr_document_files f join hotel_private.hr_document_records d on d.id=f.document_id where path=f.id::text||'.pdf' and f.object_id=oid and (
 (f.status='scanning' and f.scanner_id=auth.uid() and f.lease_until>clock_timestamp() and hotel_private.hr_file_scanner())
 or (f.status='clean' and not d.archived and (hotel_private.workforce_manager(f.company_id,f.property_id) or (d.shared and d.worker_id=auth.uid() and hotel_private.current_session_exists() and hotel_private.workforce_eligible(f.company_id,f.property_id,auth.uid()))))))
$$;
revoke all on function hotel_private.hr_file_can_insert(text),hotel_private.hr_file_can_read(text,uuid) from public,anon,authenticated;
grant execute on function hotel_private.hr_file_can_insert(text),hotel_private.hr_file_can_read(text,uuid) to authenticated;
-- Restrictive policies prevent unrelated permissive policies from accidentally opening this bucket.
-- Operation guards disallow signed URLs, listing, copying and signed uploads.
create policy hr_private_anon_guard on storage.objects as restrictive for all to anon using(bucket_id<>'hotel-hr-private-v1') with check(bucket_id<>'hotel-hr-private-v1');
create policy hr_private_insert_guard on storage.objects as restrictive for insert to authenticated with check(bucket_id<>'hotel-hr-private-v1' or (storage.allow_only_operation('object.upload') and hotel_private.hr_file_can_insert(name)));
create policy hr_private_read_guard on storage.objects as restrictive for select to authenticated using(bucket_id<>'hotel-hr-private-v1' or (storage.allow_only_operation('object.get_authenticated') and hotel_private.hr_file_can_read(name,id)));
create policy hr_private_update_guard on storage.objects as restrictive for update to authenticated using(bucket_id<>'hotel-hr-private-v1') with check(bucket_id<>'hotel-hr-private-v1');
create policy hr_private_delete_guard on storage.objects as restrictive for delete to authenticated using(bucket_id<>'hotel-hr-private-v1');
create policy hr_private_insert on storage.objects for insert to authenticated with check(bucket_id='hotel-hr-private-v1' and storage.allow_only_operation('object.upload') and hotel_private.hr_file_can_insert(name));
create policy hr_private_read on storage.objects for select to authenticated using(bucket_id='hotel-hr-private-v1' and storage.allow_only_operation('object.get_authenticated') and hotel_private.hr_file_can_read(name,id));
create function hotel_private.hr_file_reserve(c uuid,p uuid,item uuid,req uuid,bytes int,digest text) returns uuid language plpgsql security definer set search_path='' as $$
declare d hotel_private.hr_document_records%rowtype;f hotel_private.hr_document_files%rowtype;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or bytes is null or bytes not between 5 and 4194304 or digest is null or digest!~'^[0-9a-f]{64}$' then raise exception 'invalid_attachment' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('hr-file-reserve:'||c::text||':'||p::text||':'||req::text,0));
 select * into d from hotel_private.hr_document_records x where x.company_id=c and x.property_id=p and x.id=item for update;
 if not found or d.worker_id=auth.uid() or d.archived then raise exception 'scope_forbidden' using errcode='42501';end if;
 select * into f from hotel_private.hr_document_files x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if f.document_id<>item or f.uploaded_by<>auth.uid() or f.size_bytes<>bytes or f.expected_sha<>digest then raise exception 'idempotency_conflict' using errcode='22023';end if;return f.id;
 end if;
 update hotel_private.hr_document_files x set status='failed',finished_at=clock_timestamp() where x.document_id=item and x.status='reserved' and x.reserved_until<=clock_timestamp();
 if exists(select 1 from hotel_private.hr_document_files x where x.document_id=item and x.status in ('reserved','queued','scanning','clean')) or (select count(*) from hotel_private.hr_document_files x where x.document_id=item and x.created_at>clock_timestamp()-interval '1 day')>=5 then raise exception 'attachment_requires_review' using errcode='22023';end if;
 insert into hotel_private.hr_document_files(company_id,property_id,document_id,request_id,uploaded_by,size_bytes,expected_sha) values(c,p,item,req,auth.uid(),bytes,digest) returning id into f.id;
 return f.id;
end $$;
create function hotel_private.hr_file_queue(c uuid,p uuid,item uuid) returns uuid language plpgsql security definer set search_path='' as $$
declare f hotel_private.hr_document_files%rowtype;oid uuid;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select * into f from hotel_private.hr_document_files x where x.company_id=c and x.property_id=p and x.id=item for update;
 if not found or f.uploaded_by<>auth.uid() or not exists(select 1 from hotel_private.hr_document_records d where d.id=f.document_id and not d.archived and d.worker_id<>auth.uid()) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if f.status in ('queued','scanning','clean') then return item;end if;
 if f.status<>'reserved' or f.reserved_until<=clock_timestamp() then raise exception 'attachment_requires_review' using errcode='22023';end if;
 select o.id into oid from storage.objects o where o.bucket_id='hotel-hr-private-v1' and o.name=f.id::text||'.pdf' and o.metadata->>'size'=f.size_bytes::text;
 if not found then raise exception 'attachment_missing' using errcode='22023';end if;
 update hotel_private.hr_document_files x set object_id=oid,status='queued' where x.id=item;
 return item;
end $$;
create function hotel_private.hr_file_claim() returns jsonb language plpgsql security definer set search_path='' as $$
declare f hotel_private.hr_document_files%rowtype;
begin
 if not hotel_private.hr_file_scanner() then raise exception 'scope_forbidden' using errcode='42501';end if;
 select * into f from hotel_private.hr_document_files x where x.status='queued' or (x.status='scanning' and x.lease_until<=clock_timestamp()) order by x.created_at,x.id limit 1 for update skip locked;
 if not found then return null;end if;
 update hotel_private.hr_document_files x set status='scanning',claim_id=gen_random_uuid(),scanner_id=auth.uid(),lease_until=clock_timestamp()+interval '3 minutes' where x.id=f.id returning * into f;
 return jsonb_build_object('id',f.id,'claimId',f.claim_id,'size',f.size_bytes,'sha256',f.expected_sha);
end $$;
create function hotel_private.hr_file_finish(item uuid,claim uuid,verdict text,digest text,bytes int,engine text) returns boolean language plpgsql security definer set search_path='' as $$
declare f hotel_private.hr_document_files%rowtype;result text;
begin
 if not hotel_private.hr_file_scanner() then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or claim is null or verdict is null or verdict not in ('clean','rejected','failed') or engine is null or length(engine) not between 1 and 160 then raise exception 'invalid_scan' using errcode='22023';end if;
 select * into f from hotel_private.hr_document_files x where x.id=item for update;
 if not found or f.scanner_id is distinct from auth.uid() or f.claim_id is distinct from claim or f.status<>'scanning' or f.lease_until<=clock_timestamp() then raise exception 'scope_forbidden' using errcode='42501';end if;
 result:=verdict;
 if verdict='clean' and (digest is distinct from f.expected_sha or bytes is distinct from f.size_bytes or not exists(select 1 from storage.objects o where o.id=f.object_id and o.bucket_id='hotel-hr-private-v1' and o.name=f.id::text||'.pdf' and o.metadata->>'size'=f.size_bytes::text)) then result:='rejected';end if;
 update hotel_private.hr_document_files x set status=result,observed_sha=case when digest~'^[0-9a-f]{64}$' then digest else null end,scanner_version=engine,finished_at=clock_timestamp(),lease_until=null where x.id=item;
 return true;
end $$;
create function hotel_private.hr_file_register(c uuid,p uuid,self_only boolean) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare manager boolean:=self_only is false and hotel_private.workforce_manager(c,p);items jsonb;
begin
 if not hotel_private.current_session_exists() or (not manager and (self_only is distinct from true or not hotel_private.workforce_eligible(c,p,auth.uid()))) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc,x.id),'[]') into items from (select f.id,f.document_id,d.worker_id,f.size_bytes,case when f.status='reserved' and f.reserved_until<=now() then 'failed' else f.status end as status,f.created_at,f.finished_at from hotel_private.hr_document_files f join hotel_private.hr_document_records d on d.id=f.document_id where f.company_id=c and f.property_id=p and not d.archived and (manager or (d.worker_id=auth.uid() and d.shared and f.status='clean')) order by f.created_at desc,f.id limit 200) x;
 return jsonb_build_object('managerView',manager,'items',items);
end $$;
create table hotel_private.hr_file_access_events(id uuid primary key default gen_random_uuid(),file_id uuid not null references hotel_private.hr_document_files(id),actor_id uuid not null,occurred_at timestamptz not null default clock_timestamp());
alter table hotel_private.hr_file_access_events enable row level security;
revoke all on hotel_private.hr_file_access_events from public,anon,authenticated;
create function hotel_private.hr_file_download(c uuid,p uuid,item uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare f hotel_private.hr_document_files%rowtype;
begin
 select * into f from hotel_private.hr_document_files x where x.company_id=c and x.property_id=p and x.id=item and x.status='clean';
 if not found or not hotel_private.hr_file_can_read(f.id::text||'.pdf',f.object_id) then raise exception 'scope_forbidden' using errcode='42501';end if;
 insert into hotel_private.hr_file_access_events(file_id,actor_id) values(f.id,auth.uid());
 return jsonb_build_object('id',f.id,'size',f.size_bytes,'sha256',f.expected_sha);
end $$;
revoke all on function hotel_private.hr_file_reserve(uuid,uuid,uuid,uuid,int,text) from public,anon,authenticated;
grant execute on function hotel_private.hr_file_reserve(uuid,uuid,uuid,uuid,int,text) to authenticated;
create function public.hotel_hr_file_reserve(c uuid,p uuid,item uuid,req uuid,bytes int,digest text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.hr_file_reserve(c,p,item,req,bytes,digest) $$;
revoke all on function public.hotel_hr_file_reserve(uuid,uuid,uuid,uuid,int,text) from public,anon,authenticated;
grant execute on function public.hotel_hr_file_reserve(uuid,uuid,uuid,uuid,int,text) to authenticated;
revoke all on function hotel_private.hr_file_queue(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.hr_file_queue(uuid,uuid,uuid) to authenticated;
create function public.hotel_hr_file_queue(c uuid,p uuid,item uuid) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.hr_file_queue(c,p,item) $$;
revoke all on function public.hotel_hr_file_queue(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_hr_file_queue(uuid,uuid,uuid) to authenticated;
revoke all on function hotel_private.hr_file_claim() from public,anon,authenticated;
grant execute on function hotel_private.hr_file_claim() to authenticated;
create function public.hotel_hr_file_claim() returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.hr_file_claim() $$;
revoke all on function public.hotel_hr_file_claim() from public,anon,authenticated;
grant execute on function public.hotel_hr_file_claim() to authenticated;
revoke all on function hotel_private.hr_file_finish(uuid,uuid,text,text,int,text) from public,anon,authenticated;
grant execute on function hotel_private.hr_file_finish(uuid,uuid,text,text,int,text) to authenticated;
create function public.hotel_hr_file_finish(item uuid,claim uuid,verdict text,digest text,bytes int,engine text) returns boolean language sql security invoker set search_path='' as $$ select hotel_private.hr_file_finish(item,claim,verdict,digest,bytes,engine) $$;
revoke all on function public.hotel_hr_file_finish(uuid,uuid,text,text,int,text) from public,anon,authenticated;
grant execute on function public.hotel_hr_file_finish(uuid,uuid,text,text,int,text) to authenticated;
revoke all on function hotel_private.hr_file_register(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function hotel_private.hr_file_register(uuid,uuid,boolean) to authenticated;
create function public.hotel_hr_file_register(c uuid,p uuid,self_only boolean) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.hr_file_register(c,p,self_only) $$;
revoke all on function public.hotel_hr_file_register(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.hotel_hr_file_register(uuid,uuid,boolean) to authenticated;
revoke all on function hotel_private.hr_file_download(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.hr_file_download(uuid,uuid,uuid) to authenticated;
create function public.hotel_hr_file_download(c uuid,p uuid,item uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.hr_file_download(c,p,item) $$;
revoke all on function public.hotel_hr_file_download(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_hr_file_download(uuid,uuid,uuid) to authenticated;
create function hotel_private.hr_file_upload(c uuid,p uuid,item uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare f hotel_private.hr_document_files%rowtype;
begin
 select * into f from hotel_private.hr_document_files x where x.company_id=c and x.property_id=p and x.id=item;
 if not found or not hotel_private.hr_file_can_insert(f.id::text||'.pdf') then raise exception 'scope_forbidden' using errcode='42501';end if;
 return jsonb_build_object('id',f.id,'size',f.size_bytes,'sha256',f.expected_sha);
end $$;
revoke all on function hotel_private.hr_file_upload(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.hr_file_upload(uuid,uuid,uuid) to authenticated;
create function public.hotel_hr_file_upload(c uuid,p uuid,item uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.hr_file_upload(c,p,item) $$;
revoke all on function public.hotel_hr_file_upload(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_hr_file_upload(uuid,uuid,uuid) to authenticated;
grant execute on function hotel_private.hr_file_scanner() to authenticated;
create function public.hotel_hr_file_scanner_ready() returns boolean language sql security invoker set search_path='' as $$ select hotel_private.hr_file_scanner() $$;
revoke all on function public.hotel_hr_file_scanner_ready() from public,anon,authenticated;
grant execute on function public.hotel_hr_file_scanner_ready() to authenticated;
commit;

-- B1.5j: bounded weekly recurrence, published atomically.
begin;
create table hotel_private.workforce_shift_series(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,worker_id uuid not null,request_id uuid not null,created_by uuid not null,
 starts timestamptz[] not null,ends timestamptz[] not null,shift_ids uuid[] not null,reason text not null,created_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,request_id),foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 foreign key(company_id,worker_id) references public.hotel_memberships(company_id,user_id),
 check(cardinality(starts) between 2 and 12 and cardinality(starts)=cardinality(ends) and cardinality(starts)=cardinality(shift_ids)),
 check(length(btrim(reason)) between 1 and 500)
);
alter table hotel_private.workforce_shift_series enable row level security;
revoke all on hotel_private.workforce_shift_series from public,anon,authenticated;
create function hotel_private.publish_workforce_series(c uuid,p uuid,w uuid,req uuid,starts timestamptz[],ends timestamptz[],why text) returns uuid language plpgsql security definer set search_path='' as $$
declare r hotel_private.workforce_shift_series%rowtype;clean text:=nullif(btrim(why),'');tz text;j int;n int;ids uuid[]:='{}';start_local timestamp;end_local timestamp;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 n:=cardinality(starts);
 if w is null or req is null or starts is null or ends is null or n not between 2 and 12 or cardinality(ends)<>n or array_ndims(starts)<>1 or array_ndims(ends)<>1 or array_lower(starts,1)<>1 or array_lower(ends,1)<>1 or array_position(starts,null) is not null or array_position(ends,null) is not null or clean is null or length(clean)>500 then raise exception 'invalid_series' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-series:'||c::text||':'||p::text||':'||req::text,0));
 select * into r from hotel_private.workforce_shift_series x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if r.worker_id<>w or r.created_by<>auth.uid() or r.starts<>starts or r.ends<>ends or r.reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;return r.id;
 end if;
 select x.time_zone into tz from public.hotel_properties x where x.company_id=c and x.id=p;
 start_local:=starts[1] at time zone tz;end_local:=ends[1] at time zone tz;
 for j in 1..n loop
  if not isfinite(starts[j]) or not isfinite(ends[j]) or ends[j]<=starts[j] or ends[j]>starts[j]+interval '24 hours' or (starts[j] at time zone tz)<>start_local+(j-1)*interval '7 days' or (ends[j] at time zone tz)<>end_local+(j-1)*interval '7 days' then raise exception 'invalid_series' using errcode='22023';end if;
 end loop;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 for j in 1..n loop
  ids:=array_append(ids,hotel_private.publish_workforce_shift(c,p,w,gen_random_uuid(),starts[j],ends[j],clean));
 end loop;
 insert into hotel_private.workforce_shift_series(company_id,property_id,worker_id,request_id,created_by,starts,ends,shift_ids,reason) values(c,p,w,req,auth.uid(),starts,ends,ids,clean) returning id into r.id;
 return r.id;
end $$;
revoke all on function hotel_private.publish_workforce_series(uuid,uuid,uuid,uuid,timestamptz[],timestamptz[],text) from public,anon,authenticated;
grant execute on function hotel_private.publish_workforce_series(uuid,uuid,uuid,uuid,timestamptz[],timestamptz[],text) to authenticated;
create function public.hotel_publish_workforce_series(c uuid,p uuid,w uuid,req uuid,starts timestamptz[],ends timestamptz[],why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.publish_workforce_series(c,p,w,req,starts,ends,why) $$;
revoke all on function public.hotel_publish_workforce_series(uuid,uuid,uuid,uuid,timestamptz[],timestamptz[],text) from public,anon,authenticated;
grant execute on function public.hotel_publish_workforce_series(uuid,uuid,uuid,uuid,timestamptz[],timestamptz[],text) to authenticated;
commit;

-- B1.4r: preventive asset register and inspection cycles, independent of room repair tickets.
begin;
create table hotel_private.preventive_assets(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,room_id uuid,
 code text not null check(length(btrim(code)) between 1 and 40),name text not null check(length(btrim(name)) between 1 and 160),
 category text not null check(category in ('hvac','elevator','electrical','plumbing','fireSafety','appliance','furniture','other')),
 interval_days integer not null check(interval_days between 1 and 365),
 initial_due date not null check(isfinite(initial_due)),next_due date not null check(isfinite(next_due)),
 version bigint not null default 1 check(version>0),last_result text check(last_result in ('passed','needsRepair')),
 create_request_id uuid not null,created_by uuid not null,created_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,id),unique(company_id,property_id,code),unique(company_id,property_id,create_request_id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 foreign key(company_id,property_id,room_id) references hotel_private.rooms(company_id,property_id,id)
);
create table hotel_private.preventive_inspections(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,asset_id uuid not null,request_id uuid not null,
 recorded_by uuid not null,previous_version bigint not null,next_version bigint not null check(next_version=previous_version+1),
 scheduled_due date not null,inspection_day date not null,next_due date not null,
 result text not null check(result in ('passed','needsRepair')),notes text not null check(length(btrim(notes)) between 1 and 500),
 performer_kind text not null check(performer_kind in ('internal','external')),worker_id uuid,provider_name text,technician_name text,
 occurred_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,request_id),unique(asset_id,next_version),
 foreign key(company_id,property_id,asset_id) references hotel_private.preventive_assets(company_id,property_id,id),
 check((performer_kind='internal' and worker_id is not null and provider_name is null and technician_name is null) or
 (performer_kind='external' and worker_id is null and provider_name is not null and technician_name is not null and length(btrim(provider_name)) between 1 and 160 and length(btrim(technician_name)) between 1 and 160))
);
alter table hotel_private.preventive_assets enable row level security;
alter table hotel_private.preventive_inspections enable row level security;
revoke all on hotel_private.preventive_assets,hotel_private.preventive_inspections from public,anon,authenticated;
create function hotel_private.register_preventive_asset(c uuid,p uuid,r uuid,req uuid,asset_code text,asset_name text,category text,interval_days integer,first_due date)
returns uuid language plpgsql security definer set search_path='' as $$
declare a hotel_private.preventive_assets%rowtype;today date;code_clean text:=nullif(upper(btrim(asset_code)),'');name_clean text:=nullif(btrim(asset_name),'');asset uuid;
begin
 if not hotel_private.can_manage_maintenance(c,p,false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if req is null or code_clean is null or length(code_clean)>40 or name_clean is null or length(name_clean)>160 or category is null or category not in ('hvac','elevator','electrical','plumbing','fireSafety','appliance','furniture','other') or interval_days is null or interval_days not between 1 and 365 or first_due is null or not isfinite(first_due) then raise exception 'invalid_asset' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('preventive-asset:'||c::text||':'||p::text||':'||req::text,0));
 select * into a from hotel_private.preventive_assets x where x.company_id=c and x.property_id=p and x.create_request_id=req;
 if found then
  if a.created_by<>auth.uid() or a.room_id is distinct from r or a.code<>code_clean or a.name<>name_clean or a.category<>category or a.interval_days<>interval_days or a.initial_due<>first_due then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return a.id;
 end if;
 select (clock_timestamp() at time zone pr.time_zone)::date into today from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 if first_due<today or first_due>today+365 or (r is not null and not exists(select 1 from hotel_private.rooms x where x.company_id=c and x.property_id=p and x.id=r)) then raise exception 'invalid_asset_scope_or_date' using errcode='22023';end if;
 insert into hotel_private.preventive_assets(company_id,property_id,room_id,code,name,category,interval_days,initial_due,next_due,create_request_id,created_by)
 values(c,p,r,code_clean,name_clean,category,interval_days,first_due,first_due,req,auth.uid()) returning id into asset;
 return asset;
end $$;
create function hotel_private.record_preventive_inspection(c uuid,p uuid,asset uuid,req uuid,expected_version bigint,outcome text,notes text,kind text,worker uuid,provider text,technician text)
returns uuid language plpgsql security definer set search_path='' as $$
declare a hotel_private.preventive_assets%rowtype;prior hotel_private.preventive_inspections%rowtype;today date;clean text:=nullif(btrim(notes),'');vendor text:=nullif(btrim(provider),'');person text:=nullif(btrim(technician),'');inspection uuid;
begin
 if not hotel_private.can_manage_maintenance(c,p,false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if asset is null or req is null or expected_version is null or expected_version<1 or outcome is null or outcome not in ('passed','needsRepair') or clean is null or length(clean)>500 or kind is null or kind not in ('internal','external')
 or (kind='internal' and (worker is null or provider is not null or technician is not null)) or (kind='external' and (worker is not null or vendor is null or person is null or length(vendor)>160 or length(person)>160)) then raise exception 'invalid_inspection' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('preventive-inspection:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.preventive_inspections x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if prior.asset_id<>asset or prior.recorded_by<>auth.uid() or prior.previous_version<>expected_version or prior.result<>outcome or prior.notes<>clean or prior.performer_kind<>kind or prior.worker_id is distinct from worker or prior.provider_name is distinct from vendor or prior.technician_name is distinct from person then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return prior.id;
 end if;
 select * into a from hotel_private.preventive_assets x where x.company_id=c and x.property_id=p and x.id=asset for update;
 if not found or a.version<>expected_version or (kind='internal' and not hotel_private.is_maintenance_technician(c,p,worker)) then raise exception 'inspection_requires_review' using errcode='22023';end if;
 select (clock_timestamp() at time zone pr.time_zone)::date into today from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 insert into hotel_private.preventive_inspections(company_id,property_id,asset_id,request_id,recorded_by,previous_version,next_version,scheduled_due,inspection_day,next_due,result,notes,performer_kind,worker_id,provider_name,technician_name)
 values(c,p,asset,req,auth.uid(),expected_version,expected_version+1,a.next_due,today,today+a.interval_days,outcome,clean,kind,worker,vendor,person) returning id into inspection;
 update hotel_private.preventive_assets x set version=expected_version+1,last_result=outcome,next_due=today+a.interval_days where x.id=asset;
 return inspection;
end $$;
create function hotel_private.preventive_worklist(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare today date;items jsonb;totals jsonb;rooms jsonb;workers jsonb;
begin
 if not hotel_private.can_manage_maintenance(c,p,false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select (now() at time zone pr.time_zone)::date into today from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 with classified as (
 select a.id,a.code,a.name,a.category,a.room_id,r.code as room_code,a.interval_days,a.next_due,a.version,a.last_result,
 case when a.last_result='needsRepair' then 'needsRepair' when a.next_due<today then 'overdue' when a.next_due<=today+7 then 'dueSoon' else 'scheduled' end as state
 from hotel_private.preventive_assets a left join hotel_private.rooms r on r.id=a.room_id where a.company_id=c and a.property_id=p
 )
 select (select coalesce(jsonb_agg(to_jsonb(x) order by (x.state='needsRepair') desc,x.next_due,x.code,x.id),'[]') from (select * from classified order by (state='needsRepair') desc,next_due,code,id limit 200) x),
 jsonb_build_object('assets',count(*),'needsRepair',count(*) filter(where state='needsRepair'),'overdue',count(*) filter(where state='overdue'),'dueSoon',count(*) filter(where state='dueSoon'),'scheduled',count(*) filter(where state='scheduled'))
 into items,totals from classified;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.code,x.id),'[]') into rooms from (select r.id,r.code from hotel_private.rooms r where r.company_id=c and r.property_id=p order by r.code,r.id limit 200) x;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.user_id),'[]') into workers from (select distinct g.user_id,l.display_name from public.hotel_limited_grants g left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=g.user_id where g.company_id=c and g.property_id=p and hotel_private.is_maintenance_technician(c,p,g.user_id) order by g.user_id limit 200) x;
 return jsonb_build_object('businessDate',today,'items',items,'totals',totals,'rooms',rooms,'workers',workers);
end $$;
create function hotel_private.preventive_asset_history(c uuid,p uuid,asset uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare items jsonb;total bigint;
begin
 if not hotel_private.can_manage_maintenance(c,p,false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if not exists(select 1 from hotel_private.preventive_assets a where a.company_id=c and a.property_id=p and a.id=asset) then raise exception 'asset_unavailable' using errcode='22023';end if;
 select count(*) into total from hotel_private.preventive_inspections i where i.company_id=c and i.property_id=p and i.asset_id=asset;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.occurred_at desc,x.id desc),'[]') into items from (
 select i.id,i.scheduled_due,i.inspection_day,i.next_due,i.result,i.notes,i.performer_kind,i.worker_id,l.display_name,i.provider_name,i.technician_name,i.recorded_by,i.occurred_at
 from hotel_private.preventive_inspections i left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=i.worker_id where i.company_id=c and i.property_id=p and i.asset_id=asset order by i.occurred_at desc,i.id desc limit 100) x;
 return jsonb_build_object('assetId',asset,'items',items,'inspectionCount',total);
end $$;
revoke all on function hotel_private.register_preventive_asset(uuid,uuid,uuid,uuid,text,text,text,integer,date) from public,anon,authenticated;
grant execute on function hotel_private.register_preventive_asset(uuid,uuid,uuid,uuid,text,text,text,integer,date) to authenticated;
create function public.hotel_register_preventive_asset(c uuid,p uuid,r uuid,req uuid,asset_code text,asset_name text,category text,interval_days integer,first_due date) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.register_preventive_asset(c,p,r,req,asset_code,asset_name,category,interval_days,first_due) $$;
revoke all on function public.hotel_register_preventive_asset(uuid,uuid,uuid,uuid,text,text,text,integer,date) from public,anon,authenticated;
grant execute on function public.hotel_register_preventive_asset(uuid,uuid,uuid,uuid,text,text,text,integer,date) to authenticated;
revoke all on function hotel_private.record_preventive_inspection(uuid,uuid,uuid,uuid,bigint,text,text,text,uuid,text,text) from public,anon,authenticated;
grant execute on function hotel_private.record_preventive_inspection(uuid,uuid,uuid,uuid,bigint,text,text,text,uuid,text,text) to authenticated;
create function public.hotel_record_preventive_inspection(c uuid,p uuid,asset uuid,req uuid,expected_version bigint,outcome text,notes text,kind text,worker uuid,provider text,technician text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.record_preventive_inspection(c,p,asset,req,expected_version,outcome,notes,kind,worker,provider,technician) $$;
revoke all on function public.hotel_record_preventive_inspection(uuid,uuid,uuid,uuid,bigint,text,text,text,uuid,text,text) from public,anon,authenticated;
grant execute on function public.hotel_record_preventive_inspection(uuid,uuid,uuid,uuid,bigint,text,text,text,uuid,text,text) to authenticated;
revoke all on function hotel_private.preventive_worklist(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.preventive_worklist(uuid,uuid) to authenticated;
create function public.hotel_preventive_worklist(c uuid,p uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.preventive_worklist(c,p) $$;
revoke all on function public.hotel_preventive_worklist(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_preventive_worklist(uuid,uuid) to authenticated;
revoke all on function hotel_private.preventive_asset_history(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.preventive_asset_history(uuid,uuid,uuid) to authenticated;
create function public.hotel_preventive_asset_history(c uuid,p uuid,asset uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.preventive_asset_history(c,p,asset) $$;
revoke all on function public.hotel_preventive_asset_history(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_preventive_asset_history(uuid,uuid,uuid) to authenticated;
commit;

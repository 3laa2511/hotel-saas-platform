-- B1.4s: automatically track failed asset inspections through repair and recheck.
begin;
alter table hotel_private.preventive_inspections add constraint preventive_inspection_scope_unique unique(company_id,property_id,asset_id,id);
create table hotel_private.preventive_repair_orders(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,asset_id uuid not null,
 source_inspection_id uuid not null unique,status text not null default 'open' check(status in ('open','repaired','closed','recheckFailed')),
 opened_at timestamptz not null default clock_timestamp(),repair_request_id uuid,recorded_by uuid,repaired_at timestamptz,repair_notes text,
 performer_kind text,worker_id uuid,provider_name text,technician_name text,recheck_inspection_id uuid unique,
 unique(company_id,property_id,repair_request_id),
 foreign key(company_id,property_id,asset_id,source_inspection_id) references hotel_private.preventive_inspections(company_id,property_id,asset_id,id),
 foreign key(company_id,property_id,asset_id,recheck_inspection_id) references hotel_private.preventive_inspections(company_id,property_id,asset_id,id),
 check((status='open' and repair_request_id is null and recorded_by is null and repaired_at is null and repair_notes is null and performer_kind is null and worker_id is null and provider_name is null and technician_name is null and recheck_inspection_id is null)
 or (status<>'open' and repair_request_id is not null and recorded_by is not null and repaired_at is not null and repair_notes is not null and length(btrim(repair_notes)) between 1 and 500 and performer_kind is not null and
 ((performer_kind='internal' and worker_id is not null and provider_name is null and technician_name is null) or (performer_kind='external' and worker_id is null and provider_name is not null and technician_name is not null and length(btrim(provider_name)) between 1 and 160 and length(btrim(technician_name)) between 1 and 160))
 and ((status='repaired' and recheck_inspection_id is null) or (status in ('closed','recheckFailed') and recheck_inspection_id is not null))))
);
create unique index preventive_one_active_order on hotel_private.preventive_repair_orders(asset_id) where status in ('open','repaired');
alter table hotel_private.preventive_repair_orders enable row level security;
revoke all on hotel_private.preventive_repair_orders from public,anon,authenticated;
-- Backfill only currently unresolved legacy failures, retaining the original failure timestamp.
insert into hotel_private.preventive_repair_orders(company_id,property_id,asset_id,source_inspection_id,opened_at)
select a.company_id,a.property_id,a.id,i.id,i.occurred_at from hotel_private.preventive_assets a
join hotel_private.preventive_inspections i on i.asset_id=a.id and i.next_version=a.version and i.result='needsRepair'
where a.last_result='needsRepair';
create function hotel_private.follow_up_preventive_inspection()
returns trigger language plpgsql security definer set search_path='' as $$
declare o hotel_private.preventive_repair_orders%rowtype;
begin
 select * into o from hotel_private.preventive_repair_orders x where x.asset_id=new.asset_id and x.status in ('open','repaired') for update;
 if found then
  if o.status='open' then raise exception 'repair_required_before_recheck' using errcode='22023';end if;
  update hotel_private.preventive_repair_orders x set status=case when new.result='passed' then 'closed' else 'recheckFailed' end,recheck_inspection_id=new.id where x.id=o.id;
 end if;
 if new.result='needsRepair' then
  insert into hotel_private.preventive_repair_orders(company_id,property_id,asset_id,source_inspection_id,opened_at) values(new.company_id,new.property_id,new.asset_id,new.id,new.occurred_at);
 end if;
 return new;
end $$;
revoke all on function hotel_private.follow_up_preventive_inspection() from public,anon,authenticated;
create trigger follow_up_preventive_inspection after insert on hotel_private.preventive_inspections for each row execute function hotel_private.follow_up_preventive_inspection();
create function hotel_private.record_preventive_repair(c uuid,p uuid,asset uuid,repair_order uuid,req uuid,notes text,kind text,worker uuid,provider text,technician text)
returns uuid language plpgsql security definer set search_path='' as $$
declare o hotel_private.preventive_repair_orders%rowtype;clean text:=nullif(btrim(notes),'');vendor text:=nullif(btrim(provider),'');person text:=nullif(btrim(technician),'');
begin
 if not hotel_private.can_manage_maintenance(c,p,false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if asset is null or repair_order is null or req is null or clean is null or length(clean)>500 or kind is null or kind not in ('internal','external')
 or (kind='internal' and (worker is null or provider is not null or technician is not null)) or (kind='external' and (worker is not null or vendor is null or person is null or length(vendor)>160 or length(person)>160)) then raise exception 'invalid_repair' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('preventive-repair:'||c::text||':'||p::text||':'||req::text,0));
 select * into o from hotel_private.preventive_repair_orders x where x.company_id=c and x.property_id=p and x.repair_request_id=req;
 if found then
  if o.id<>repair_order or o.asset_id<>asset or o.recorded_by<>auth.uid() or o.repair_notes<>clean or o.performer_kind<>kind or o.worker_id is distinct from worker or o.provider_name is distinct from vendor or o.technician_name is distinct from person then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return o.id;
 end if;
 perform 1 from hotel_private.preventive_assets a where a.company_id=c and a.property_id=p and a.id=asset for update;
 if not found then raise exception 'asset_unavailable' using errcode='22023';end if;
 select * into o from hotel_private.preventive_repair_orders x where x.company_id=c and x.property_id=p and x.asset_id=asset and x.id=repair_order for update;
 if not found or o.status<>'open' or (kind='internal' and not hotel_private.is_maintenance_technician(c,p,worker)) then raise exception 'repair_requires_review' using errcode='22023';end if;
 update hotel_private.preventive_repair_orders x set status='repaired',repair_request_id=req,recorded_by=auth.uid(),repaired_at=clock_timestamp(),repair_notes=clean,performer_kind=kind,worker_id=worker,provider_name=vendor,technician_name=person where x.id=o.id;
 return o.id;
end $$;
revoke all on function hotel_private.record_preventive_repair(uuid,uuid,uuid,uuid,uuid,text,text,uuid,text,text) from public,anon,authenticated;
grant execute on function hotel_private.record_preventive_repair(uuid,uuid,uuid,uuid,uuid,text,text,uuid,text,text) to authenticated;
create function public.hotel_record_preventive_repair(c uuid,p uuid,asset uuid,repair_order uuid,req uuid,notes text,kind text,worker uuid,provider text,technician text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.record_preventive_repair(c,p,asset,repair_order,req,notes,kind,worker,provider,technician) $$;
revoke all on function public.hotel_record_preventive_repair(uuid,uuid,uuid,uuid,uuid,text,text,uuid,text,text) from public,anon,authenticated;
grant execute on function public.hotel_record_preventive_repair(uuid,uuid,uuid,uuid,uuid,text,text,uuid,text,text) to authenticated;
create or replace function hotel_private.preventive_worklist(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare today date;items jsonb;totals jsonb;rooms jsonb;workers jsonb;
begin
 if not hotel_private.can_manage_maintenance(c,p,false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select (now() at time zone pr.time_zone)::date into today from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 with classified as (
 select a.id,a.code,a.name,a.category,a.room_id,r.code as room_code,a.interval_days,a.next_due,a.version,a.last_result,o.id as order_id,o.status as order_status,
 case when a.last_result='needsRepair' then 'needsRepair' when a.next_due<today then 'overdue' when a.next_due<=today+7 then 'dueSoon' else 'scheduled' end as state
 from hotel_private.preventive_assets a left join hotel_private.rooms r on r.id=a.room_id left join hotel_private.preventive_repair_orders o on o.asset_id=a.id and o.status in ('open','repaired') where a.company_id=c and a.property_id=p
 )
 select (select coalesce(jsonb_agg(to_jsonb(x) order by (x.state='needsRepair') desc,x.next_due,x.code,x.id),'[]') from (select * from classified order by (state='needsRepair') desc,next_due,code,id limit 200) x),
 jsonb_build_object('assets',count(*),'needsRepair',count(*) filter(where state='needsRepair'),'overdue',count(*) filter(where state='overdue'),'dueSoon',count(*) filter(where state='dueSoon'),'scheduled',count(*) filter(where state='scheduled'))
 into items,totals from classified;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.code,x.id),'[]') into rooms from (select r.id,r.code from hotel_private.rooms r where r.company_id=c and r.property_id=p order by r.code,r.id limit 200) x;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.user_id),'[]') into workers from (select distinct g.user_id,l.display_name from public.hotel_limited_grants g left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=g.user_id where g.company_id=c and g.property_id=p and hotel_private.is_maintenance_technician(c,p,g.user_id) order by g.user_id limit 200) x;
 return jsonb_build_object('businessDate',today,'items',items,'totals',totals,'rooms',rooms,'workers',workers);
end $$;

create or replace function hotel_private.preventive_asset_history(c uuid,p uuid,asset uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare items jsonb;total bigint;
begin
 if not hotel_private.can_manage_maintenance(c,p,false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if not exists(select 1 from hotel_private.preventive_assets a where a.company_id=c and a.property_id=p and a.id=asset) then raise exception 'asset_unavailable' using errcode='22023';end if;
 select count(*) into total from hotel_private.preventive_inspections i where i.company_id=c and i.property_id=p and i.asset_id=asset;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.occurred_at desc,x.id desc),'[]') into items from (
 select i.id,i.scheduled_due,i.inspection_day,i.next_due,i.result,i.notes,i.performer_kind,i.worker_id,l.display_name,i.provider_name,i.technician_name,i.recorded_by,i.occurred_at
 from hotel_private.preventive_inspections i left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=i.worker_id where i.company_id=c and i.property_id=p and i.asset_id=asset order by i.occurred_at desc,i.id desc limit 100) x;
 return jsonb_build_object('assetId',asset,'items',items,'inspectionCount',total,'orders',(select coalesce(jsonb_agg(to_jsonb(x) order by x.opened_at desc,x.id desc),'[]') from (select o.id,o.source_inspection_id,o.status,o.opened_at,o.repaired_at,o.repair_notes,o.performer_kind,o.worker_id,l.display_name,o.provider_name,o.technician_name,o.recorded_by,o.recheck_inspection_id from hotel_private.preventive_repair_orders o left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=o.worker_id where o.company_id=c and o.property_id=p and o.asset_id=asset order by o.opened_at desc,o.id desc limit 100) x),'orderCount',(select count(*) from hotel_private.preventive_repair_orders o where o.company_id=c and o.property_id=p and o.asset_id=asset));
end $$;

commit;

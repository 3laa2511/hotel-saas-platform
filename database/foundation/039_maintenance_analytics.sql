-- B1.4j: audited fault classification and category-level repair analytics.
begin;
create table hotel_private.maintenance_fault_categories(
 ticket_id uuid primary key,company_id uuid not null,property_id uuid not null,
 category text not null check(category in ('hvac','plumbing','electrical','furniture','appliances','doorsLocks','network','structural','other')),
 request_id uuid not null,classified_by uuid not null,reason text not null check(length(btrim(reason)) between 1 and 500),
 classified_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,request_id),
 foreign key(company_id,property_id,ticket_id) references hotel_private.maintenance_tickets(company_id,property_id,id)
);
alter table hotel_private.maintenance_fault_categories enable row level security;
revoke all on hotel_private.maintenance_fault_categories from public,anon,authenticated;
create function hotel_private.classify_maintenance_fault(c uuid,p uuid,ticket uuid,req uuid,category text,why text)
returns uuid language plpgsql security definer set search_path='' as $$
declare prior hotel_private.maintenance_fault_categories%rowtype;clean text:=nullif(btrim(why),'');
begin
 if not hotel_private.can_manage_maintenance(c,p,false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if ticket is null or req is null or category is null or category not in ('hvac','plumbing','electrical','furniture','appliances','doorsLocks','network','structural','other') or clean is null or length(clean)>500 then raise exception 'invalid_fault_classification' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('fault-category:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.maintenance_fault_categories x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if prior.ticket_id<>ticket or prior.classified_by<>auth.uid() or prior.category<>category or prior.reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;
  return ticket;
 end if;
 perform 1 from hotel_private.maintenance_tickets t where t.company_id=c and t.property_id=p and t.id=ticket for update;
 if not found then raise exception 'ticket_unavailable' using errcode='22023';end if;
 if exists(select 1 from hotel_private.maintenance_fault_categories x where x.ticket_id=ticket) then raise exception 'already_classified' using errcode='22023';end if;
 insert into hotel_private.maintenance_fault_categories(ticket_id,company_id,property_id,category,request_id,classified_by,reason) values(ticket,c,p,category,req,auth.uid(),clean);
 return ticket;
end $$;
create function hotel_private.maintenance_analytics(c uuid,p uuid,from_day date,to_day date)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare tz text;today date;lo timestamptz;hi timestamptz;categories jsonb;repeated jsonb;pending jsonb;totals jsonb;repeat_count bigint;pending_count bigint;
begin
 if not hotel_private.can_manage_maintenance(c,p,false) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select pr.time_zone,(now() at time zone pr.time_zone)::date into tz,today from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 from_day:=coalesce(from_day,today-29);to_day:=coalesce(to_day,today);
 if not isfinite(from_day) or not isfinite(to_day) or from_day>to_day or to_day>today or to_day-from_day>365 then raise exception 'invalid_report_range' using errcode='22023';end if;
 lo:=from_day::timestamp at time zone tz;hi:=(to_day+1)::timestamp at time zone tz;
 with base as (
 select t.id,t.room_id,t.created_at,t.status,coalesce(k.category,'unclassified') as category,
 e.started_at,e.repaired_at,e.closed_at
 from hotel_private.maintenance_tickets t left join hotel_private.maintenance_fault_categories k on k.ticket_id=t.id
 left join lateral (select min(v.occurred_at) filter(where v.action='start') as started_at,min(v.occurred_at) filter(where v.action='repair') as repaired_at,min(v.occurred_at) filter(where v.action='close') as closed_at from hotel_private.maintenance_ticket_events v where v.company_id=c and v.property_id=p and v.ticket_id=t.id) e on true
 where t.company_id=c and t.property_id=p
 ), metrics as (
 select category,count(*) filter(where created_at>=lo and created_at<hi) as reported,
 count(*) filter(where repaired_at>=lo and repaired_at<hi) as repaired,
 count(*) filter(where closed_at>=lo and closed_at<hi) as closed,
 count(*) filter(where status in ('reported','inProgress')) as unrepaired_now,
 count(*) filter(where status='repaired') as awaiting_approval_now,
 round(avg(extract(epoch from repaired_at-created_at)/60) filter(where repaired_at>=lo and repaired_at<hi and repaired_at>=created_at),2) as avg_resolution_minutes,
 round(avg(extract(epoch from repaired_at-started_at)/60) filter(where repaired_at>=lo and repaired_at<hi and repaired_at>=started_at),2) as avg_work_minutes,
 count(*) filter(where repaired_at>=lo and repaired_at<hi and repaired_at>=created_at) as resolution_samples,
 count(*) filter(where repaired_at>=lo and repaired_at<hi and repaired_at>=started_at) as work_samples
 from base group by category
 ), repeats as (
 select b.room_id,r.code as room_code,b.category,count(*) as lifetime_faults,count(*) filter(where b.created_at>=lo and b.created_at<hi) as period_faults,count(*) filter(where b.repaired_at is not null) as lifetime_repairs,max(b.created_at) as last_fault
 from base b join hotel_private.rooms r on r.id=b.room_id and r.company_id=c and r.property_id=p
 where b.category<>'unclassified' and b.category<>'other' group by b.room_id,r.code,b.category having count(*)>1
 )
 select (select coalesce(jsonb_agg(to_jsonb(m) order by m.reported desc,m.category),'[]'::jsonb) from metrics m),
 (select coalesce(jsonb_agg(to_jsonb(x) order by x.lifetime_faults desc,x.room_code,x.room_id,x.category),'[]'::jsonb) from (select * from repeats order by lifetime_faults desc,room_code,room_id,category limit 100) x),
 (select count(*) from repeats),
 (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc,x.id desc),'[]'::jsonb) from (select t.id,t.room_id,r.code as room_code,t.description,t.status,t.created_at from hotel_private.maintenance_tickets t join hotel_private.rooms r on r.id=t.room_id and r.company_id=c and r.property_id=p where t.company_id=c and t.property_id=p and not exists(select 1 from hotel_private.maintenance_fault_categories k where k.ticket_id=t.id) order by t.created_at desc,t.id desc limit 100) x),
 (select count(*) from base where category='unclassified'),
 (select jsonb_build_object('reported',count(*) filter(where created_at>=lo and created_at<hi),'repaired',count(*) filter(where repaired_at>=lo and repaired_at<hi),'closed',count(*) filter(where closed_at>=lo and closed_at<hi),'unrepairedNow',count(*) filter(where status in ('reported','inProgress')),'awaitingApprovalNow',count(*) filter(where status='repaired'),'avgResolutionMinutes',round(avg(extract(epoch from repaired_at-created_at)/60) filter(where repaired_at>=lo and repaired_at<hi and repaired_at>=created_at),2),'avgWorkMinutes',round(avg(extract(epoch from repaired_at-started_at)/60) filter(where repaired_at>=lo and repaired_at<hi and repaired_at>=started_at),2),'resolutionSamples',count(*) filter(where repaired_at>=lo and repaired_at<hi and repaired_at>=created_at),'workSamples',count(*) filter(where repaired_at>=lo and repaired_at<hi and repaired_at>=started_at)) from base)
 into categories,repeated,repeat_count,pending,pending_count,totals;
 return jsonb_build_object('businessDate',today,'from',from_day,'to',to_day,'totals',totals,'categories',categories,'repeated',repeated,'repeatCount',repeat_count,'unclassified',pending,'unclassifiedCount',pending_count);
end $$;
revoke all on function hotel_private.classify_maintenance_fault(uuid,uuid,uuid,uuid,text,text),hotel_private.maintenance_analytics(uuid,uuid,date,date) from public,anon,authenticated;
grant execute on function hotel_private.classify_maintenance_fault(uuid,uuid,uuid,uuid,text,text),hotel_private.maintenance_analytics(uuid,uuid,date,date) to authenticated;
create function public.hotel_classify_maintenance_fault(c uuid,p uuid,ticket uuid,req uuid,category text,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.classify_maintenance_fault(c,p,ticket,req,category,why) $$;
create function public.hotel_maintenance_analytics(c uuid,p uuid,from_day date,to_day date) returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.maintenance_analytics(c,p,from_day,to_day) $$;
revoke all on function public.hotel_classify_maintenance_fault(uuid,uuid,uuid,uuid,text,text),public.hotel_maintenance_analytics(uuid,uuid,date,date) from public,anon,authenticated;
grant execute on function public.hotel_classify_maintenance_fault(uuid,uuid,uuid,uuid,text,text),public.hotel_maintenance_analytics(uuid,uuid,date,date) to authenticated;
commit;

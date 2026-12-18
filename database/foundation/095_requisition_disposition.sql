-- After approval an unissued reservation can be routed once OR released by independent decision.
begin;
alter table hotel_private.purchase_requisitions drop constraint purchase_requisitions_status_check,
 add constraint purchase_requisitions_status_check check(status in ('draft','submitted','approved','rejected','cancelled','release_pending','sourcing'));
do $$
declare reserved_check text;
begin
 select conname into strict reserved_check from pg_constraint
 where conrelid='hotel_private.purchase_requisitions'::regclass and contype='c' and pg_get_constraintdef(oid) like '%reserved_minor%';
 execute format('alter table hotel_private.purchase_requisitions drop constraint %I',reserved_check);
end $$;
alter table hotel_private.purchase_requisitions add constraint requisition_reservation_state check(
 (status in ('approved','release_pending','sourcing') and reserved_minor>0 and policy_version is not null)
 or (status not in ('approved','release_pending','sourcing') and reserved_minor=0));
alter table hotel_private.purchase_requisition_events drop constraint purchase_requisition_events_operation_check,
 add constraint purchase_requisition_events_operation_check check(operation in ('create','edit','cancel','submit','approve','reject','return','withdraw',
 'handoff','requestRelease','approveRelease','denyRelease'));
create unique index requisition_single_disposition on hotel_private.purchase_requisition_events(requisition_id)
 where operation in ('handoff','approveRelease');
create index requisition_followup on hotel_private.purchase_requisitions(company_id,property_id,department_id,status,updated_at)
 where status in ('release_pending','sourcing');

-- Keep the approved line identities and their original version through later workflow events.
create function hotel_private.requisition_disposition(c uuid,p uuid,d uuid,op text,req uuid,item uuid,expected int,why text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); cur text; today date; queue jsonb; options jsonb; released bigint:=0;
 r hotel_private.purchase_requisitions%rowtype; a hotel_private.requisition_allocations%rowtype;
 event hotel_private.purchase_requisition_events%rowtype;
 cmd jsonb:=jsonb_build_object('op',op,'item',item,'expected',expected,'reason',why);
begin
 if op is null then raise exception 'invalid_disposition' using errcode='22023';end if;
 if op not in ('options','handoff','requestRelease','approveRelease','denyRelease') then
  return hotel_private.requisition_review(c,p,d,op,req,item,expected,why);
 end if;
 if not hotel_private.current_session_exists() then raise exception 'scope_forbidden' using errcode='42501';end if;
 select h.currency,(clock_timestamp() at time zone h.time_zone)::date into cur,today
 from public.hotel_properties h join public.hotel_companies co on co.id=h.company_id
 join public.hotel_departments dep on dep.company_id=h.company_id and dep.property_id=h.id
 where h.company_id=c and h.id=p and dep.id=d and h.active and co.active and dep.active
 and exists(select 1 from hotel_private.funding_reviewers(c,p,d) member where member.worker_id=actor);
 if cur is null then raise exception 'scope_forbidden' using errcode='42501';end if;
 if op='options' then
  options:=hotel_private.requisition_review(c,p,d,op,req,item,expected,why);
  select coalesce(jsonb_agg(to_jsonb(t) order by t.updated_at,t.id),'[]') into queue from (
   select q.id,q.version,q.status,q.payload,q.currency,q.updated_at,e.snapshot->>'reason' release_reason
   from hotel_private.purchase_requisitions q join hotel_private.purchase_requisition_events e on e.requisition_id=q.id and e.version=q.version
   join hotel_private.requisition_allocations b on b.company_id=q.company_id and b.property_id=q.property_id and b.department_id=q.department_id
    and b.cost_center_id=(q.payload->>'costCenterId')::uuid
   where q.company_id=c and q.property_id=p and q.department_id=d and q.status='release_pending'
   and q.requester_id<>actor and b.reviewer_id=actor and b.revoked_at is null and b.currency=cur and q.currency=cur
   and b.approved_at<=clock_timestamp() and today between b.valid_from and b.valid_until
   order by q.updated_at,q.id limit 100
  ) t;
  return options||jsonb_build_object('releases',queue);
 end if;
 if num_nonnulls(req,item,expected,why)<>4 or length(btrim(why)) not between 1 and 500 or why ~ '[[:cntrl:]]'
 then raise exception 'invalid_disposition' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('requisition-draft:'||c||':'||p||':'||d||':'||req,0));
 select * into r from hotel_private.purchase_requisitions where company_id=c and property_id=p and department_id=d and id=item for update;
 if not found or (op in ('handoff','requestRelease')) is distinct from (actor=r.requester_id)
 then raise exception 'scope_forbidden' using errcode='42501';end if;
 select * into a from hotel_private.requisition_allocations where company_id=c and property_id=p and department_id=d
 and cost_center_id=(r.payload->>'costCenterId')::uuid for update;
 if not found or (op in ('approveRelease','denyRelease') and a.reviewer_id<>actor)
 then raise exception 'scope_forbidden' using errcode='42501';end if;
 select * into event from hotel_private.purchase_requisition_events where company_id=c and property_id=p and department_id=d and request_id=req;
 if found then
  if event.actor_id<>actor or (event.command-'releasedMinor'-'policyVersion') is distinct from cmd
  then raise exception 'requisition_conflict' using errcode='22023';end if;
  return jsonb_build_object('id',event.requisition_id,'version',event.version);
 end if;
 if r.version<>expected or r.status<>(case when op in ('handoff','requestRelease') then 'approved' else 'release_pending' end)
 or r.currency<>cur or a.currency<>cur or a.committed_minor<r.reserved_minor
 or (op<>'requestRelease' and (a.revoked_at is not null or a.approved_at>clock_timestamp() or today not between a.valid_from and a.valid_until))
 then raise exception 'requisition_conflict' using errcode='22023';end if;
 if op='handoff' then
  if r.policy_version<>a.policy_version or (r.payload->>'requiredBy')::date not between today and a.valid_until
   or r.reserved_minor>a.per_request_minor
   or (select count(*) from hotel_private.requisition_commitment_lines l where l.requisition_id=r.id)<>jsonb_array_length(r.payload->'lines')
   or exists(select 1 from hotel_private.requisition_commitment_lines l where l.requisition_id=r.id
     and hotel_private.stock_resolve_unit(c,l.item_id,l.unit_id) is distinct from l.unit_factor)
  then raise exception 'stale_requisition' using errcode='22023';end if;
 elsif op='approveRelease' then
  released:=r.reserved_minor;
  update hotel_private.requisition_allocations set committed_minor=committed_minor-released
   where company_id=c and property_id=p and department_id=d and cost_center_id=a.cost_center_id;
 end if;
 update hotel_private.purchase_requisitions set version=version+1,updated_at=clock_timestamp(),reserved_minor=reserved_minor-released,
 status=case op when 'handoff' then 'sourcing' when 'requestRelease' then 'release_pending' when 'approveRelease' then 'cancelled' else 'approved' end
 where id=r.id returning * into r;
 insert into hotel_private.purchase_requisition_events(company_id,property_id,department_id,requisition_id,request_id,actor_id,version,operation,command,snapshot)
 values(c,p,d,item,req,actor,r.version,op,cmd||jsonb_build_object('releasedMinor',released,'policyVersion',a.policy_version),
  jsonb_build_object('status',r.status,'payload',r.payload,'reason',why));
 return jsonb_build_object('id',item,'version',r.version);
end $$;
create or replace function public.hotel_requisition_review(op text,c uuid,p uuid,d uuid,req uuid default null,item uuid default null,expected int default null,why text default null)
returns jsonb language sql security invoker set search_path='' as $$
 select hotel_private.requisition_disposition(c,p,d,op,req,item,expected,why)
$$;
create function hotel_private.sourcing_inbox(c uuid,p uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare items jsonb;
begin
 if not hotel_private.current_session_exists() or not hotel_private.supplier_operator(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select coalesce(jsonb_agg(to_jsonb(t) order by t.updated_at,t.id),'[]') into items from (
  select q.id,q.version,q.updated_at,q.currency,q.reserved_minor,d.name department_name,q.payload->>'requiredBy' required_by,
   q.payload->>'deliveryLocation' delivery_location,q.payload->>'justification' justification,e.snapshot->>'reason' reason,
   (select jsonb_agg(jsonb_build_object('lineId',l.id,'sku',i.sku,'nameAr',i.name_ar,'nameEn',i.name_en,'unit',u.code,'quantity',l.quantity,
    'estimatedUnitCostMinor',l.estimated_unit_minor) order by l.ordinal)
    from hotel_private.requisition_commitment_lines l join hotel_private.stock_items i on i.company_id=l.company_id and i.id=l.item_id
    join hotel_private.stock_units u on u.company_id=l.company_id and u.id=l.unit_id where l.requisition_id=q.id) lines
  from hotel_private.purchase_requisitions q
  join public.hotel_departments d on d.company_id=q.company_id and d.property_id=q.property_id and d.id=q.department_id
  join hotel_private.purchase_requisition_events e on e.requisition_id=q.id and e.version=q.version and e.operation='handoff'
  where q.company_id=c and q.property_id=p and q.status='sourcing' order by q.updated_at,q.id limit 100
 ) t;
 return jsonb_build_object('companyId',c,'propertyId',p,'items',items);
end $$;
create function public.hotel_sourcing_inbox(c uuid,p uuid) returns jsonb language sql stable security invoker set search_path='' as $$
 select hotel_private.sourcing_inbox(c,p)
$$;
revoke all on function hotel_private.requisition_disposition(uuid,uuid,uuid,text,uuid,uuid,int,text),
 hotel_private.sourcing_inbox(uuid,uuid),public.hotel_sourcing_inbox(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.requisition_disposition(uuid,uuid,uuid,text,uuid,uuid,int,text),
 hotel_private.sourcing_inbox(uuid,uuid),public.hotel_sourcing_inbox(uuid,uuid) to authenticated;
commit;

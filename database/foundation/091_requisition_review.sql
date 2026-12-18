-- Only a finance-provisioned, approved single-review policy can reserve funds.
-- No client policy writes, fallback thresholds, orders, payments or ledger postings.
begin;
create table hotel_private.requisition_allocations (
 company_id uuid not null, property_id uuid not null, department_id uuid not null,
 cost_center_id uuid not null, name text not null check(length(btrim(name)) between 1 and 160),
 currency text not null check(currency ~ '^[A-Z]{3}$'),
 valid_from date not null, valid_until date not null check(valid_until>=valid_from),
 policy_version int not null check(policy_version>0),
 reviewer_id uuid not null, proposed_by uuid not null, approved_by uuid not null check(approved_by<>proposed_by),
 approved_at timestamptz not null, revoked_at timestamptz,
 ceiling_minor bigint not null check(ceiling_minor between 1 and 9007199254740991),
 per_request_minor bigint not null check(per_request_minor between 1 and ceiling_minor),
 committed_minor bigint not null default 0 check(committed_minor between 0 and ceiling_minor),
 primary key(company_id,property_id,department_id,cost_center_id),
 foreign key(company_id,property_id,department_id) references public.hotel_departments(company_id,property_id,id),
 foreign key(company_id,reviewer_id) references public.hotel_memberships(company_id,user_id),
 foreign key(company_id,proposed_by) references public.hotel_memberships(company_id,user_id),
 foreign key(company_id,approved_by) references public.hotel_memberships(company_id,user_id)
);
alter table hotel_private.requisition_allocations enable row level security;
revoke all on hotel_private.requisition_allocations from public,anon,authenticated;
alter table hotel_private.purchase_requisitions
 drop constraint purchase_requisitions_status_check,
 add column policy_version int,
 add column reserved_minor bigint not null default 0,
 add constraint purchase_requisitions_status_check check(status in ('draft','cancelled','submitted','approved','rejected')),
 add check((status='approved' and reserved_minor>0) or (status<>'approved' and reserved_minor=0)),
 add check(status not in ('submitted','approved') or policy_version is not null);
alter table hotel_private.purchase_requisition_events drop constraint purchase_requisition_events_operation_check,
 add constraint purchase_requisition_events_operation_check check(operation in ('create','edit','cancel','submit','approve','reject','return','withdraw'));
create index requisition_pending on hotel_private.purchase_requisitions(company_id,property_id,department_id,updated_at,id) where status='submitted';

create function hotel_private.requisition_review(c uuid,p uuid,d uuid,op text,req uuid,item uuid,expected int,why text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); cur text; today date; centers jsonb; catalog jsonb; queue jsonb;
 r hotel_private.purchase_requisitions%rowtype; a hotel_private.requisition_allocations%rowtype;
 evt hotel_private.purchase_requisition_events%rowtype; amount numeric; next_status text;
 cmd jsonb:=jsonb_build_object('op',op,'item',item,'expected',expected,'reason',why);
begin
 if not hotel_private.current_session_exists() then raise exception 'scope_forbidden' using errcode='42501';end if;
 select h.currency,(clock_timestamp() at time zone h.time_zone)::date into cur,today
 from public.hotel_properties h join public.hotel_companies co on co.id=h.company_id
 join public.hotel_departments dep on dep.company_id=h.company_id and dep.property_id=h.id
 join public.hotel_department_grants g on g.company_id=dep.company_id and g.property_id=dep.property_id and g.department_id=dep.id
 join public.hotel_memberships m on m.company_id=g.company_id and m.user_id=g.user_id
 where h.company_id=c and h.id=p and dep.id=d and co.active and h.active and dep.active and m.active
 and g.user_id=actor and public.hotel_department_role_matches(dep.code,g.role)
 and g.starts_at<=clock_timestamp() and g.revoked_at is null and (g.ends_at is null or g.ends_at>clock_timestamp()) limit 1;
 if cur is null then raise exception 'scope_forbidden' using errcode='42501';end if;
 if op='options' and num_nonnulls(req,item,expected,why)=0 then
  select coalesce(jsonb_agg(to_jsonb(t) order by t.name,t.id),'[]') into centers from (
   select b.cost_center_id id,b.name,b.valid_until from hotel_private.requisition_allocations b
   where b.company_id=c and b.property_id=p and b.department_id=d and b.currency=cur and b.revoked_at is null
   and b.approved_at<=clock_timestamp() and today between b.valid_from and b.valid_until order by b.name,b.cost_center_id limit 200
  ) t;
  select coalesce(jsonb_agg(to_jsonb(t) order by t.sku,t.code),'[]') into catalog from (
   select i.id,i.sku,i.name_ar,i.name_en,u.id unit_id,u.code,u.name_ar unit_ar,u.name_en unit_en
   from hotel_private.stock_items i join hotel_private.stock_item_units x on x.company_id=i.company_id and x.item_id=i.id
   join hotel_private.stock_units u on u.company_id=x.company_id and u.id=x.unit_id
   where i.company_id=c and i.active order by i.sku,u.code limit 500
  ) t;
  select coalesce(jsonb_agg(to_jsonb(t) order by t.updated_at,t.id),'[]') into queue from (
   select q.id,q.version,q.payload,q.status,q.currency,q.updated_at from hotel_private.purchase_requisitions q
   join hotel_private.requisition_allocations b on b.company_id=q.company_id and b.property_id=q.property_id and b.department_id=q.department_id
    and b.cost_center_id=(q.payload->>'costCenterId')::uuid
   where q.company_id=c and q.property_id=p and q.department_id=d and q.status='submitted' and q.requester_id<>actor
    and b.reviewer_id=actor and b.revoked_at is null and b.approved_at<=clock_timestamp() and q.currency=cur and b.currency=cur
    and b.policy_version=q.policy_version and today between b.valid_from and b.valid_until order by q.updated_at,q.id limit 100
  ) t;
  return jsonb_build_object('companyId',c,'propertyId',p,'departmentId',d,'centers',centers,'catalog',catalog,'queue',queue);
 end if;
 if op is null or op not in ('submit','approve','return','reject','withdraw') or num_nonnulls(req,item,expected)<>3
 or (op='submit' and why is not null) or (op<>'submit' and (why is null or length(btrim(why)) not between 1 and 500 or why ~ '[[:cntrl:]]'))
 then raise exception 'invalid_review' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('requisition-draft:'||c||':'||p||':'||d||':'||req,0));
 select * into evt from hotel_private.purchase_requisition_events where company_id=c and property_id=p and department_id=d and request_id=req;
 if found then
  if evt.actor_id<>actor or (evt.command - 'policyVersion' - 'reservedMinor') is distinct from cmd then raise exception 'requisition_conflict' using errcode='22023';end if;
  return jsonb_build_object('id',evt.requisition_id,'version',evt.version);
 end if;
 select * into r from hotel_private.purchase_requisitions where company_id=c and property_id=p and department_id=d and id=item for update;
 if not found or (op in ('submit','withdraw')) is distinct from (actor=r.requester_id)
 then raise exception 'scope_forbidden' using errcode='42501';end if;
 if op<>'withdraw' then
  select * into a from hotel_private.requisition_allocations where company_id=c and property_id=p and department_id=d
   and cost_center_id=(r.payload->>'costCenterId')::uuid for update;
  if op<>'submit' and a.reviewer_id is distinct from actor then raise exception 'scope_forbidden' using errcode='42501';end if;
  if a.cost_center_id is null or a.revoked_at is not null or a.approved_at>clock_timestamp() or a.currency<>cur or r.currency<>cur
   or today not between a.valid_from and a.valid_until or (op<>'submit' and a.policy_version is distinct from r.policy_version)
  then raise exception 'requisition_policy_unavailable' using errcode='22023';end if;
 end if;
 if r.version<>expected or r.status<>(case when op='submit' then 'draft' else 'submitted' end)
 then raise exception 'requisition_conflict' using errcode='22023';end if;
 if op in ('submit','approve') then
  if (r.payload->>'requiredBy')::date not between today and a.valid_until
   or exists(select 1 from jsonb_array_elements(r.payload->'lines') l
    where hotel_private.stock_resolve_unit(c,(l->>'itemId')::uuid,(l->>'unitId')::uuid) is null
    or (l->>'estimatedUnitCostMinor')::numeric<=0)
  then raise exception 'requisition_catalog_or_date' using errcode='22023';end if;
  select sum((l->>'quantity')::numeric*(l->>'estimatedUnitCostMinor')::numeric) into amount from jsonb_array_elements(r.payload->'lines') l;
  if amount is null or amount<=0 or amount>a.per_request_minor or amount>a.ceiling_minor-a.committed_minor
  then raise exception 'requisition_budget_unavailable' using errcode='22023';end if;
  if op='approve' then
   update hotel_private.requisition_allocations set committed_minor=committed_minor+amount::bigint
    where company_id=c and property_id=p and department_id=d and cost_center_id=a.cost_center_id;
  end if;
 end if;
 next_status:=case op when 'submit' then 'submitted' when 'approve' then 'approved' when 'reject' then 'rejected' else 'draft' end;
 update hotel_private.purchase_requisitions set version=version+1,status=next_status,updated_at=clock_timestamp(),
  policy_version=case when next_status<>'draft' then a.policy_version end,
  reserved_minor=case when op='approve' then amount::bigint else 0 end where id=item returning * into r;
 insert into hotel_private.purchase_requisition_events(company_id,property_id,department_id,requisition_id,request_id,actor_id,version,operation,command,snapshot)
 values(c,p,d,item,req,actor,r.version,op,cmd||jsonb_build_object('policyVersion',a.policy_version,'reservedMinor',r.reserved_minor),
 jsonb_build_object('status',r.status,'payload',r.payload,'reason',why));
 return jsonb_build_object('id',item,'version',r.version);
end $$;
create function public.hotel_requisition_review(op text,c uuid,p uuid,d uuid,req uuid default null,item uuid default null,expected int default null,why text default null)
returns jsonb language sql security invoker set search_path='' as $$
 select hotel_private.requisition_review(c,p,d,op,req,item,expected,why)
$$;
revoke all on function hotel_private.requisition_review(uuid,uuid,uuid,text,uuid,uuid,int,text),public.hotel_requisition_review(text,uuid,uuid,uuid,uuid,uuid,int,text) from public,anon,authenticated;
grant execute on function hotel_private.requisition_review(uuid,uuid,uuid,text,uuid,uuid,int,text),public.hotel_requisition_review(text,uuid,uuid,uuid,uuid,uuid,int,text) to authenticated;
commit;

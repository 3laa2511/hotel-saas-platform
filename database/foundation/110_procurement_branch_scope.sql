-- Procurement RPCs must enforce the same verified branch selection as the web server.
-- Company-wide supplier governance is reserved for central (unbound) company sessions.
begin;

create or replace function hotel_private.supplier_governor(c uuid) returns boolean
language sql stable security invoker set search_path='' as $$
 select hotel_private.branch_session(c,null,null)
 and not exists(select 1 from hotel_private.login_branches b where b.sid=(auth.jwt()->>'session_id')::uuid)
 and exists(
   select 1 from public.hotel_company_grants g
   join public.hotel_memberships m using(company_id,user_id)
   join public.hotel_companies co on co.id=m.company_id
   where g.company_id=c and g.user_id=auth.uid() and m.active and co.active
    and g.role in ('companyOwner','headOfficeAdmin') and g.revoked_at is null
    and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()));
$$;

create or replace function hotel_private.supplier_operator(c uuid,p uuid) returns boolean
language sql stable security invoker set search_path='' as $$
 select hotel_private.branch_session(c,p,null) and exists(
   select 1 from public.hotel_property_grants g
   join public.hotel_memberships m using(company_id,user_id)
   join public.hotel_companies co on co.id=m.company_id
   join public.hotel_properties h on h.company_id=g.company_id and h.id=g.property_id
   where g.company_id=c and g.property_id=p and g.user_id=auth.uid() and m.active and co.active and h.active
   and g.role in ('propertyManager','inventoryManager') and g.revoked_at is null
   and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()));
$$;

create or replace function hotel_private.supplier_intake_action(
 c uuid,p uuid,op text,req uuid,item uuid,business text,category_name text,contact_info text,why text
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid();
 can_review boolean;
 entry hotel_private.supplier_intake%rowtype;
 rows_json jsonb;
 total bigint;
 clean_name text:=btrim(regexp_replace(business,'[[:space:]]+',' ','g'));
begin
 if not hotel_private.branch_session(c,p,null) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select bool_or(g.role='propertyManager') into can_review
 from public.hotel_property_grants g
 join public.hotel_memberships m on m.user_id=g.user_id and m.company_id=g.company_id and m.active
 join public.hotel_properties h on h.company_id=g.company_id and h.id=g.property_id and h.active
 join public.hotel_companies co on co.id=g.company_id and co.active
 where g.company_id=c and g.property_id=p and g.user_id=actor and g.role in ('propertyManager','inventoryManager')
 and g.starts_at<=now() and g.revoked_at is null and (g.ends_at is null or g.ends_at>clock_timestamp());
 if can_review is null then raise exception 'scope_forbidden' using errcode='42501';end if;

 if op='list' and num_nonnulls(req,item,business,category_name,contact_info,why)=0 then
  select coalesce(jsonb_agg(to_jsonb(x)-'total' order by x.submitted_at desc,x.id),'[]'),coalesce(max(x.total),0)
  into rows_json,total from (
   select s.id,s.business_name,s.category,s.contact,s.status,s.submitted_at,s.reviewed_at,s.review_reason,
     (can_review and s.status='pending' and s.submitted_by<>actor) as can_review,count(*) over() as total
   from hotel_private.supplier_intake s where s.company_id=c and s.property_id=p
   order by s.submitted_at desc,s.id limit 100
  ) x;
  return jsonb_build_object('companyId',c,'propertyId',p,'items',rows_json,'count',total);
 end if;
 if req is null or op is null or op not in ('submit','verified','returned') then
  raise exception 'invalid_intake' using errcode='22023';
 end if;
 perform pg_advisory_xact_lock(hashtextextended('supplier-intake:'||c::text||':'||p::text||':'||req::text,0));
 select * into entry from hotel_private.supplier_intake s
  where s.company_id=c and s.property_id=p and (s.request_id=req or s.review_id=req);
 if op='submit' then
  if item is not null or why is not null or num_nonnulls(business,category_name,contact_info)<>3
   or length(business)>160 or length(clean_name)<1 or length(btrim(category_name)) not between 1 and 100
   or length(btrim(contact_info)) not between 1 and 200 or (business||category_name||contact_info) ~ '[[:cntrl:]]'
   then raise exception 'invalid_supplier' using errcode='22023';end if;
  if entry.id is not null then
   if entry.request_id<>req or entry.submitted_by<>actor or entry.business_name<>clean_name
    or entry.category<>btrim(category_name) or entry.contact<>btrim(contact_info)
    then raise exception 'intake_conflict' using errcode='22023';end if;
   return jsonb_build_object('id',entry.id);
  end if;
  insert into hotel_private.supplier_intake(company_id,property_id,request_id,submitted_by,business_name,category,contact)
   values(c,p,req,actor,clean_name,btrim(category_name),btrim(contact_info)) returning id into item;
  return jsonb_build_object('id',item);
 end if;

 if not can_review then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or why is null or length(btrim(why)) not between 1 and 500 or why ~ '[[:cntrl:]]'
   or num_nonnulls(business,category_name,contact_info)<>0 then raise exception 'invalid_review' using errcode='22023';end if;
 if entry.id is not null then
  if entry.review_id is distinct from req or entry.id<>item or entry.reviewed_by<>actor
    or entry.status<>op or entry.review_reason<>btrim(why) then raise exception 'review_conflict' using errcode='22023';end if;
  return jsonb_build_object('id',item);
 end if;
 select * into entry from hotel_private.supplier_intake s where s.company_id=c and s.property_id=p and s.id=item for update;
 if not found or entry.submitted_by=actor then raise exception 'scope_forbidden' using errcode='42501';end if;
 if entry.status<>'pending' then raise exception 'review_conflict' using errcode='22023';end if;
 update hotel_private.supplier_intake set status=op,reviewed_at=clock_timestamp(),reviewed_by=actor,review_id=req,review_reason=btrim(why)
 where id=item and company_id=c and property_id=p;
 return jsonb_build_object('id',item);
end $$;

create or replace function hotel_private.stock_scope(c uuid,p uuid) returns boolean language sql stable security invoker set search_path='' as $$
 select c is not null and p is not null and hotel_private.branch_session(c,p,null) and exists(select 1 from public.hotel_properties h where h.company_id=c and h.id=p and h.active)
 and (hotel_private.supplier_governor(c) or hotel_private.supplier_operator(c,p))
$$;

create or replace function hotel_private.requisition_draft_action(c uuid,p uuid,d uuid,op text,req uuid,item uuid,expected int,body jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); cur text; rowdata hotel_private.purchase_requisitions%rowtype; evt hotel_private.purchase_requisition_events%rowtype; result jsonb;
 cmd jsonb:=jsonb_build_object('op',op,'item',item,'expected',expected,'body',body);
begin
 if not hotel_private.branch_session(c,p,null) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if op='scopes' and num_nonnulls(c,p,d,req,item,expected,body)=0 then
  select coalesce(jsonb_agg(to_jsonb(s)),'[]'::jsonb) into result from (
   select distinct h.company_id,h.id property_id,dep.id department_id,h.name property_name,dep.name department_name,h.currency
   from public.hotel_department_grants g join public.hotel_memberships m using(company_id,user_id)
   join public.hotel_companies co on co.id=g.company_id join public.hotel_properties h on h.company_id=g.company_id and h.id=g.property_id
   join public.hotel_departments dep on dep.company_id=g.company_id and dep.property_id=g.property_id and dep.id=g.department_id
   where hotel_private.branch_session(h.company_id,h.id,null) and g.user_id=actor and m.active and co.active and h.active and dep.active and public.hotel_department_role_matches(dep.code,g.role)
   and g.starts_at<=now() and g.revoked_at is null and (g.ends_at is null or g.ends_at>clock_timestamp())
   order by h.company_id,h.id,dep.id limit 200
  ) s;
  return jsonb_build_object('scopes',result);
 end if;
 select h.currency into cur from public.hotel_properties h join public.hotel_companies co on co.id=h.company_id
 join public.hotel_departments dep on dep.company_id=h.company_id and dep.property_id=h.id
 join public.hotel_department_grants g on g.company_id=dep.company_id and g.property_id=dep.property_id and g.department_id=dep.id
 join public.hotel_memberships m on m.company_id=g.company_id and m.user_id=g.user_id
 where h.company_id=c and h.id=p and dep.id=d and h.active and co.active and dep.active and m.active
 and g.user_id=actor and public.hotel_department_role_matches(dep.code,g.role)
 and g.starts_at<=now() and g.revoked_at is null and (g.ends_at is null or g.ends_at>clock_timestamp()) limit 1;
 if cur is null then raise exception 'scope_forbidden' using errcode='42501';end if;
 if op='list' and num_nonnulls(req,item,expected,body)=0 then
  select coalesce(jsonb_agg(to_jsonb(s) order by s.updated_at desc,s.id),'[]'::jsonb) into result from (
   select id,version,status,payload,currency,updated_at from hotel_private.purchase_requisitions
   where company_id=c and property_id=p and department_id=d and requester_id=actor order by updated_at desc,id limit 100
  ) s;
  return jsonb_build_object('companyId',c,'propertyId',p,'departmentId',d,'items',result);
 end if;
 if op='history' and item is not null and num_nonnulls(req,expected,body)=0 then
  if not exists(select 1 from hotel_private.purchase_requisitions where company_id=c and property_id=p and department_id=d and id=item and requester_id=actor)
   then raise exception 'scope_forbidden' using errcode='42501';end if;
  select coalesce(jsonb_agg(to_jsonb(s) order by s.version desc),'[]'::jsonb) into result from (
   select version,operation,snapshot,occurred_at from hotel_private.purchase_requisition_events where requisition_id=item order by version desc limit 100
  ) s;
  return jsonb_build_object('id',item,'history',result);
 end if;
 -- No submitted/approved state until authoritative policy and master contracts exist.
 if op is null or op not in ('create','edit','cancel') or req is null
 or (op='create' and (item is not null or expected is not null))
 or (op<>'create' and (item is null or expected is null))
 or (op in ('create','edit') and hotel_private.requisition_draft_payload_valid(body) is distinct from true)
 or (op='cancel' and (jsonb_typeof(body) is distinct from 'string' or length(btrim(body#>>'{}')) not between 1 and 500 or (body#>>'{}') ~ '[[:cntrl:]]'))
 then raise exception 'invalid_requisition' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('requisition-draft:'||c||':'||p||':'||d||':'||req,0));
 select * into evt from hotel_private.purchase_requisition_events where company_id=c and property_id=p and department_id=d and request_id=req;
 if found then
  if evt.actor_id<>actor or evt.command is distinct from cmd then raise exception 'requisition_conflict' using errcode='22023';end if;
  return jsonb_build_object('id',evt.requisition_id,'version',evt.version);
 end if;
 if op='create' then
  insert into hotel_private.purchase_requisitions(company_id,property_id,department_id,requester_id,currency,version,status,payload)
  values(c,p,d,actor,cur,1,'draft',body) returning * into rowdata;
 else
  select * into rowdata from hotel_private.purchase_requisitions where company_id=c and property_id=p and department_id=d and id=item and requester_id=actor for update;
  if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
  if rowdata.version<>expected or rowdata.status<>'draft' or rowdata.currency<>cur then raise exception 'requisition_conflict' using errcode='22023';end if;
  update hotel_private.purchase_requisitions set version=version+1,status=case when op='cancel' then 'cancelled' else 'draft' end,
   payload=case when op='edit' then body else payload end,updated_at=clock_timestamp() where id=rowdata.id returning * into rowdata;
 end if;
 insert into hotel_private.purchase_requisition_events(company_id,property_id,department_id,requisition_id,request_id,actor_id,version,operation,command,snapshot)
 values(c,p,d,rowdata.id,req,actor,rowdata.version,op,cmd,jsonb_build_object('status',rowdata.status,'payload',rowdata.payload,'reason',case when op='cancel' then body else null end));
 return jsonb_build_object('id',rowdata.id,'version',rowdata.version);
end $$;

create or replace function hotel_private.requisition_review(c uuid,p uuid,d uuid,op text,req uuid,item uuid,expected int,why text)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); cur text; today date; centers jsonb; catalog jsonb; queue jsonb;
 r hotel_private.purchase_requisitions%rowtype; a hotel_private.requisition_allocations%rowtype;
 evt hotel_private.purchase_requisition_events%rowtype; amount numeric; next_status text;
 cmd jsonb:=jsonb_build_object('op',op,'item',item,'expected',expected,'reason',why);
begin
 if not hotel_private.branch_session(c,p,null) then raise exception 'scope_forbidden' using errcode='42501';end if;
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

create or replace function hotel_private.requisition_funding(c uuid,p uuid,d uuid,op text,req uuid,item uuid,expected int,why text,body jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); finance boolean; owner_role boolean; result jsonb; reviewers jsonb; current_rows jsonb;
 cur text; today date; center uuid; name_key text; before_row jsonb; after_row jsonb;
 a hotel_private.requisition_allocations%rowtype; f hotel_private.requisition_funding_proposals%rowtype;
 old hotel_private.requisition_funding_events%rowtype;
 cmd jsonb:=jsonb_build_object('op',op,'item',item,'expected',expected,'why',why,'body',body);
begin
 if not hotel_private.branch_session(c,p,null) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if op='scopes' and num_nonnulls(c,p,d,req,item,expected,why,body)=0 then
  select coalesce(jsonb_agg(to_jsonb(t) order by company_name,property_name,department_name,department_id),'[]') into result from (
   select h.company_id,h.id property_id,dep.id department_id,co.name company_name,h.name property_name,dep.name department_name,h.currency,
    hotel_private.funding_role(co.id,actor,'financeDirector') can_propose,hotel_private.funding_role(co.id,actor,'companyOwner') can_review
   from public.hotel_memberships m join public.hotel_companies co on co.id=m.company_id
   join public.hotel_properties h on h.company_id=co.id join public.hotel_departments dep on dep.company_id=co.id and dep.property_id=h.id
   where hotel_private.branch_session(h.company_id,h.id,null) and m.user_id=actor and m.active and co.active and h.active and dep.active
   and (hotel_private.funding_role(co.id,actor,'financeDirector') or hotel_private.funding_role(co.id,actor,'companyOwner'))
   order by co.name,h.name,dep.name,dep.id limit 500
  ) t;
  return jsonb_build_object('scopes',result);
 end if;
 finance:=hotel_private.funding_role(c,actor,'financeDirector');
 owner_role:=hotel_private.funding_role(c,actor,'companyOwner');
 select h.currency,(clock_timestamp() at time zone h.time_zone)::date into cur,today
 from public.hotel_properties h join public.hotel_departments dep on dep.company_id=h.company_id and dep.property_id=h.id
 where h.company_id=c and h.id=p and h.active and dep.id=d and dep.active;
 if cur is null or not (finance or owner_role) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if op='register' and num_nonnulls(req,item,expected,why,body)=0 then
  select coalesce(jsonb_agg(to_jsonb(t) order by display_name,worker_id),'[]') into reviewers
  from (select * from hotel_private.funding_reviewers(c,p,d) order by display_name,worker_id limit 500) t;
  select coalesce(jsonb_agg(to_jsonb(t) order by name,cost_center_id),'[]') into current_rows from (
   select cost_center_id,name,policy_version,valid_from,valid_until,currency,reviewer_id,ceiling_minor,
    per_request_minor,committed_minor,revoked_at is not null suspended
   from hotel_private.requisition_allocations where company_id=c and property_id=p and department_id=d
   order by name,cost_center_id limit 200
  ) t;
  select coalesce(jsonb_agg(to_jsonb(t) order by (status='pending') desc,proposed_at desc,id),'[]') into result from (
   select id,cost_center_id,name,action,fp.expected,currency,reviewer_id,valid_from,valid_until,ceiling_minor,per_request_minor,
    status,reason,decision_reason,proposed_at,decided_at,(owner_role and proposed_by<>actor and status='pending') can_review
   from hotel_private.requisition_funding_proposals fp where company_id=c and property_id=p and department_id=d
   order by (status='pending') desc,proposed_at desc,id limit 200
  ) t;
  return jsonb_build_object('companyId',c,'propertyId',p,'departmentId',d,'currency',cur,'reviewers',reviewers,'centers',current_rows,'proposals',result);
 end if;
 if op is null or op not in ('propose','suspend','approve','reject') or req is null or why is null
 or length(btrim(why)) not between 1 and 500 or why ~ '[[:cntrl:]]'
 or (op='propose')<>(body is not null)
 or (op in ('approve','reject') and (item is null or expected is not null))
 or (op='suspend' and (item is null or expected is null or expected<1))
 or (op='propose' and (expected is null or expected<0 or (expected=0)<>(item is null)))
 then raise exception 'invalid_funding' using errcode='22023';end if;
 if (op in ('propose','suspend') and not finance) or (op in ('approve','reject') and not owner_role)
 then raise exception 'scope_forbidden' using errcode='42501';end if;
 perform pg_advisory_xact_lock(hashtextextended('funding-request:'||c||':'||req,0));
 select * into old from hotel_private.requisition_funding_events where company_id=c and request_id=req;
 if found then
  if old.actor_id<>actor or old.property_id<>p or old.department_id<>d or old.command is distinct from cmd
  then raise exception 'funding_conflict' using errcode='22023';end if;
  return jsonb_build_object('id',old.proposal_id,'requestId',req);
 end if;
 -- Name and version checks share a department lock. The allocation row also serializes budget reservations.
 perform pg_advisory_xact_lock(hashtextextended('funding-department:'||c||':'||p||':'||d,0));
 if op in ('approve','reject') then
  select * into f from hotel_private.requisition_funding_proposals where company_id=c and property_id=p and department_id=d and id=item for update;
  if not found or f.proposed_by=actor then raise exception 'scope_forbidden' using errcode='42501';end if;
  if f.status<>'pending' then raise exception 'funding_conflict' using errcode='22023';end if;
  center:=f.cost_center_id;
 else
  center:=coalesce(item,gen_random_uuid());
 end if;
 select * into a from hotel_private.requisition_allocations where company_id=c and property_id=p and department_id=d and cost_center_id=center for update;
 if found then before_row:=to_jsonb(a);end if;
 if op<>'reject' and (coalesce(a.policy_version,0)<>coalesce(expected,f.expected) or (a.currency is not null and a.currency<>cur))
 then raise exception 'funding_conflict' using errcode='22023';end if;
 if op in ('propose','suspend') then
  if exists(select 1 from hotel_private.requisition_funding_proposals x where x.company_id=c and x.property_id=p and x.department_id=d and x.cost_center_id=center and x.status='pending')
  then raise exception 'funding_conflict' using errcode='22023';end if;
  if op='propose' then
   if jsonb_typeof(body) is distinct from 'object' or octet_length(body::text)>2048 then raise exception 'invalid_funding' using errcode='22023';end if;
   if not (body ?& array['name','validFrom','validUntil','ceilingMinor','perRequestMinor','reviewerId','currency'])
    or (select count(*) from jsonb_object_keys(body))<>7
    or jsonb_typeof(body->'name')<>'string' or length(btrim(body->>'name')) not between 1 and 160 or (body->>'name') ~ '[[:cntrl:]]'
    or jsonb_typeof(body->'validFrom')<>'string' or body->>'validFrom' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
    or jsonb_typeof(body->'validUntil')<>'string' or body->>'validUntil' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
    or body->>'currency' is distinct from cur or jsonb_typeof(body->'reviewerId')<>'string'
    or jsonb_typeof(body->'ceilingMinor')<>'number' or jsonb_typeof(body->'perRequestMinor')<>'number'
    or (body->>'ceilingMinor') !~ '^[1-9][0-9]{0,15}$' or (body->>'perRequestMinor') !~ '^[1-9][0-9]{0,15}$'
   then raise exception 'invalid_funding' using errcode='22023';end if;
   f.name:=btrim(body->>'name');f.valid_from:=(body->>'validFrom')::date;f.valid_until:=(body->>'validUntil')::date;
   f.ceiling_minor:=(body->>'ceilingMinor')::bigint;f.per_request_minor:=(body->>'perRequestMinor')::bigint;f.reviewer_id:=(body->>'reviewerId')::uuid;
   name_key:=lower(regexp_replace(f.name,'[[:space:]]+',' ','g'));
   if exists(select 1 from hotel_private.requisition_allocations x where x.company_id=c and x.property_id=p and x.department_id=d
     and x.cost_center_id<>center and lower(regexp_replace(x.name,'[[:space:]]+',' ','g'))=name_key)
    or exists(select 1 from hotel_private.requisition_funding_proposals x where x.company_id=c and x.property_id=p and x.department_id=d
     and x.status='pending' and lower(regexp_replace(x.name,'[[:space:]]+',' ','g'))=name_key)
   then raise exception 'funding_conflict' using errcode='22023';end if;
  else
   if a.revoked_at is not null then raise exception 'already_suspended' using errcode='22023';end if;
   f.name:=a.name;f.valid_from:=a.valid_from;f.valid_until:=a.valid_until;f.ceiling_minor:=a.ceiling_minor;
   f.per_request_minor:=a.per_request_minor;f.reviewer_id:=a.reviewer_id;
  end if;
  f.action:=case when op='propose' then 'set' else 'suspend' end;
 end if;
 if op<>'reject' and f.action='set' and (
  f.valid_until<today or f.valid_from>f.valid_until or f.ceiling_minor>9007199254740991 or f.per_request_minor>f.ceiling_minor
  or f.ceiling_minor<coalesce(a.committed_minor,0)
  or not exists(select 1 from hotel_private.funding_reviewers(c,p,d) x where x.worker_id=f.reviewer_id))
 then raise exception 'invalid_funding' using errcode='22023';end if;
 if op in ('propose','suspend') then
  insert into hotel_private.requisition_funding_proposals(company_id,property_id,department_id,cost_center_id,expected,action,name,currency,
   valid_from,valid_until,ceiling_minor,per_request_minor,reviewer_id,proposed_by,reason)
  values(c,p,d,center,expected,f.action,f.name,cur,f.valid_from,f.valid_until,f.ceiling_minor,f.per_request_minor,f.reviewer_id,actor,why)
  returning * into f;
 else
  if op='approve' then
   if f.currency<>cur or not hotel_private.funding_role(c,f.proposed_by,'financeDirector') then raise exception 'proposal_expired' using errcode='42501';end if;
   if f.expected=0 then
    insert into hotel_private.requisition_allocations(company_id,property_id,department_id,cost_center_id,name,currency,valid_from,
     valid_until,policy_version,reviewer_id,proposed_by,approved_by,approved_at,ceiling_minor,per_request_minor)
    values(c,p,d,center,f.name,cur,f.valid_from,f.valid_until,1,f.reviewer_id,f.proposed_by,actor,clock_timestamp(),f.ceiling_minor,f.per_request_minor)
    returning * into a;
   else
    update hotel_private.requisition_allocations set name=f.name,valid_from=f.valid_from,valid_until=f.valid_until,reviewer_id=f.reviewer_id,
     ceiling_minor=f.ceiling_minor,per_request_minor=f.per_request_minor,policy_version=policy_version+1,
     proposed_by=f.proposed_by,approved_by=actor,approved_at=clock_timestamp(),
     revoked_at=case when f.action='suspend' then clock_timestamp() end
    where company_id=c and property_id=p and department_id=d and cost_center_id=center returning * into a;
   end if;
  end if;
  update hotel_private.requisition_funding_proposals set status=case when op='approve' then 'approved' else 'rejected' end,
   decision_reason=why,decided_by=actor,decided_at=clock_timestamp() where company_id=c and property_id=p and department_id=d and id=item;
 end if;
 after_row:=case when a.cost_center_id is null then null else to_jsonb(a) end;
 insert into hotel_private.requisition_funding_events(company_id,property_id,department_id,request_id,actor_id,proposal_id,command,prior_allocation,next_allocation)
 values(c,p,d,req,actor,f.id,cmd,before_row,after_row);
 return jsonb_build_object('id',f.id,'requestId',req);
end $$;

create or replace function hotel_private.requisition_disposition(c uuid,p uuid,d uuid,op text,req uuid,item uuid,expected int,why text)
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
 if not hotel_private.branch_session(c,p,null) then raise exception 'scope_forbidden' using errcode='42501';end if;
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

create or replace function hotel_private.requisition_notices(c uuid,p uuid,d uuid,item uuid,expected integer)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();cur text;today date;target uuid;items jsonb;
begin
 if not hotel_private.branch_session(c,p,null) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select h.currency,(clock_timestamp() at time zone h.time_zone)::date into cur,today
 from public.hotel_properties h join public.hotel_companies co on co.id=h.company_id
 where h.company_id=c and h.id=p and h.active and co.active
 and exists(select 1 from hotel_private.funding_reviewers(c,p,d) member where member.worker_id=actor);
 if cur is null then raise exception 'scope_forbidden' using errcode='42501';end if;
 if (item is null)<>(expected is null) or expected<1 then raise exception 'invalid_notice' using errcode='22023';end if;
 if item is not null then
  select n.event_id into target from hotel_private.requisition_notice_candidates(c,p,d,actor,cur,today) n
  where n.item_id=item and n.version=expected;
  if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
  insert into hotel_private.requisition_notice_reads(company_id,property_id,department_id,request_id,reader_id)
   values(c,p,d,target,actor) on conflict do nothing;
 end if;
 select coalesce(jsonb_agg(to_jsonb(t) order by t.occurred_at desc,t.item_id,t.version desc),'[]') into items from (
  select n.item_id,n.version,n.operation,n.subject,n.reason,n.occurred_at
  from hotel_private.requisition_notice_candidates(c,p,d,actor,cur,today) n
  where not exists(select 1 from hotel_private.requisition_notice_reads r
   where r.company_id=c and r.property_id=p and r.department_id=d and r.request_id=n.event_id and r.reader_id=actor)
  order by n.occurred_at desc,n.item_id,n.version desc limit 100
 ) t;
 return jsonb_build_object('companyId',c,'propertyId',p,'departmentId',d,'items',items);
end $$;

create or replace function hotel_private.pi07_authorized(c uuid,a uuid,loc uuid,dept uuid,action text) returns boolean
language sql stable security invoker set search_path='' as $$
 select coalesce(a=auth.uid(),false) and hotel_private.current_session_exists() and action is not null and exists(
 select 1 from hotel_private.stock_locations l join hotel_private.stock_warehouses w on w.company_id=l.company_id and w.id=l.warehouse_id
 where l.company_id=c and l.id=loc and hotel_private.branch_session(c,w.property_id,null) and (hotel_private.supplier_governor(c) or
 (w.property_id is not null and hotel_private.supplier_operator(c,w.property_id)))
 and (w.property_id is null or exists(select 1 from public.hotel_properties h where h.company_id=c and h.id=w.property_id and h.active))
 and (w.department_id is null or exists(select 1 from public.hotel_departments d where d.company_id=c and d.property_id=w.property_id and d.id=w.department_id and d.active))
 and (dept is null or (w.property_id is not null and (w.department_id is null or w.department_id=dept)
 and exists(select 1 from public.hotel_departments d where d.company_id=c and d.property_id=w.property_id and d.id=dept and d.active))))
$$;

commit;

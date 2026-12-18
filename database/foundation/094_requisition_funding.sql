-- Proposals never grant spending authority. Independent approval updates the existing allocation.
begin;
create table hotel_private.requisition_funding_proposals(
 company_id uuid not null,property_id uuid not null,department_id uuid not null,
 id uuid not null default gen_random_uuid(), cost_center_id uuid not null, expected int not null check(expected>=0),
 action text not null check(action in ('set','suspend')),name text not null check(length(btrim(name)) between 1 and 160),
 currency text not null check(currency ~ '^[A-Z]{3}$'), valid_from date not null, valid_until date not null check(valid_until>=valid_from),
 ceiling_minor bigint not null check(ceiling_minor between 1 and 9007199254740991),
 per_request_minor bigint not null check(per_request_minor between 1 and ceiling_minor), reviewer_id uuid not null,
 proposed_by uuid not null,proposed_at timestamptz not null default clock_timestamp(),reason text not null,
 status text not null default 'pending' check(status in ('pending','approved','rejected')),
 decided_by uuid, decided_at timestamptz, decision_reason text,
 primary key(company_id,property_id,department_id,id),
 foreign key(company_id,property_id,department_id) references public.hotel_departments(company_id,property_id,id),
 foreign key(company_id,reviewer_id) references public.hotel_memberships(company_id,user_id),
 foreign key(company_id,proposed_by) references public.hotel_memberships(company_id,user_id),
 foreign key(company_id,decided_by) references public.hotel_memberships(company_id,user_id),
 check(decided_by<>proposed_by),check((status='pending')=(decided_by is null)),
 check((status='pending')=(decided_at is null)),check((status='pending')=(decision_reason is null))
);
create unique index funding_proposal_per_center on hotel_private.requisition_funding_proposals(company_id,property_id,department_id,cost_center_id) where status='pending';
create index funding_proposals_recent on hotel_private.requisition_funding_proposals(company_id,property_id,department_id,proposed_at desc);
create table hotel_private.requisition_funding_events(
 company_id uuid not null,property_id uuid not null,department_id uuid not null,
 request_id uuid not null, actor_id uuid not null, proposal_id uuid not null,
 command jsonb not null, prior_allocation jsonb, next_allocation jsonb, occurred_at timestamptz not null default clock_timestamp(),
 primary key(company_id,request_id),
 foreign key(company_id,actor_id) references public.hotel_memberships(company_id,user_id),
 foreign key(company_id,property_id,department_id,proposal_id) references hotel_private.requisition_funding_proposals(company_id,property_id,department_id,id)
);
alter table hotel_private.requisition_funding_proposals enable row level security;
alter table hotel_private.requisition_funding_events enable row level security;
revoke all on hotel_private.requisition_funding_proposals,hotel_private.requisition_funding_events from public,anon,authenticated;

create function hotel_private.funding_role(c uuid,who uuid,required_role text) returns boolean
language sql stable security invoker set search_path='' as $$
 select exists(select 1 from public.hotel_company_grants g join public.hotel_memberships m using(company_id,user_id)
 join public.hotel_companies co on co.id=m.company_id where g.company_id=c and g.user_id=who
 and g.role=required_role and m.active and co.active and g.revoked_at is null and g.starts_at<=clock_timestamp()
 and (g.ends_at is null or g.ends_at>clock_timestamp()))
$$;
create function hotel_private.funding_reviewers(c uuid,p uuid,d uuid)
returns table(worker_id uuid,display_name text) language sql stable security invoker set search_path='' as $$
 select distinct g.user_id,l.display_name from public.hotel_department_grants g
 join public.hotel_memberships m using(company_id,user_id)
 join public.hotel_departments dep on dep.company_id=g.company_id and dep.property_id=g.property_id and dep.id=g.department_id
 left join hotel_private.operational_staff_labels l on l.company_id=g.company_id and l.property_id=g.property_id and l.user_id=g.user_id
 where g.company_id=c and g.property_id=p and g.department_id=d and m.active and dep.active
 and public.hotel_department_role_matches(dep.code,g.role) and g.revoked_at is null
 and g.starts_at<=clock_timestamp() and (g.ends_at is null or g.ends_at>clock_timestamp())
$$;

create function hotel_private.requisition_funding(c uuid,p uuid,d uuid,op text,req uuid,item uuid,expected int,why text,body jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); finance boolean; owner_role boolean; result jsonb; reviewers jsonb; current_rows jsonb;
 cur text; today date; center uuid; name_key text; before_row jsonb; after_row jsonb;
 a hotel_private.requisition_allocations%rowtype; f hotel_private.requisition_funding_proposals%rowtype;
 old hotel_private.requisition_funding_events%rowtype;
 cmd jsonb:=jsonb_build_object('op',op,'item',item,'expected',expected,'why',why,'body',body);
begin
 if not hotel_private.current_session_exists() then raise exception 'scope_forbidden' using errcode='42501';end if;
 if op='scopes' and num_nonnulls(c,p,d,req,item,expected,why,body)=0 then
  select coalesce(jsonb_agg(to_jsonb(t) order by company_name,property_name,department_name,department_id),'[]') into result from (
   select h.company_id,h.id property_id,dep.id department_id,co.name company_name,h.name property_name,dep.name department_name,h.currency,
    hotel_private.funding_role(co.id,actor,'financeDirector') can_propose,hotel_private.funding_role(co.id,actor,'companyOwner') can_review
   from public.hotel_memberships m join public.hotel_companies co on co.id=m.company_id
   join public.hotel_properties h on h.company_id=co.id join public.hotel_departments dep on dep.company_id=co.id and dep.property_id=h.id
   where m.user_id=actor and m.active and co.active and h.active and dep.active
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
create function public.hotel_requisition_funding(op text,c uuid default null,p uuid default null,d uuid default null,req uuid default null,item uuid default null,
 expected int default null,why text default null,body jsonb default null) returns jsonb language sql security invoker set search_path='' as $$
 select hotel_private.requisition_funding(c,p,d,op,req,item,expected,why,body)
$$;
revoke all on function hotel_private.funding_role(uuid,uuid,text),hotel_private.funding_reviewers(uuid,uuid,uuid),
 hotel_private.requisition_funding(uuid,uuid,uuid,text,uuid,uuid,int,text,jsonb),public.hotel_requisition_funding(text,uuid,uuid,uuid,uuid,uuid,int,text,jsonb) from public,anon,authenticated;
grant execute on function hotel_private.requisition_funding(uuid,uuid,uuid,text,uuid,uuid,int,text,jsonb),
 public.hotel_requisition_funding(text,uuid,uuid,uuid,uuid,uuid,int,text,jsonb) to authenticated;
commit;

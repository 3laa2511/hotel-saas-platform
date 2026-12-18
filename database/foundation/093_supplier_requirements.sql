-- Versioned requirements set by the company. No statutory rules or uploads are implied.
begin;
create table hotel_private.supplier_requirements(
 company_id uuid not null, id uuid not null default gen_random_uuid(),
 country text not null check(country ~ '^[A-Z]{2}$'), version int not null check(version>0),
 rules jsonb not null, status text not null check(status in ('pending','active','superseded','rejected')),
 proposed_by uuid not null, proposal_reason text not null, proposed_at timestamptz not null default clock_timestamp(),
 reviewed_by uuid, decision_reason text, decided_at timestamptz,
 primary key(company_id,id), unique(company_id,country,version),
 foreign key(company_id,proposed_by) references public.hotel_memberships(company_id,user_id),
 foreign key(company_id,reviewed_by) references public.hotel_memberships(company_id,user_id),
 check(proposed_by<>reviewed_by), check((status='pending')=(reviewed_by is null)),
 check((status='pending')=(decided_at is null)),check((status='pending')=(decision_reason is null))
);
create unique index supplier_requirement_active on hotel_private.supplier_requirements(company_id,country) where status='active';
create unique index supplier_requirement_proposal on hotel_private.supplier_requirements(company_id,country) where status='pending';
create table hotel_private.supplier_requirement_events(
 company_id uuid not null,request_id uuid not null,property_id uuid not null,actor_id uuid not null,
 policy_id uuid not null, command jsonb not null,occurred_at timestamptz not null default clock_timestamp(),
 primary key(company_id,request_id),
 foreign key(company_id,policy_id) references hotel_private.supplier_requirements(company_id,id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 foreign key(company_id,actor_id) references public.hotel_memberships(company_id,user_id)
);
alter table hotel_private.supplier_requirements enable row level security;
alter table hotel_private.supplier_requirement_events enable row level security;
revoke all on hotel_private.supplier_requirements,hotel_private.supplier_requirement_events from public,anon,authenticated;

create function hotel_private.supplier_requirements_action(c uuid,p uuid,op text,req uuid,policy uuid,why text,body jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); result jsonb; target uuid; iso text; previous uuid; n int;
 old hotel_private.supplier_requirement_events%rowtype; pending hotel_private.supplier_requirements%rowtype;
 cmd jsonb:=jsonb_build_object('op',op,'policy',policy,'why',why,'body',body);
begin
 if not hotel_private.current_session_exists() or not hotel_private.supplier_governor(c)
 or not exists(select 1 from public.hotel_properties where company_id=c and id=p and active)
 then raise exception 'scope_forbidden' using errcode='42501';end if;
 if op='list' and num_nonnulls(req,policy,why,body)=0 then
  select coalesce(jsonb_agg(to_jsonb(t) order by t.country,t.version desc),'[]') into result from (
   select id,country,version,rules,status,proposal_reason,decision_reason,proposed_at,decided_at,
    (status='pending' and proposed_by<>actor) can_review
   from hotel_private.supplier_requirements where company_id=c and status in ('pending','active')
   order by country,version desc limit 1352
  ) t;
  return jsonb_build_object('companyId',c,'propertyId',p,'items',result);
 end if;
 if op is null or op not in ('propose','approve','reject') or req is null or why is null
 or length(btrim(why)) not between 1 and 500 or why ~ '[[:cntrl:]]'
 or (op<>'propose' and (policy is null or body is not null))
 then raise exception 'invalid_policy_command' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('supplier-policy-request:'||c||':'||req,0));
 select * into old from hotel_private.supplier_requirement_events where company_id=c and request_id=req;
 if found then
  if old.actor_id<>actor or old.property_id<>p or old.command is distinct from cmd then raise exception 'policy_conflict' using errcode='22023';end if;
  return jsonb_build_object('id',old.policy_id,'requestId',req);
 end if;
 if op='propose' then
  if jsonb_typeof(body) is distinct from 'object' or octet_length(body::text)>1024 then raise exception 'invalid_requirements' using errcode='22023';end if;
  iso:=body->>'country';
  if not (body ?& array['country','taxRequired','documents']) or (select count(*) from jsonb_object_keys(body))<>3
   or jsonb_typeof(body->'country')<>'string' or iso !~ '^[A-Z]{2}$'
   or jsonb_typeof(body->'taxRequired')<>'boolean' or jsonb_typeof(body->'documents')<>'array'
  then raise exception 'invalid_requirements' using errcode='22023';end if;
  if jsonb_array_length(body->'documents') not between 1 and 5
   or (select count(distinct k) from jsonb_array_elements_text(body->'documents') k where k in ('contract','licence','insurance','certificate','other'))<>jsonb_array_length(body->'documents')
  then raise exception 'invalid_required_documents' using errcode='22023';end if;
 else
  select country into iso from hotel_private.supplier_requirements where company_id=c and id=policy;
  if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('supplier-policy:'||c||':'||iso,0));
 select id into previous from hotel_private.supplier_requirements where company_id=c and country=iso and status='active' for update;
 select * into pending from hotel_private.supplier_requirements where company_id=c and country=iso and status='pending' for update;
 if op='propose' then
  if pending.id is not null or previous is distinct from policy then raise exception 'policy_conflict' using errcode='22023';end if;
  select coalesce(max(version),0)+1 into n from hotel_private.supplier_requirements where company_id=c and country=iso;
  insert into hotel_private.supplier_requirements(company_id,country,version,rules,status,proposed_by,proposal_reason)
   values(c,iso,n,body,'pending',actor,why) returning id into target;
 else
  if pending.id is distinct from policy then raise exception 'policy_conflict' using errcode='22023';end if;
  if pending.proposed_by=actor then raise exception 'self_review' using errcode='42501';end if;
  if op='approve' then
   update hotel_private.supplier_requirements set status='superseded' where company_id=c and id=previous;
  end if;
  update hotel_private.supplier_requirements set status=case when op='approve' then 'active' else 'rejected' end,
   reviewed_by=actor,decision_reason=why,decided_at=clock_timestamp() where company_id=c and id=policy returning id into target;
 end if;
 insert into hotel_private.supplier_requirement_events(company_id,request_id,property_id,actor_id,policy_id,command) values(c,req,p,actor,target,cmd);
 return jsonb_build_object('id',target,'requestId',req);
end $$;
create function public.hotel_supplier_requirements(c uuid,p uuid,op text,req uuid default null,policy uuid default null,why text default null,body jsonb default null)
returns jsonb language sql security invoker set search_path='' as $$
 select hotel_private.supplier_requirements_action(c,p,op,req,policy,why,body)
$$;
revoke all on function public.hotel_supplier_requirements(uuid,uuid,text,uuid,uuid,text,jsonb),hotel_private.supplier_requirements_action(uuid,uuid,text,uuid,uuid,text,jsonb) from public,anon,authenticated;
grant execute on function public.hotel_supplier_requirements(uuid,uuid,text,uuid,uuid,text,jsonb),hotel_private.supplier_requirements_action(uuid,uuid,text,uuid,uuid,text,jsonb) to authenticated;

-- Retain the original version's metadata, type and path validation. Old profiles remain readable.
alter function hotel_private.supplier_commercial_validate(jsonb) rename to supplier_metadata_validate;
create function hotel_private.supplier_commercial_validate(body jsonb) returns void
language plpgsql immutable set search_path='' as $$
begin
 perform hotel_private.supplier_metadata_validate(body-'country'-'policyId');
 if jsonb_typeof(body->'country') is distinct from 'string' or body->>'country' !~ '^[A-Z]{2}$'
  or jsonb_typeof(body->'policyId') is distinct from 'string' or (body->>'policyId')::uuid is null
 then raise exception 'missing_supplier_policy' using errcode='22023';end if;
end $$;
create function hotel_private.check_supplier_requirements() returns trigger
language plpgsql security invoker set search_path='' as $$
declare policy jsonb;
begin
 if new.status='returned' then return new;end if;
 perform hotel_private.supplier_commercial_validate(new.payload);
 select r.rules into policy from hotel_private.supplier_requirements r
 where r.company_id=new.company_id and r.id=(new.payload->>'policyId')::uuid
  and r.country=new.payload->>'country' and r.status='active' for share;
 if not found or ((policy->>'taxRequired')::boolean and length(btrim(new.payload->>'tax'))=0)
 or exists(select 1 from jsonb_array_elements_text(policy->'documents') k where not exists
  (select 1 from jsonb_array_elements(new.payload->'documents') x where x->>'kind'=k))
 or exists(select 1 from jsonb_array_elements(new.payload->'documents') x where (x->>'expires')::date<current_date)
 then raise exception 'supplier_requirements_unmet' using errcode='22023';end if;
 return new;
end $$;
create trigger enforce_supplier_requirements before insert or update on hotel_private.supplier_commercial_profile
 for each row execute function hotel_private.check_supplier_requirements();
create or replace function hotel_private.supplier_commercial_current(c uuid,s uuid) returns boolean
language sql stable security invoker set search_path='' as $$
 select exists(select 1 from hotel_private.supplier_commercial_profile a join hotel_private.supplier_requirements r
 on r.company_id=a.company_id and r.id=(a.payload->>'policyId')::uuid and r.country=a.payload->>'country' and r.status='active'
 where a.company_id=c and a.supplier_id=s and a.status='approved'
 and not exists(select 1 from jsonb_array_elements(a.payload->'documents') d where (d->>'expires')::date<current_date))
$$;
create or replace function hotel_private.require_eligible_supplier(c uuid,p uuid,s uuid) returns void
language plpgsql security definer set search_path='' as $$
declare m hotel_private.supplier_master%rowtype; a hotel_private.supplier_commercial_profile%rowtype;
begin
 select * into m from hotel_private.supplier_master where company_id=c and id=s for update;
 if not found or m.suspended or m.valid_until<current_date
  or not exists(select 1 from public.hotel_properties h join public.hotel_companies co on co.id=h.company_id where h.company_id=c and h.id=p and h.active and co.active)
  or not exists(select 1 from hotel_private.supplier_properties g where g.company_id=c and g.supplier_id=s and g.property_id=p)
 then raise exception 'supplier_ineligible' using errcode='42501';end if;
 select * into a from hotel_private.supplier_commercial_profile where company_id=c and supplier_id=s;
 if not found or a.status<>'approved' or exists(select 1 from jsonb_array_elements(a.payload->'documents') d where (d->>'expires')::date<current_date)
 then raise exception 'supplier_ineligible' using errcode='42501';end if;
 perform 1 from hotel_private.supplier_commercial_profile prof join hotel_private.supplier_requirements r
 on r.company_id=prof.company_id and r.id=(prof.payload->>'policyId')::uuid and r.country=prof.payload->>'country' and r.status='active'
 where prof.company_id=c and prof.supplier_id=s for share of r;
 if not found then raise exception 'supplier_ineligible' using errcode='42501';end if;
end $$;
revoke all on function hotel_private.supplier_commercial_validate(jsonb),hotel_private.check_supplier_requirements(),hotel_private.require_eligible_supplier(uuid,uuid,uuid) from public,anon,authenticated;
commit;

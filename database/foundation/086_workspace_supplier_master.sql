-- Authenticated workspace discovery and company supplier qualification.
-- No payment, purchasing or document-transfer rights follow from qualification.
begin;

create function hotel_private.supplier_governor(c uuid) returns boolean
language sql stable security invoker set search_path='' as $$
 select exists(
   select 1 from public.hotel_company_grants g
   join public.hotel_memberships m using(company_id,user_id)
   join public.hotel_companies co on co.id=m.company_id
   where g.company_id=c and g.user_id=auth.uid() and m.active and co.active
    and g.role in ('companyOwner','headOfficeAdmin') and g.revoked_at is null
    and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()));
$$;
create function hotel_private.supplier_operator(c uuid,p uuid) returns boolean
language sql stable security invoker set search_path='' as $$
 select exists(
   select 1 from public.hotel_property_grants g
   join public.hotel_memberships m using(company_id,user_id)
   join public.hotel_companies co on co.id=m.company_id
   join public.hotel_properties h on h.company_id=g.company_id and h.id=g.property_id
   where g.company_id=c and g.property_id=p and g.user_id=auth.uid() and m.active and co.active and h.active
   and g.role in ('propertyManager','inventoryManager') and g.revoked_at is null
   and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()));
$$;
revoke all on function hotel_private.supplier_governor(uuid),hotel_private.supplier_operator(uuid,uuid) from public,anon,authenticated;

create function hotel_private.workspace_directory() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if not hotel_private.current_session_exists() then raise exception 'scope_forbidden' using errcode='42501'; end if;
 with eligible as materialized (
  select h.company_id,h.id property_id,h.name property_name,h.code property_code,co.name company_name,
   hotel_private.workforce_manager(co.id,h.id) can_manage,
   hotel_private.workforce_eligible(co.id,h.id,auth.uid()) can_self,
   hotel_private.supplier_operator(co.id,h.id) can_intake,
   hotel_private.supplier_governor(co.id) can_master
  from public.hotel_memberships m join public.hotel_companies co on co.id=m.company_id
  join public.hotel_properties h on h.company_id=co.id
  where m.user_id=auth.uid() and m.active and co.active and h.active
 ), allowed as (select * from eligible where can_manage or can_self or can_intake or can_master)
 select jsonb_build_object('count',(select count(*) from allowed),'items',coalesce(jsonb_agg(to_jsonb(s)
  order by s.company_name,s.property_name,s.property_id),'[]')) into result
 from (select * from allowed order by company_name,property_name,property_id limit 200) s;
 return result;
end $$;

alter table hotel_private.supplier_intake add unique(company_id,property_id,id);
create table hotel_private.supplier_master (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null, source_property uuid not null, intake_id uuid not null unique,
 business_name text not null,category text not null,contact text not null,
 version int not null check(version>=1), suspended boolean not null default false,
 valid_until date not null check(isfinite(valid_until)), updated_at timestamptz not null,
 unique(company_id,id),
 foreign key(company_id,source_property) references public.hotel_properties(company_id,id),
 foreign key(company_id,source_property,intake_id) references hotel_private.supplier_intake(company_id,property_id,id)
);
create unique index supplier_company_name on hotel_private.supplier_master(company_id,lower(business_name));
create table hotel_private.supplier_properties (
 company_id uuid not null,supplier_id uuid not null,property_id uuid not null,
 primary key(company_id,supplier_id,property_id),
 foreign key(company_id,supplier_id) references hotel_private.supplier_master(company_id,id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
create table hotel_private.supplier_master_events (
 company_id uuid not null,supplier_id uuid not null,request_id uuid not null,actor_id uuid not null,context_property uuid not null,
 version int not null,operation text not null check(operation in ('qualify','rescope','suspend','renew')),
 reason text not null check(length(reason) between 1 and 500), evidence text, valid_until date not null,
 properties uuid[] not null,occurred_at timestamptz not null,
 primary key(company_id,request_id), unique(company_id,supplier_id,version),
 foreign key(company_id,supplier_id) references hotel_private.supplier_master(company_id,id),
 foreign key(company_id,context_property) references public.hotel_properties(company_id,id),
 foreign key(company_id,actor_id) references public.hotel_memberships(company_id,user_id)
);
alter table hotel_private.supplier_master enable row level security;
alter table hotel_private.supplier_properties enable row level security;
alter table hotel_private.supplier_master_events enable row level security;
revoke all on hotel_private.supplier_master,hotel_private.supplier_properties,hotel_private.supplier_master_events from public,anon,authenticated;

create function hotel_private.supplier_catalog(c uuid,p uuid) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare governor boolean:=hotel_private.supplier_governor(c); hotels jsonb:='[]'; pending jsonb:='[]'; items jsonb;
begin
 if not hotel_private.current_session_exists() or not (governor or hotel_private.supplier_operator(c,p))
 or not exists(select 1 from public.hotel_properties where company_id=c and id=p and active)
 then raise exception 'scope_forbidden' using errcode='42501';end if;
 if governor then
  select coalesce(jsonb_agg(to_jsonb(h) order by h.name,h.id),'[]') into hotels from
   (select id,name,code from public.hotel_properties where company_id=c and active) h;
  select coalesce(jsonb_agg(to_jsonb(v) order by v.reviewed_at,v.id),'[]') into pending from (
   select i.id,i.business_name,i.category,i.contact,i.property_id,i.reviewed_at,
    (auth.uid() not in(i.submitted_by,i.reviewed_by)) can_qualify,
    exists(select 1 from hotel_private.supplier_master d where d.company_id=c and lower(d.business_name)=lower(i.business_name)) duplicate
   from hotel_private.supplier_intake i join public.hotel_properties pr on pr.company_id=i.company_id and pr.id=i.property_id and pr.active
   where i.company_id=c and i.status='verified' and not exists(select 1 from hotel_private.supplier_master m where m.intake_id=i.id)
   order by i.reviewed_at,i.id limit 100) v;
 end if;
 select coalesce(jsonb_agg(to_jsonb(q) order by q.updated_at desc,q.id),'[]') into items from (
  select m.id,m.business_name,m.category,m.contact,m.version,m.updated_at,m.valid_until,
    case when m.suspended then 'suspended' when m.valid_until<current_date then 'expired' else 'qualified' end status,
    case when governor then array(select g.property_id from hotel_private.supplier_properties g where g.company_id=c and g.supplier_id=m.id order by 1) else array[p] end properties,
    case when governor then (select jsonb_agg(to_jsonb(a) order by a.version desc) from
      (select e.operation,e.version,e.reason,e.evidence,e.occurred_at,e.actor_id,e.properties,e.valid_until from hotel_private.supplier_master_events e
       where e.company_id=c and e.supplier_id=m.id order by e.version desc limit 20) a) else '[]'::jsonb end history
  from hotel_private.supplier_master m where m.company_id=c and (governor or (
    not m.suspended and m.valid_until>=current_date and exists(select 1 from hotel_private.supplier_properties g where g.company_id=c and g.supplier_id=m.id and g.property_id=p)))
  order by m.updated_at desc,m.id limit 100) q;
 return jsonb_build_object('companyId',c,'propertyId',p,'canManage',governor,'hotels',hotels,'pending',pending,'items',items);
end $$;

create function hotel_private.supplier_decision(c uuid,p uuid,op text,item uuid,req uuid,expected int,why text,targets uuid[],proof text,expiry date)
returns uuid language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid(); source hotel_private.supplier_intake%rowtype;
 prior hotel_private.supplier_master_events%rowtype; record_row hotel_private.supplier_master%rowtype;
 selected uuid[]; stamp timestamptz; note text:=btrim(why); evidence_ref text:=btrim(proof);
begin
 if not hotel_private.current_session_exists() or not hotel_private.supplier_governor(c)
 or not exists(select 1 from public.hotel_properties where company_id=c and id=p and active)
 then raise exception 'scope_forbidden' using errcode='42501';end if;
 if op is null or op not in ('qualify','renew','suspend','rescope') or item is null or req is null or expected is null
 or (op='qualify' and expected<>0) or (op<>'qualify' and expected<1)
 or note is null or length(note) not between 1 and 500 or note ~ '[[:cntrl:]]'
 then raise exception 'invalid_decision' using errcode='22023';end if;
 if op in ('qualify','renew') then
  if expiry is null or not isfinite(expiry) or evidence_ref is null or length(evidence_ref) not between 1 and 160
   or evidence_ref ~ '[[:cntrl:]]' then raise exception 'missing_evidence' using errcode='22023';end if;
 elsif proof is not null or expiry is not null then raise exception 'invalid_decision' using errcode='22023';end if;
 if op in ('qualify','rescope') then
  if targets is null or cardinality(targets) not between 1 and 200 then raise exception 'invalid_scope' using errcode='22023';end if;
  select array_agg(distinct x order by x) into selected from unnest(targets) x where x is not null;
  if cardinality(selected) is distinct from cardinality(targets) then raise exception 'invalid_scope' using errcode='22023';end if;
 elsif targets is not null then raise exception 'invalid_scope' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('supplier-decision:'||c::text||':'||req::text,0));
 select * into prior from hotel_private.supplier_master_events where company_id=c and request_id=req;
 if found then
  if prior.context_property<>p or prior.actor_id<>actor or prior.operation<>op or prior.version-1<>expected or prior.reason<>note
    or prior.evidence is distinct from evidence_ref or (expiry is not null and prior.valid_until<>expiry)
    or (selected is not null and prior.properties<>selected)
    or (op='qualify' and not exists(select 1 from hotel_private.supplier_master where company_id=c and id=prior.supplier_id and intake_id=item))
    or (op<>'qualify' and prior.supplier_id<>item) then raise exception 'replay_conflict' using errcode='22023';end if;
  return prior.supplier_id;
 end if;
 if expiry<current_date then raise exception 'expired_evidence' using errcode='22023';end if;
 if selected is not null and (select count(*) from public.hotel_properties h where h.company_id=c and h.active and h.id=any(selected))<>cardinality(selected)
 then raise exception 'scope_forbidden' using errcode='42501';end if;
 if op='qualify' then
  select * into source from hotel_private.supplier_intake where company_id=c and id=item and status='verified' for update;
  if not found or actor in(source.submitted_by,source.reviewed_by) or not(source.property_id=any(selected))
  then raise exception 'scope_forbidden' using errcode='42501';end if;
  stamp:=clock_timestamp();
  insert into hotel_private.supplier_master(company_id,source_property,intake_id,business_name,category,contact,version,valid_until,updated_at)
  values(c,source.property_id,item,source.business_name,source.category,source.contact,1,expiry,stamp) returning * into record_row;
 else
  select * into record_row from hotel_private.supplier_master where company_id=c and id=item for update;
  if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
  if record_row.version<>expected or (op='suspend' and record_row.suspended)
   or (op='rescope' and (record_row.suspended or record_row.valid_until<current_date))
  then raise exception 'review_conflict' using errcode='22023';end if;
  if op='renew' and exists(select 1 from hotel_private.supplier_intake i where i.id=record_row.intake_id and actor in(i.submitted_by,i.reviewed_by))
  then raise exception 'scope_forbidden' using errcode='42501';end if;
  stamp:=clock_timestamp();
  update hotel_private.supplier_master set version=version+1,valid_until=coalesce(expiry,valid_until),updated_at=stamp,
   suspended=(op='suspend') where company_id=c and id=item returning * into record_row;
 end if;
 if selected is not null then
  delete from hotel_private.supplier_properties where company_id=c and supplier_id=record_row.id;
  insert into hotel_private.supplier_properties(company_id,supplier_id,property_id) select c,record_row.id,x from unnest(selected) x;
 else
  select array_agg(property_id order by property_id) into selected from hotel_private.supplier_properties where company_id=c and supplier_id=record_row.id;
 end if;
 insert into hotel_private.supplier_master_events(company_id,supplier_id,request_id,actor_id,context_property,version,operation,reason,evidence,valid_until,properties,occurred_at)
 values(c,record_row.id,req,actor,p,record_row.version,op,note,evidence_ref,record_row.valid_until,selected,stamp);
 return record_row.id;
end $$;
revoke all on function hotel_private.workspace_directory(),hotel_private.supplier_catalog(uuid,uuid),hotel_private.supplier_decision(uuid,uuid,text,uuid,uuid,int,text,uuid[],text,date) from public,anon,authenticated;
grant execute on function hotel_private.workspace_directory(),hotel_private.supplier_catalog(uuid,uuid),hotel_private.supplier_decision(uuid,uuid,text,uuid,uuid,int,text,uuid[],text,date) to authenticated;
create function public.hotel_workspace_directory() returns jsonb language sql stable security invoker set search_path='' as $$select hotel_private.workspace_directory()$$;
create function public.hotel_supplier_catalog(c uuid,p uuid) returns jsonb language sql stable security invoker set search_path='' as $$select hotel_private.supplier_catalog(c,p)$$;
create function public.hotel_supplier_decision(c uuid,p uuid,op text,item uuid,req uuid,expected int,why text,targets uuid[] default null,proof text default null,expiry date default null)
returns uuid language sql security invoker set search_path='' as $$ select hotel_private.supplier_decision(c,p,op,item,req,expected,why,targets,proof,expiry) $$;
revoke all on function public.hotel_workspace_directory(),public.hotel_supplier_catalog(uuid,uuid),public.hotel_supplier_decision(uuid,uuid,text,uuid,uuid,int,text,uuid[],text,date) from public,anon,authenticated;
grant execute on function public.hotel_workspace_directory(),public.hotel_supplier_catalog(uuid,uuid),public.hotel_supplier_decision(uuid,uuid,text,uuid,uuid,int,text,uuid[],text,date) to authenticated;
commit;

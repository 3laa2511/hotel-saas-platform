-- Department-scoped requisition draft storage and immutable history.
-- Draft capture only. No budget approval, purchasing or financial posting.
begin;
create table hotel_private.purchase_requisitions (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null, property_id uuid not null, department_id uuid not null,
 requester_id uuid not null, currency text not null check(currency ~ '^[A-Z]{3}$'),
 version int not null check(version between 1 and 2147483646),
 status text not null check(status in ('draft','cancelled')),
 payload jsonb not null, updated_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,department_id,id),
 foreign key(company_id,property_id,department_id) references public.hotel_departments(company_id,property_id,id),
 foreign key(company_id,requester_id) references public.hotel_memberships(company_id,user_id)
);
create table hotel_private.purchase_requisition_events (
 company_id uuid not null, property_id uuid not null, department_id uuid not null,
 requisition_id uuid not null, request_id uuid not null, actor_id uuid not null,
 version int not null, operation text not null check(operation in ('create','edit','cancel')),
 command jsonb not null, snapshot jsonb not null, occurred_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,department_id,request_id),
 unique(requisition_id,version),
 foreign key(company_id,property_id,department_id,requisition_id) references hotel_private.purchase_requisitions(company_id,property_id,department_id,id),
 foreign key(company_id,actor_id) references public.hotel_memberships(company_id,user_id)
);
create index requisition_owner_recent on hotel_private.purchase_requisitions(company_id,property_id,department_id,requester_id,updated_at desc,id);
alter table hotel_private.purchase_requisitions enable row level security;
alter table hotel_private.purchase_requisition_events enable row level security;
revoke all on hotel_private.purchase_requisitions,hotel_private.purchase_requisition_events from public,anon,authenticated;

create function hotel_private.requisition_draft_payload_valid(v jsonb) returns boolean
language plpgsql immutable set search_path='' as $$
declare l jsonb; qty numeric; price numeric; total numeric:=0;
begin
 if jsonb_typeof(v) is distinct from 'object' then return false;end if;
 if (select count(*) from jsonb_object_keys(v))<>6 or not (v ?& array['costCenterId','requiredBy','priority','deliveryLocation','justification','lines']) then return false;end if;
 if jsonb_typeof(v->'costCenterId') is distinct from 'string' or (v->>'costCenterId')::uuid is null
 or jsonb_typeof(v->'requiredBy') is distinct from 'string' or v->>'requiredBy' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
 or not isfinite((v->>'requiredBy')::date)
 or jsonb_typeof(v->'priority') is distinct from 'string' or v->>'priority' not in ('normal','high','urgent')
 or jsonb_typeof(v->'deliveryLocation') is distinct from 'string' or length(btrim(v->>'deliveryLocation')) not between 1 and 200
 or jsonb_typeof(v->'justification') is distinct from 'string' or length(btrim(v->>'justification')) not between 1 and 500
 or ((v->>'deliveryLocation')||(v->>'justification')) ~ '[[:cntrl:]]'
 or jsonb_typeof(v->'lines') is distinct from 'array' then return false;end if;
 if jsonb_array_length(v->'lines') not between 1 and 20 then return false;end if;
 for l in select value from jsonb_array_elements(v->'lines') loop
  if jsonb_typeof(l) is distinct from 'object' then return false;end if;
  if (select count(*) from jsonb_object_keys(l))<>4 or not (l ?& array['itemId','unitId','quantity','estimatedUnitCostMinor']) then return false;end if;
  if jsonb_typeof(l->'itemId') is distinct from 'string' or (l->>'itemId')::uuid is null
   or jsonb_typeof(l->'unitId') is distinct from 'string' or (l->>'unitId')::uuid is null
   or jsonb_typeof(l->'quantity') is distinct from 'number'
   or jsonb_typeof(l->'estimatedUnitCostMinor') is distinct from 'number' then return false;end if;
  qty:=(l->>'quantity')::numeric;price:=(l->>'estimatedUnitCostMinor')::numeric;
  if qty<>trunc(qty) or qty not between 1 and 1000000 or price<>trunc(price) or price not between 0 and 9007199254740991 then return false;end if;
  total:=total+qty*price;
  if total>9007199254740991 then return false;end if;
 end loop;
 return true;
exception when invalid_text_representation or datetime_field_overflow or invalid_datetime_format or numeric_value_out_of_range then return false;
end $$;
revoke all on function hotel_private.requisition_draft_payload_valid(jsonb) from public,anon,authenticated;

-- All accesses recheck current signed session and a live department grant.
create function hotel_private.requisition_draft_action(c uuid,p uuid,d uuid,op text,req uuid,item uuid,expected int,body jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); cur text; rowdata hotel_private.purchase_requisitions%rowtype; evt hotel_private.purchase_requisition_events%rowtype; result jsonb;
 cmd jsonb:=jsonb_build_object('op',op,'item',item,'expected',expected,'body',body);
begin
 if not hotel_private.current_session_exists() then raise exception 'scope_forbidden' using errcode='42501';end if;
 if op='scopes' and num_nonnulls(c,p,d,req,item,expected,body)=0 then
  select coalesce(jsonb_agg(to_jsonb(s)),'[]'::jsonb) into result from (
   select distinct h.company_id,h.id property_id,dep.id department_id,h.name property_name,dep.name department_name,h.currency
   from public.hotel_department_grants g join public.hotel_memberships m using(company_id,user_id)
   join public.hotel_companies co on co.id=g.company_id join public.hotel_properties h on h.company_id=g.company_id and h.id=g.property_id
   join public.hotel_departments dep on dep.company_id=g.company_id and dep.property_id=g.property_id and dep.id=g.department_id
   where g.user_id=actor and m.active and co.active and h.active and dep.active and public.hotel_department_role_matches(dep.code,g.role)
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
revoke all on function hotel_private.requisition_draft_action(uuid,uuid,uuid,text,uuid,uuid,int,jsonb) from public,anon,authenticated;
grant execute on function hotel_private.requisition_draft_action(uuid,uuid,uuid,text,uuid,uuid,int,jsonb) to authenticated;
create function public.hotel_requisition_draft(op text,c uuid default null,p uuid default null,d uuid default null,req uuid default null,item uuid default null,expected int default null,body jsonb default null)
returns jsonb language sql security invoker set search_path='' as $$
 select hotel_private.requisition_draft_action(c,p,d,op,req,item,expected,body)
$$;
revoke all on function public.hotel_requisition_draft(text,uuid,uuid,uuid,uuid,uuid,int,jsonb) from public,anon,authenticated;
grant execute on function public.hotel_requisition_draft(text,uuid,uuid,uuid,uuid,uuid,int,jsonb) to authenticated;
commit;

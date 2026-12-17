-- PI-02 candidate after 087. PI-09 assigns final migration number.
begin;
create table hotel_private.supplier_commercial_profile (
 company_id uuid not null, supplier_id uuid not null,
 version integer not null check(version>0), status text not null check(status in ('pending','approved','returned')),
 payload jsonb not null, registration_key text not null, submitted_by uuid not null, reviewed_by uuid,
 primary key(company_id,supplier_id), unique(company_id,registration_key),
 foreign key(company_id,supplier_id) references hotel_private.supplier_master(company_id,id),
 foreign key(company_id,submitted_by) references public.hotel_memberships(company_id,user_id),
 foreign key(company_id,reviewed_by) references public.hotel_memberships(company_id,user_id),
 check(submitted_by<>reviewed_by), check((status='pending')=(reviewed_by is null))
);
create table hotel_private.supplier_commercial_events (
 company_id uuid not null,supplier_id uuid not null,request_id uuid not null,version integer not null,
 actor_id uuid not null,context_property uuid not null,operation text not null check(operation in ('submit','approve','return')),
 reason text not null,payload jsonb,occurred_at timestamptz not null default clock_timestamp(),
 primary key(company_id,request_id),unique(company_id,supplier_id,version),
 foreign key(company_id,supplier_id) references hotel_private.supplier_master(company_id,id),
 foreign key(company_id,actor_id) references public.hotel_memberships(company_id,user_id),
 foreign key(company_id,context_property) references public.hotel_properties(company_id,id)
);
alter table hotel_private.supplier_commercial_profile enable row level security;
alter table hotel_private.supplier_commercial_events enable row level security;
revoke all on hotel_private.supplier_commercial_profile,hotel_private.supplier_commercial_events from public,anon,authenticated;

-- Validate at the database boundary too: direct RPC clients cannot introduce file paths, URLs or extra keys.
create function hotel_private.supplier_commercial_validate(body jsonb) returns void
language plpgsql immutable set search_path='' as $$
declare k text; d jsonb; val text;
begin
 if jsonb_typeof(body) is distinct from 'object' or octet_length(body::text)>12000 then raise exception 'invalid_profile' using errcode='22023';end if;
 if (select count(*) from jsonb_object_keys(body))<>8 or not (body ?& array['registration','tax','address','email','phone','terms','currency','documents']) then raise exception 'invalid_profile' using errcode='22023';end if;
 foreach k in array array['registration','tax','address','email','phone','terms','currency'] loop
  val:=body->>k;
  if jsonb_typeof(body->k) is distinct from 'string' or val is null or val<>btrim(val) or length(val)>case when k in ('address','terms') then 500 else 160 end
   or (k<>'tax' and length(val)=0) or val ~ '[[:cntrl:]]' then raise exception 'invalid_profile' using errcode='22023';end if;
 end loop;
 if body->>'currency' !~ '^[A-Z]{3},'[[:space:][:punct:]]','','g')='' or body->>'email' !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'invalid_profile' using errcode='22023';end if;
 if jsonb_typeof(body->'documents') is distinct from 'array' then raise exception 'invalid_documents' using errcode='22023';end if;
 if jsonb_array_length(body->'documents') not between 1 and 10 then raise exception 'invalid_documents' using errcode='22023';end if;
 for d in select value from jsonb_array_elements(body->'documents') loop
  if jsonb_typeof(d) is distinct from 'object' then raise exception 'invalid_document' using errcode='22023';end if;
  if (select count(*) from jsonb_object_keys(d))<>3 or not(d ?& array['kind','reference','expires']) then raise exception 'invalid_document' using errcode='22023';end if;
  if jsonb_typeof(d->'kind') is distinct from 'string' or d->>'kind' not in ('contract','licence','insurance','certificate','other')
   or jsonb_typeof(d->'reference') is distinct from 'string' or length(btrim(d->>'reference')) not between 1 and 160
   or d->>'reference' ~ '[[:cntrl:]/\\]' or d->>'reference' ~* '^[a-z][a-z0-9+.-]*:'
   or jsonb_typeof(d->'expires') is distinct from 'string' or d->>'expires' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
   then raise exception 'invalid_document' using errcode='22023';end if;
  perform (d->>'expires')::date;
 end loop;
end $$;

-- INTERNAL transaction guard for PI-03/04: call AFTER their own actor authorization,
-- in the SAME transaction as creating or approving a commitment. The master row lock
-- serializes suspension, rescope, renewal and profile changes with new commitments.
create function hotel_private.require_eligible_supplier(c uuid,p uuid,s uuid) returns void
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
end $$;

create function hotel_private.supplier_commercial(c uuid,p uuid,s uuid,op text,req uuid,expected int,why text,body jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); m hotel_private.supplier_master%rowtype; a hotel_private.supplier_commercial_profile%rowtype;
 old hotel_private.supplier_commercial_events%rowtype; n int; note text:=btrim(why); hist jsonb; eligible boolean:=false;
begin
 if not hotel_private.current_session_exists() or not hotel_private.supplier_governor(c)
 or not exists(select 1 from public.hotel_properties where company_id=c and id=p and active)
 then raise exception 'scope_forbidden' using errcode='42501';end if;
 if op is null or op not in ('read','submit','approve','return') or s is null then raise exception 'invalid_profile' using errcode='22023';end if;
 if op='read' then
  if num_nonnulls(req,expected,why,body)<>0 then raise exception 'invalid_profile' using errcode='22023';end if;
 else
  if req is null or expected is null or expected<0 or expected>=2147483647 or note is null or length(note) not between 1 and 500 or note ~ '[[:cntrl:]]'
  or (op='submit')<>(body is not null) then raise exception 'invalid_profile' using errcode='22023';end if;
  if op='submit' then perform hotel_private.supplier_commercial_validate(body);end if;
  perform pg_advisory_xact_lock(hashtextextended('supplier-commercial:'||c::text||':'||req::text,0));
 end if;
 select * into m from hotel_private.supplier_master where company_id=c and id=s for update;
 if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
 select * into a from hotel_private.supplier_commercial_profile where company_id=c and supplier_id=s;
 n:=coalesce(a.version,0);
 if op<>'read' then
  select * into old from hotel_private.supplier_commercial_events where company_id=c and request_id=req;
  if found then
   if old.supplier_id<>s or old.actor_id<>actor or old.context_property<>p or old.operation<>op or old.version<>expected+1 or old.reason<>note or old.payload is distinct from body
   then raise exception 'replay_conflict' using errcode='22023';end if;
  else
   if n<>expected then raise exception 'review_conflict' using errcode='22023';end if;
   if op='submit' then
    if a.status='pending' then raise exception 'review_conflict' using errcode='22023';end if;
    insert into hotel_private.supplier_commercial_profile(company_id,supplier_id,version,status,payload,registration_key,submitted_by)
    values(c,s,n+1,'pending',body,regexp_replace(lower(body->>'registration'),'[[:space:][:punct:]]','','g'),actor)
    on conflict(company_id,supplier_id) do update set version=excluded.version,status='pending',payload=excluded.payload,registration_key=excluded.registration_key,submitted_by=actor,reviewed_by=null;
   else
    if a.status is distinct from 'pending' or a.submitted_by=actor then raise exception 'scope_forbidden' using errcode='42501';end if;
    if op='approve' and (m.suspended or m.valid_until<current_date or exists(select 1 from jsonb_array_elements(a.payload->'documents') d where (d->>'expires')::date<current_date))
    then raise exception 'supplier_ineligible' using errcode='42501';end if;
    update hotel_private.supplier_commercial_profile set version=n+1,status=case when op='approve' then 'approved' else 'returned' end,reviewed_by=actor where company_id=c and supplier_id=s;
   end if;
   insert into hotel_private.supplier_commercial_events(company_id,supplier_id,request_id,version,actor_id,context_property,operation,reason,payload)
   values(c,s,req,n+1,actor,p,op,note,body);
  end if;
 end if;
 select * into a from hotel_private.supplier_commercial_profile where company_id=c and supplier_id=s;
 begin perform hotel_private.require_eligible_supplier(c,p,s);eligible:=true;exception when insufficient_privilege then null;end;
 select coalesce(jsonb_agg(to_jsonb(e) order by e.version desc),'[]') into hist from
 (select version,operation,actor_id,reason,occurred_at,payload from hotel_private.supplier_commercial_events where company_id=c and supplier_id=s order by version desc limit 20) e;
 return jsonb_build_object('companyId',c,'propertyId',p,'itemId',s,'eligible',eligible,'version',coalesce(a.version,0),'status',coalesce(a.status,'missing'),'profile',a.payload,'canReview',coalesce(a.status='pending' and a.submitted_by<>actor,false),'history',hist);
end $$;
create function public.hotel_supplier_commercial(c uuid,p uuid,s uuid,op text,req uuid default null,expected int default null,why text default null,body jsonb default null)
returns jsonb language sql security invoker set search_path='' as $$select hotel_private.supplier_commercial(c,p,s,op,req,expected,why,body)$$;
revoke all on function hotel_private.supplier_commercial_validate(jsonb),hotel_private.require_eligible_supplier(uuid,uuid,uuid),hotel_private.supplier_commercial(uuid,uuid,uuid,text,uuid,int,text,jsonb),public.hotel_supplier_commercial(uuid,uuid,uuid,text,uuid,int,text,jsonb) from public,anon,authenticated;
grant execute on function hotel_private.supplier_commercial(uuid,uuid,uuid,text,uuid,int,text,jsonb),public.hotel_supplier_commercial(uuid,uuid,uuid,text,uuid,int,text,jsonb) to authenticated;
commit;
 or regexp_replace(lower(body->>'registration'),'[[:space:][:punct:]]','','g')='' or body->>'email' !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'invalid_profile' using errcode='22023';end if;
 if jsonb_typeof(body->'documents') is distinct from 'array' then raise exception 'invalid_documents' using errcode='22023';end if;
 if jsonb_array_length(body->'documents') not between 1 and 10 then raise exception 'invalid_documents' using errcode='22023';end if;
 for d in select value from jsonb_array_elements(body->'documents') loop
  if jsonb_typeof(d) is distinct from 'object' then raise exception 'invalid_document' using errcode='22023';end if;
  if (select count(*) from jsonb_object_keys(d))<>3 or not(d ?& array['kind','reference','expires']) then raise exception 'invalid_document' using errcode='22023';end if;
  if jsonb_typeof(d->'kind') is distinct from 'string' or d->>'kind' not in ('contract','licence','insurance','certificate','other')
   or jsonb_typeof(d->'reference') is distinct from 'string' or length(btrim(d->>'reference')) not between 1 and 160
   or d->>'reference' ~ '[[:cntrl:]/\\]' or d->>'reference' ~* '^[a-z][a-z0-9+.-]*:'
   or jsonb_typeof(d->'expires') is distinct from 'string' or d->>'expires' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
   then raise exception 'invalid_document' using errcode='22023';end if;
  perform (d->>'expires')::date;
 end loop;
end $$;

-- INTERNAL transaction guard for PI-03/04: call AFTER their own actor authorization,
-- in the SAME transaction as creating or approving a commitment. The master row lock
-- serializes suspension, rescope, renewal and profile changes with new commitments.
create function hotel_private.require_eligible_supplier(c uuid,p uuid,s uuid) returns void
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
end $$;

create function hotel_private.supplier_commercial(c uuid,p uuid,s uuid,op text,req uuid,expected int,why text,body jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); m hotel_private.supplier_master%rowtype; a hotel_private.supplier_commercial_profile%rowtype;
 old hotel_private.supplier_commercial_events%rowtype; n int; note text:=btrim(why); hist jsonb; eligible boolean:=false;
begin
 if not hotel_private.current_session_exists() or not hotel_private.supplier_governor(c)
 or not exists(select 1 from public.hotel_properties where company_id=c and id=p and active)
 then raise exception 'scope_forbidden' using errcode='42501';end if;
 if op is null or op not in ('read','submit','approve','return') or s is null then raise exception 'invalid_profile' using errcode='22023';end if;
 if op='read' then
  if num_nonnulls(req,expected,why,body)<>0 then raise exception 'invalid_profile' using errcode='22023';end if;
 else
  if req is null or expected is null or expected<0 or expected>=2147483647 or note is null or length(note) not between 1 and 500 or note ~ '[[:cntrl:]]'
  or (op='submit')<>(body is not null) then raise exception 'invalid_profile' using errcode='22023';end if;
  if op='submit' then perform hotel_private.supplier_commercial_validate(body);end if;
  perform pg_advisory_xact_lock(hashtextextended('supplier-commercial:'||c::text||':'||req::text,0));
 end if;
 select * into m from hotel_private.supplier_master where company_id=c and id=s for update;
 if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
 select * into a from hotel_private.supplier_commercial_profile where company_id=c and supplier_id=s;
 n:=coalesce(a.version,0);
 if op<>'read' then
  select * into old from hotel_private.supplier_commercial_events where company_id=c and request_id=req;
  if found then
   if old.supplier_id<>s or old.actor_id<>actor or old.context_property<>p or old.operation<>op or old.version<>expected+1 or old.reason<>note or old.payload is distinct from body
   then raise exception 'replay_conflict' using errcode='22023';end if;
  else
   if n<>expected then raise exception 'review_conflict' using errcode='22023';end if;
   if op='submit' then
    if a.status='pending' then raise exception 'review_conflict' using errcode='22023';end if;
    insert into hotel_private.supplier_commercial_profile(company_id,supplier_id,version,status,payload,registration_key,submitted_by)
    values(c,s,n+1,'pending',body,regexp_replace(lower(body->>'registration'),'[[:space:][:punct:]]','','g'),actor)
    on conflict(company_id,supplier_id) do update set version=excluded.version,status='pending',payload=excluded.payload,registration_key=excluded.registration_key,submitted_by=actor,reviewed_by=null;
   else
    if a.status is distinct from 'pending' or a.submitted_by=actor then raise exception 'scope_forbidden' using errcode='42501';end if;
    if op='approve' and (m.suspended or m.valid_until<current_date or exists(select 1 from jsonb_array_elements(a.payload->'documents') d where (d->>'expires')::date<current_date))
    then raise exception 'supplier_ineligible' using errcode='42501';end if;
    update hotel_private.supplier_commercial_profile set version=n+1,status=case when op='approve' then 'approved' else 'returned' end,reviewed_by=actor where company_id=c and supplier_id=s;
   end if;
   insert into hotel_private.supplier_commercial_events(company_id,supplier_id,request_id,version,actor_id,context_property,operation,reason,payload)
   values(c,s,req,n+1,actor,p,op,note,body);
  end if;
 end if;
 select * into a from hotel_private.supplier_commercial_profile where company_id=c and supplier_id=s;
 begin perform hotel_private.require_eligible_supplier(c,p,s);eligible:=true;exception when insufficient_privilege then null;end;
 select coalesce(jsonb_agg(to_jsonb(e) order by e.version desc),'[]') into hist from
 (select version,operation,actor_id,reason,occurred_at,payload from hotel_private.supplier_commercial_events where company_id=c and supplier_id=s order by version desc limit 20) e;
 return jsonb_build_object('companyId',c,'propertyId',p,'itemId',s,'eligible',eligible,'version',coalesce(a.version,0),'status',coalesce(a.status,'missing'),'profile',a.payload,'canReview',coalesce(a.status='pending' and a.submitted_by<>actor,false),'history',hist);
end $$;
create function public.hotel_supplier_commercial(c uuid,p uuid,s uuid,op text,req uuid default null,expected int default null,why text default null,body jsonb default null)
returns jsonb language sql security invoker set search_path='' as $$select hotel_private.supplier_commercial(c,p,s,op,req,expected,why,body)$$;
revoke all on function hotel_private.supplier_commercial_validate(jsonb),hotel_private.require_eligible_supplier(uuid,uuid,uuid),hotel_private.supplier_commercial(uuid,uuid,uuid,text,uuid,int,text,jsonb),public.hotel_supplier_commercial(uuid,uuid,uuid,text,uuid,int,text,jsonb) from public,anon,authenticated;
grant execute on function hotel_private.supplier_commercial(uuid,uuid,uuid,text,uuid,int,text,jsonb),public.hotel_supplier_commercial(uuid,uuid,uuid,text,uuid,int,text,jsonb) to authenticated;
commit;

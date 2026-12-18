-- Commercial supplier validation, independent review and controlled duplicate links.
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
  if jsonb_typeof(body->k) is distinct from 'string' or val is null or val<>btrim(val) or length(val)>(case when k in ('address','terms') then 500 else 160 end)
   or (k<>'tax' and length(val)=0) or val ~ '[[:cntrl:]]' then raise exception 'invalid_profile' using errcode='22023';end if;
 end loop;
 if body->>'currency' !~ '^[A-Z]{3}$' or regexp_replace(lower(body->>'registration'),'[[:space:][:punct:]]','','g')='' or body->>'email' !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then raise exception 'invalid_profile' using errcode='22023';end if;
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


-- Preserve all intake records. Linking an independently verified duplicate never expands scope.
create table hotel_private.supplier_intake_links (
 company_id uuid not null, property_id uuid not null, intake_id uuid not null, supplier_id uuid not null,
 request_id uuid not null, actor_id uuid not null, context_property uuid not null, reason text not null,
 occurred_at timestamptz not null default clock_timestamp(),
 primary key(company_id,intake_id),unique(company_id,request_id),
 foreign key(company_id,property_id,intake_id) references hotel_private.supplier_intake(company_id,property_id,id),
 foreign key(company_id,supplier_id) references hotel_private.supplier_master(company_id,id),
 foreign key(company_id,actor_id) references public.hotel_memberships(company_id,user_id),
 foreign key(company_id,context_property) references public.hotel_properties(company_id,id)
);
alter table hotel_private.supplier_intake_links enable row level security;
revoke all on hotel_private.supplier_intake_links from public,anon,authenticated;

create function hotel_private.supplier_link_duplicate(c uuid,p uuid,item uuid,req uuid,why text) returns uuid
language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); i hotel_private.supplier_intake%rowtype; previous hotel_private.supplier_intake_links%rowtype; target uuid; note text:=btrim(why);
begin
 if not hotel_private.current_session_exists() or not hotel_private.supplier_governor(c)
 or not exists(select 1 from public.hotel_properties where company_id=c and id=p and active)
 then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or note is null or length(note) not between 1 and 500 or note ~ '[[:cntrl:]]' then raise exception 'invalid_link' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('supplier-link:'||c::text||':'||req::text,0));
 select * into previous from hotel_private.supplier_intake_links where company_id=c and request_id=req;
 if found then
  if previous.intake_id<>item or previous.actor_id<>actor or previous.context_property<>p or previous.reason<>note then raise exception 'replay_conflict' using errcode='22023';end if;
  return previous.supplier_id;
 end if;
 select * into i from hotel_private.supplier_intake where company_id=c and id=item and status='verified' for update;
 if not found or actor in(i.submitted_by,i.reviewed_by) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if exists(select 1 from hotel_private.supplier_master where intake_id=item) or exists(select 1 from hotel_private.supplier_intake_links where company_id=c and intake_id=item) then raise exception 'review_conflict' using errcode='22023';end if;
 select m.id into target from hotel_private.supplier_master m where m.company_id=c and lower(m.business_name)=lower(i.business_name);
 if target is null then raise exception 'duplicate_not_found' using errcode='22023';end if;
 insert into hotel_private.supplier_intake_links(company_id,property_id,intake_id,supplier_id,request_id,actor_id,context_property,reason)
 values(c,i.property_id,item,target,req,actor,p,note);
 return target;
end $$;
create function public.hotel_supplier_link_duplicate(c uuid,p uuid,item uuid,req uuid,why text) returns uuid
language sql security invoker set search_path='' as $$select hotel_private.supplier_link_duplicate(c,p,item,req,why)$$;
revoke all on function hotel_private.supplier_link_duplicate(uuid,uuid,uuid,uuid,text),public.hotel_supplier_link_duplicate(uuid,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function hotel_private.supplier_link_duplicate(uuid,uuid,uuid,uuid,text),public.hotel_supplier_link_duplicate(uuid,uuid,uuid,uuid,text) to authenticated;

-- The old qualification RPC locks the same intake row before insert.
create function hotel_private.supplier_prevent_linked_qualification() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if exists(select 1 from hotel_private.supplier_intake_links where company_id=new.company_id and intake_id=new.intake_id) then raise exception 'review_conflict' using errcode='22023';end if;
 return new;
end $$;
revoke all on function hotel_private.supplier_prevent_linked_qualification() from public,anon,authenticated;
create trigger supplier_prevent_linked_qualification before insert on hotel_private.supplier_master for each row execute function hotel_private.supplier_prevent_linked_qualification();

-- Read-only predicate for the register. This does not replace the locking commitment guard.
create function hotel_private.supplier_commercial_current(c uuid,s uuid) returns boolean
language sql stable security invoker set search_path='' as $$
 select exists(select 1 from hotel_private.supplier_commercial_profile a
 where a.company_id=c and a.supplier_id=s and a.status='approved'
 and not exists(select 1 from jsonb_array_elements(a.payload->'documents') d where (d->>'expires')::date<current_date))
$$;
revoke all on function hotel_private.supplier_commercial_current(uuid,uuid) from public,anon,authenticated;

create function hotel_private.supplier_filtered_page(c uuid,p uuid,term text,listing int,waiting int,status_filter text) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare governor boolean:=hotel_private.supplier_governor(c); hotels jsonb:='[]'; pending jsonb:='[]'; items jsonb; needle text:=lower(btrim(term));
begin
 if not hotel_private.current_session_exists() or not (governor or hotel_private.supplier_operator(c,p))
 or not exists(select 1 from public.hotel_properties where company_id=c and id=p and active)
 then raise exception 'scope_forbidden' using errcode='42501';end if;
 if status_filter is null or status_filter not in ('all','qualified','unqualified','suspended','expired') or term is null or length(term)>100 or term ~ '[[:cntrl:]]'
 or listing is null or waiting is null or listing not between 0 and 1000000 or waiting not between 0 and 1000000
 or (not governor and waiting<>0) then raise exception 'invalid_page' using errcode='22023';end if;
 if governor then
  select coalesce(jsonb_agg(to_jsonb(h) order by h.name,h.id),'[]') into hotels from
   (select id,name,code from public.hotel_properties where company_id=c and active) h;
  select coalesce(jsonb_agg(to_jsonb(v) order by v.reviewed_at,v.id),'[]') into pending from (
   select i.id,i.business_name,i.category,i.contact,i.property_id,i.reviewed_at,
    (auth.uid() not in(i.submitted_by,i.reviewed_by)) can_qualify,
    exists(select 1 from hotel_private.supplier_master d where d.company_id=c and lower(d.business_name)=lower(i.business_name)) duplicate
   from hotel_private.supplier_intake i join public.hotel_properties pr on pr.company_id=i.company_id and pr.id=i.property_id and pr.active
   where i.company_id=c and i.status='verified' and not exists(select 1 from hotel_private.supplier_master m where m.intake_id=i.id) and not exists(select 1 from hotel_private.supplier_intake_links l where l.company_id=c and l.intake_id=i.id)
   and (needle='' or strpos(lower(i.business_name),needle)>0 or strpos(lower(i.category),needle)>0)
   order by i.reviewed_at,i.id limit 21 offset (waiting * 20)) v;
 end if;
 select coalesce(jsonb_agg(to_jsonb(q) order by q.updated_at desc,q.id),'[]') into items from (
  select m.id,m.business_name,m.category,m.contact,m.version,m.updated_at,m.valid_until,
    case when m.suspended then 'suspended' when m.valid_until<current_date then 'expired' when not hotel_private.supplier_commercial_current(c,m.id) then 'unqualified' else 'qualified' end status,
    case when governor then array(select g.property_id from hotel_private.supplier_properties g where g.company_id=c and g.supplier_id=m.id order by 1) else array[p] end properties,
    case when governor then (select jsonb_agg(to_jsonb(a) order by a.version desc) from
      (select e.operation,e.version,e.reason,e.evidence,e.occurred_at,e.actor_id,e.properties,e.valid_until from hotel_private.supplier_master_events e
       where e.company_id=c and e.supplier_id=m.id order by e.version desc limit 20) a) else '[]'::jsonb end history
  from hotel_private.supplier_master m where m.company_id=c and (governor or (
    not m.suspended and m.valid_until>=current_date and hotel_private.supplier_commercial_current(c,m.id) and exists(select 1 from hotel_private.supplier_properties g where g.company_id=c and g.supplier_id=m.id and g.property_id=p)))
  and (status_filter='all' or status_filter=(case when m.suspended then 'suspended' when m.valid_until<current_date then 'expired' when not hotel_private.supplier_commercial_current(c,m.id) then 'unqualified' else 'qualified' end))
  and (needle='' or strpos(lower(m.business_name),needle)>0 or strpos(lower(m.category),needle)>0 or strpos(lower(m.contact),needle)>0)
  order by m.updated_at desc,m.id limit 21 offset (listing * 20)) q;
 return jsonb_build_object('companyId',c,'propertyId',p,'canManage',governor,'hotels',hotels,'pending',pending - 20,'items',items - 20,
   'morePending',jsonb_array_length(pending)>20,'moreItems',jsonb_array_length(items)>20,
   'listing',listing,'waiting',waiting);
end $$;
create or replace function hotel_private.supplier_catalog(c uuid,p uuid) returns jsonb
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
   where i.company_id=c and i.status='verified' and not exists(select 1 from hotel_private.supplier_master m where m.intake_id=i.id) and not exists(select 1 from hotel_private.supplier_intake_links l where l.company_id=c and l.intake_id=i.id)
   order by i.reviewed_at,i.id limit 100) v;
 end if;
 select coalesce(jsonb_agg(to_jsonb(q) order by q.updated_at desc,q.id),'[]') into items from (
  select m.id,m.business_name,m.category,m.contact,m.version,m.updated_at,m.valid_until,
    case when m.suspended then 'suspended' when m.valid_until<current_date then 'expired' when not hotel_private.supplier_commercial_current(c,m.id) then 'unqualified' else 'qualified' end status,
    case when governor then array(select g.property_id from hotel_private.supplier_properties g where g.company_id=c and g.supplier_id=m.id order by 1) else array[p] end properties,
    case when governor then (select jsonb_agg(to_jsonb(a) order by a.version desc) from
      (select e.operation,e.version,e.reason,e.evidence,e.occurred_at,e.actor_id,e.properties,e.valid_until from hotel_private.supplier_master_events e
       where e.company_id=c and e.supplier_id=m.id order by e.version desc limit 20) a) else '[]'::jsonb end history
  from hotel_private.supplier_master m where m.company_id=c and (governor or (
    not m.suspended and m.valid_until>=current_date and hotel_private.supplier_commercial_current(c,m.id) and exists(select 1 from hotel_private.supplier_properties g where g.company_id=c and g.supplier_id=m.id and g.property_id=p)))
  order by m.updated_at desc,m.id limit 100) q;
 return jsonb_build_object('companyId',c,'propertyId',p,'canManage',governor,'hotels',hotels,'pending',pending,'items',items);
end $$;
create or replace function hotel_private.supplier_page(c uuid,p uuid,term text,listing int,waiting int) returns jsonb
language sql stable security definer set search_path='' as $$select hotel_private.supplier_filtered_page(c,p,term,listing,waiting,'all')$$;
create function public.hotel_supplier_filtered_page(c uuid,p uuid,term text,listing int,waiting int,status_filter text) returns jsonb
language sql stable security invoker set search_path='' as $$select hotel_private.supplier_filtered_page(c,p,term,listing,waiting,status_filter)$$;
revoke all on function hotel_private.supplier_filtered_page(uuid,uuid,text,int,int,text),public.hotel_supplier_filtered_page(uuid,uuid,text,int,int,text) from public,anon,authenticated;
grant execute on function hotel_private.supplier_filtered_page(uuid,uuid,text,int,int,text),public.hotel_supplier_filtered_page(uuid,uuid,text,int,int,text) to authenticated;
commit;

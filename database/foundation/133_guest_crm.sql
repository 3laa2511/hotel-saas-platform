begin;

-- PI-08: company-wide guest CRM. It is deliberately separate from Auth,
-- reservation snapshots and the immutable settlement/subledger records.

create function hotel_private.customer_normalize_name(v text)
returns text language sql immutable strict set search_path='' as $$
  select btrim(regexp_replace(
    regexp_replace(lower(normalize(v, NFKC)),
      '[ـًٌٍَُِّْٰٱ]+','','g'),
    '[[:space:][:punct:][:cntrl:]]+',' ','g'))
$$;

create function hotel_private.customer_normalize_contact(kind text,v text)
returns text language sql immutable strict set search_path='' as $$
  select case when kind='email' then lower(btrim(v))
              when kind='phone' then regexp_replace(v,'[^0-9]','','g')
              else '' end
$$;

create table hotel_private.customer_profiles(
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null references public.hotel_companies(id) on delete restrict,
 origin_property_id uuid not null,
 customer_no bigint generated always as identity,
 customer_code text generated always as ('CUS-'||lpad(customer_no::text,8,'0')) stored,
 full_name text not null check(length(btrim(full_name)) between 1 and 160),
 normalized_name text generated always as (hotel_private.customer_normalize_name(full_name)) stored,
 full_name_en text check(full_name_en is null or length(btrim(full_name_en)) between 1 and 160),
 date_of_birth date,
 nationality text check(nationality is null or nationality ~ '^[A-Z]{2}$'),
 country_code text check(country_code is null or country_code ~ '^[A-Z]{2}$'),
 city text check(city is null or length(btrim(city))<=100),
 preferred_language text not null default 'ar' check(preferred_language in ('ar','en','fr')),
 account_status text not null default 'active' check(account_status in ('active','inactive','blocked','merged')),
 verification_status text not null default 'unverified' check(verification_status in ('unverified','pending','verified')),
 customer_kind text not null default 'individual' check(customer_kind in ('individual','corporate')),
 created_by uuid not null,
 created_at timestamptz not null default clock_timestamp(),
 updated_by uuid not null,
 updated_at timestamptz not null default clock_timestamp(),
 merged_into uuid,
 merged_at timestamptz,
 unique(company_id,id),
 unique(company_id,customer_no),
 unique(company_id,customer_code),
 foreign key(company_id,origin_property_id) references public.hotel_properties(company_id,id) on delete restrict,
 foreign key(company_id,merged_into) references hotel_private.customer_profiles(company_id,id) on delete restrict,
 check((account_status='merged')=(merged_into is not null)),
 check((account_status='merged')=(merged_at is not null)),
 check(merged_into is null or merged_into<>id)
);

create index customer_profiles_company_name_idx
 on hotel_private.customer_profiles(company_id,normalized_name)
 where account_status<>'merged';
create index customer_profiles_company_created_idx
 on hotel_private.customer_profiles(company_id,created_at desc,id);

create index customer_profiles_origin_idx on hotel_private.customer_profiles(company_id,origin_property_id,normalized_name) where account_status<>'merged';

create table hotel_private.customer_contacts(
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null,
 customer_id uuid not null,
 contact_type text not null check(contact_type in ('email','phone')),
 contact_value text not null check(length(btrim(contact_value)) between 3 and 254),
 normalized_value text generated always as (hotel_private.customer_normalize_contact(contact_type,contact_value)) stored,
 is_primary boolean not null default false,
 verified_at timestamptz,
 created_by uuid not null,
 created_at timestamptz not null default clock_timestamp(),
 revoked_at timestamptz,
 foreign key(company_id,customer_id) references hotel_private.customer_profiles(company_id,id) on delete restrict,
 check((contact_type='email' and normalized_value ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$')
    or (contact_type='phone' and length(normalized_value) between 7 and 18))
);
create index customer_contacts_lookup_idx
 on hotel_private.customer_contacts(company_id,contact_type,normalized_value)
 where revoked_at is null;
create index customer_contacts_profile_idx
 on hotel_private.customer_contacts(company_id,customer_id,contact_type)
 where revoked_at is null;
create unique index customer_contacts_one_primary_idx
 on hotel_private.customer_contacts(company_id,customer_id,contact_type)
 where is_primary and revoked_at is null;

create table hotel_private.customer_preferences(
 company_id uuid not null,
 customer_id uuid not null,
 marketing_consent boolean not null default false,
 marketing_consent_at timestamptz,
 marketing_consent_source text,
 updated_by uuid not null,
 updated_at timestamptz not null default clock_timestamp(),
 primary key(company_id,customer_id),
 foreign key(company_id,customer_id) references hotel_private.customer_profiles(company_id,id) on delete restrict,
 check((marketing_consent=false) or (marketing_consent_at is not null and marketing_consent_source is not null)),
 check(marketing_consent_source is null or length(btrim(marketing_consent_source)) between 1 and 120)
);
create table hotel_private.customer_consent_events(
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null,
 customer_id uuid not null,
 granted boolean not null,
 source text not null check(length(btrim(source)) between 1 and 120),
 actor_id uuid not null,
 occurred_at timestamptz not null default clock_timestamp(),
 foreign key(company_id,customer_id) references hotel_private.customer_profiles(company_id,id) on delete restrict
);
create index customer_consent_events_customer_idx
 on hotel_private.customer_consent_events(company_id,customer_id,occurred_at desc);

create table hotel_private.customer_notes(
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null,
 customer_id uuid not null,
 note text not null check(length(btrim(note)) between 1 and 2000),
 created_by uuid not null,
 created_at timestamptz not null default clock_timestamp(),
 edited_by uuid,
 edited_at timestamptz,
 archived_at timestamptz,
 foreign key(company_id,customer_id) references hotel_private.customer_profiles(company_id,id) on delete restrict
);
create index customer_notes_profile_idx
 on hotel_private.customer_notes(company_id,customer_id,created_at desc)
 where archived_at is null;

create table hotel_private.customer_activity(
 id bigint generated always as identity primary key,
 company_id uuid not null,
 customer_id uuid not null,
 property_id uuid,
 actor_id uuid not null,
 event_type text not null check(event_type in (
  'profile_created','profile_updated','profile_read','directory_search',
  'reservation_linked','note_added','marketing_consent_changed','profile_merged'
 )),
 details jsonb not null default '{}'::jsonb check(jsonb_typeof(details)='object' and pg_column_size(details)<=2048),
 occurred_at timestamptz not null default clock_timestamp(),
 foreign key(company_id,customer_id) references hotel_private.customer_profiles(company_id,id) on delete restrict,
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id) on delete restrict
);
create index customer_activity_profile_idx
 on hotel_private.customer_activity(company_id,customer_id,occurred_at desc,id desc);
create index customer_activity_property_idx
 on hotel_private.customer_activity(company_id,property_id,occurred_at desc,id desc);

create table hotel_private.customer_merge_history(
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null,
 property_id uuid not null,
 source_customer_id uuid not null,
 target_customer_id uuid not null,
 request_id uuid not null,
 reason text not null check(length(btrim(reason)) between 8 and 500),
 actor_id uuid not null,
 occurred_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,request_id),
 check(source_customer_id<>target_customer_id),
 foreign key(company_id,source_customer_id) references hotel_private.customer_profiles(company_id,id) on delete restrict,
 foreign key(company_id,target_customer_id) references hotel_private.customer_profiles(company_id,id) on delete restrict,
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id) on delete restrict
);
create table hotel_private.customer_profile_requests(
 company_id uuid not null,
 property_id uuid not null,
 request_id uuid not null,
 request_hash bytea not null,
 customer_id uuid not null,
 created_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,request_id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id) on delete restrict,
 foreign key(company_id,customer_id) references hotel_private.customer_profiles(company_id,id) on delete restrict
);

alter table hotel_private.reservations
 add column customer_profile_id uuid;
alter table hotel_private.reservations
 add constraint reservations_customer_profile_fk
 foreign key(company_id,customer_profile_id)
 references hotel_private.customer_profiles(company_id,id) on delete restrict;
create index hotel_reservations_customer_idx
 on hotel_private.reservations(company_id,property_id,customer_profile_id,created_at desc)
 where customer_profile_id is not null;

alter table hotel_private.customer_profiles enable row level security;
alter table hotel_private.customer_contacts enable row level security;
alter table hotel_private.customer_preferences enable row level security;
alter table hotel_private.customer_consent_events enable row level security;
alter table hotel_private.customer_notes enable row level security;
alter table hotel_private.customer_activity enable row level security;
alter table hotel_private.customer_merge_history enable row level security;
alter table hotel_private.customer_profile_requests enable row level security;
revoke all on hotel_private.customer_profiles,hotel_private.customer_contacts,
 hotel_private.customer_preferences,hotel_private.customer_consent_events,
 hotel_private.customer_notes,hotel_private.customer_activity,
 hotel_private.customer_merge_history,hotel_private.customer_profile_requests
 from public,anon,authenticated,service_role;

create function hotel_private.customer_directory_allowed(c uuid,p uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select hotel_private.branch_session(c,p,null)
    and (hotel_private.can_allocate_room(auth.uid(),c,p) or exists(
      select 1 from public.hotel_memberships m join public.hotel_company_grants g on g.company_id=m.company_id and g.user_id=m.user_id
      where m.company_id=c and m.user_id=auth.uid() and m.active and g.role in ('companyOwner','headOfficeAdmin')
       and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now())))
    and exists(select 1 from public.hotel_companies co join public.hotel_properties pr on pr.company_id=co.id
      where co.id=c and pr.id=p and co.active and pr.active)
$$;
revoke all on function hotel_private.customer_directory_allowed(uuid,uuid) from public,anon,authenticated,service_role;

create function hotel_private.customer_manager_allowed(c uuid,p uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select hotel_private.customer_directory_allowed(c,p)
    and hotel_private.can_manage_stays(c,p)
$$;
revoke all on function hotel_private.customer_manager_allowed(uuid,uuid) from public,anon,authenticated,service_role;

-- Company-wide PII and duplicate merges are reserved for explicitly company-scoped administrators.
create function hotel_private.customer_company_manager_allowed(c uuid,p uuid)
returns boolean language sql stable security definer set search_path='' as $$
 select hotel_private.branch_session(c,p,null)
   and exists(select 1 from public.hotel_memberships m where m.company_id=c and m.user_id=auth.uid() and m.active)
   and exists(select 1 from public.hotel_company_grants g join public.hotel_companies co on co.id=g.company_id
    where g.company_id=c and g.user_id=auth.uid() and g.role in ('companyOwner','headOfficeAdmin')
     and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) and co.active)
$$;
revoke all on function hotel_private.customer_company_manager_allowed(uuid,uuid) from public,anon,authenticated,service_role;

create function hotel_private.customer_potential_matches(c uuid,property_scope uuid,n text,e text,ph text,lim integer default 10)
returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(jsonb_build_object(
   'id',x.id,'customerId',x.customer_code,'fullName',x.full_name,
   'matchedOn',x.matched_on
 ) order by x.match_rank,x.full_name,x.id),'[]'::jsonb)
 from (
  select p.id,p.customer_code,p.full_name,
   array_remove(array[
    case when n<>'' and p.normalized_name=hotel_private.customer_normalize_name(n) then 'name' end,
    case when e<>'' and exists(select 1 from hotel_private.customer_contacts k where k.company_id=c and k.customer_id=p.id and k.contact_type='email' and k.normalized_value=hotel_private.customer_normalize_contact('email',e) and k.revoked_at is null) then 'email' end,
    case when ph<>'' and exists(select 1 from hotel_private.customer_contacts k where k.company_id=c and k.customer_id=p.id and k.contact_type='phone' and k.normalized_value=hotel_private.customer_normalize_contact('phone',ph) and k.revoked_at is null) then 'phone' end
   ],null) as matched_on,
   (case when n<>'' and p.normalized_name=hotel_private.customer_normalize_name(n) then 0 else 1 end
    +case when e<>'' and exists(select 1 from hotel_private.customer_contacts k where k.company_id=c and k.customer_id=p.id and k.contact_type='email' and k.normalized_value=hotel_private.customer_normalize_contact('email',e) and k.revoked_at is null) then 0 else 2 end
    +case when ph<>'' and exists(select 1 from hotel_private.customer_contacts k where k.company_id=c and k.customer_id=p.id and k.contact_type='phone' and k.normalized_value=hotel_private.customer_normalize_contact('phone',ph) and k.revoked_at is null) then 0 else 4 end) as match_rank
  from hotel_private.customer_profiles p
  where p.company_id=c and p.account_status<>'merged'
   and (hotel_private.customer_company_manager_allowed(c,property_scope)
     or p.origin_property_id=property_scope
     or exists(select 1 from hotel_private.reservations b where b.company_id=c and b.property_id=property_scope and b.customer_profile_id=p.id))
   and ((n<>'' and p.normalized_name=hotel_private.customer_normalize_name(n))
    or (e<>'' and exists(select 1 from hotel_private.customer_contacts k where k.company_id=c and k.customer_id=p.id and k.contact_type='email' and k.normalized_value=hotel_private.customer_normalize_contact('email',e) and k.revoked_at is null))
    or (ph<>'' and exists(select 1 from hotel_private.customer_contacts k where k.company_id=c and k.customer_id=p.id and k.contact_type='phone' and k.normalized_value=hotel_private.customer_normalize_contact('phone',ph) and k.revoked_at is null)))
  order by match_rank,p.full_name,p.id limit greatest(1,least(coalesce(lim,10),20))
 ) x
$$;
revoke all on function hotel_private.customer_potential_matches(uuid,uuid,text,text,text,integer) from public,anon,authenticated,service_role;

create function hotel_private.customer_crm(c uuid,p uuid,d jsonb)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid();
 op text:=d->>'action';
 cid uuid:=nullif(d->>'customerId','')::uuid;
 hidden_matches boolean:=false;
 rid uuid:=nullif(d->>'reservationId','')::uuid;
 req uuid:=nullif(d->>'requestId','')::uuid;
 source_id uuid:=nullif(d->>'sourceCustomerId','')::uuid;
 target_id uuid:=nullif(d->>'targetCustomerId','')::uuid;
 nm text:=btrim(coalesce(d->>'fullName',''));
 em text:=nullif(lower(btrim(d->>'email')),'');
 ph text:=nullif(btrim(d->>'phone'),'');
 lang text:=coalesce(d->>'preferredLanguage','ar');
 matches jsonb;
 result_id uuid;
 prior_hash bytea;
 prior_customer uuid;
 profile_row hotel_private.customer_profiles%rowtype;
 request_hash bytea;
 note_text text;
 lock_keys text[];
 lock_key text;
 begin
 if op not in ('search','create','read','update','linkReservation','addNote','setMarketingConsent','merge')
  or not hotel_private.customer_directory_allowed(c,p) then
   raise exception 'scope_forbidden' using errcode='42501';
 end if;

 if op='search' then
  if length(btrim(coalesce(d->>'term',''))) not between 2 and 100 then raise invalid_parameter_value;end if;
  select coalesce(jsonb_agg(jsonb_build_object(
   'id',x.id,'customerId',x.customer_code,'fullName',x.full_name,'fullNameEn',x.full_name_en,
   'preferredLanguage',x.preferred_language,'accountStatus',x.account_status,
   'verificationStatus',x.verification_status,'contacts',x.contacts
  ) order by x.full_name,x.customer_code),'[]'::jsonb)
  into matches
  from (
   select q.id,q.customer_code,q.full_name,q.full_name_en,q.preferred_language,q.account_status,q.verification_status,
    (select coalesce(jsonb_agg(jsonb_build_object('type',k.contact_type,'value',k.contact_value,'primary',k.is_primary,'verifiedAt',k.verified_at) order by k.is_primary desc,k.contact_type,k.created_at),'[]'::jsonb)
      from hotel_private.customer_contacts k where k.company_id=c and k.customer_id=q.id and k.revoked_at is null) as contacts
   from hotel_private.customer_profiles q
   where q.company_id=c and q.account_status<>'merged'
    and (hotel_private.customer_company_manager_allowed(c,p) or q.origin_property_id=p
      or exists(select 1 from hotel_private.reservations b where b.company_id=c and b.property_id=p and b.customer_profile_id=q.id))
    and (q.customer_code ilike '%'||btrim(d->>'term')||'%'
      or q.full_name ilike '%'||btrim(d->>'term')||'%'
      or (q.full_name_en is not null and q.full_name_en ilike '%'||btrim(d->>'term')||'%')
      or exists(select 1 from hotel_private.customer_contacts k where k.company_id=c and k.customer_id=q.id and k.revoked_at is null
       and hotel_private.customer_normalize_contact(k.contact_type,btrim(d->>'term'))<>''
       and k.normalized_value like '%'||hotel_private.customer_normalize_contact(k.contact_type,btrim(d->>'term'))||'%'))
   order by q.updated_at desc,q.id limit greatest(1,least(coalesce((d->>'limit')::integer,25),50))
  ) x;
  return jsonb_build_object('items',coalesce(matches,'[]'::jsonb));
 end if;

 if op='create' then
  if req is null or nm='' or length(nm)>160 or (em is null and ph is null)
   or (em is not null and (length(em)>254 or em !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'))
   or (ph is not null and length(hotel_private.customer_normalize_contact('phone',ph)) not between 7 and 18)
   or lang not in ('ar','en','fr') then raise invalid_parameter_value;end if;
  request_hash:=sha256(convert_to(jsonb_build_object('fullName',nm,'fullNameEn',nullif(btrim(d->>'fullNameEn'),''),'email',em,'phone',ph,'preferredLanguage',lang,'nationality',nullif(d->>'nationality',''),'countryCode',nullif(d->>'countryCode',''),'city',nullif(btrim(d->>'city'),''))::text,'UTF8'));
  -- Serialize overlapping identity candidates, not only retries carrying the same request ID.
  select array_agg(v order by v) into lock_keys
   from unnest(array[
    'name:'||hotel_private.customer_normalize_name(nm),
    case when em is not null then 'email:'||hotel_private.customer_normalize_contact('email',em) end,
    case when ph is not null then 'phone:'||hotel_private.customer_normalize_contact('phone',ph) end
   ]) as keys(v) where v is not null;
  foreach lock_key in array lock_keys loop
   perform pg_advisory_xact_lock(hashtextextended('customer-identity:'||c::text||':'||lock_key,0));
  end loop;
  perform pg_advisory_xact_lock(hashtextextended('customer-create:'||c::text||':'||p::text||':'||req::text,0));
  select request_hash,customer_id into prior_hash,prior_customer from hotel_private.customer_profile_requests
   where company_id=c and property_id=p and request_id=req;
  if found then
   if prior_hash<>request_hash then raise exception 'idempotency_conflict' using errcode='22023';end if;
   return jsonb_build_object('created',true,'replayed',true,'customerId',prior_customer);
  end if;
  select exists(select 1 from hotel_private.customer_profiles q where q.company_id=c and q.account_status<>'merged'
    and (q.normalized_name=hotel_private.customer_normalize_name(nm)
      or (em is not null and exists(select 1 from hotel_private.customer_contacts k where k.company_id=c and k.customer_id=q.id and k.contact_type='email' and k.normalized_value=hotel_private.customer_normalize_contact('email',em) and k.revoked_at is null))
      or (ph is not null and exists(select 1 from hotel_private.customer_contacts k where k.company_id=c and k.customer_id=q.id and k.contact_type='phone' and k.normalized_value=hotel_private.customer_normalize_contact('phone',ph) and k.revoked_at is null)))
     and not (hotel_private.customer_company_manager_allowed(c,p) or q.origin_property_id=p or exists(select 1 from hotel_private.reservations b where b.company_id=c and b.property_id=p and b.customer_profile_id=q.id))) into hidden_matches;
  if hidden_matches then return jsonb_build_object('created',false,'requiresManagerReview',true,'matches','[]'::jsonb);end if;
  matches:=hotel_private.customer_potential_matches(c,p,nm,coalesce(em,''),coalesce(ph,''),10);
  if jsonb_array_length(matches)>0 and coalesce((d->>'forceNew')::boolean,false) is not true then
   return jsonb_build_object('created',false,'replayed',false,'matches',matches);
  end if;
  insert into hotel_private.customer_profiles(company_id,origin_property_id,full_name,full_name_en,nationality,country_code,city,preferred_language,created_by,updated_by)
  values(c,p,nm,nullif(btrim(d->>'fullNameEn'),''),nullif(d->>'nationality',''),nullif(d->>'countryCode',''),nullif(btrim(d->>'city'),''),lang,actor,actor)
  returning id into result_id;
  if em is not null then
   insert into hotel_private.customer_contacts(company_id,customer_id,contact_type,contact_value,is_primary,created_by)
    values(c,result_id,'email',em,true,actor);
  end if;
  if ph is not null then
   insert into hotel_private.customer_contacts(company_id,customer_id,contact_type,contact_value,is_primary,created_by)
    values(c,result_id,'phone',ph,true,actor);
  end if;
  insert into hotel_private.customer_preferences(company_id,customer_id,updated_by) values(c,result_id,actor);
  insert into hotel_private.customer_profile_requests(company_id,property_id,request_id,request_hash,customer_id)
    values(c,p,req,request_hash,result_id);
  insert into hotel_private.customer_activity(company_id,customer_id,property_id,actor_id,event_type)
    values(c,result_id,p,actor,'profile_created');
  return jsonb_build_object('created',true,'replayed',false,'customerId',result_id,
    'customerCode',(select customer_code from hotel_private.customer_profiles where id=result_id));
 end if;

 if op in ('read','update','addNote','setMarketingConsent') then
  select * into profile_row from hotel_private.customer_profiles
   where company_id=c and id=cid and account_status<>'merged'
    and (hotel_private.customer_company_manager_allowed(c,p) or origin_property_id=p or exists(select 1 from hotel_private.reservations b where b.company_id=c and b.property_id=p and b.customer_profile_id=id)) for update;
  if not found then raise exception 'customer_not_found' using errcode='22023';end if;
 end if;

 if op='read' then
  insert into hotel_private.customer_activity(company_id,customer_id,property_id,actor_id,event_type)
   values(c,cid,p,actor,'profile_read');
  return jsonb_build_object(
   'profile',jsonb_build_object('id',profile_row.id,'customerId',profile_row.customer_code,'fullName',profile_row.full_name,
    'fullNameEn',profile_row.full_name_en,'nationality',profile_row.nationality,'countryCode',profile_row.country_code,
    'city',profile_row.city,'preferredLanguage',profile_row.preferred_language,'accountStatus',profile_row.account_status,
    'verificationStatus',profile_row.verification_status,'customerKind',profile_row.customer_kind,'createdAt',profile_row.created_at,'updatedAt',profile_row.updated_at),
   'contacts',(select coalesce(jsonb_agg(jsonb_build_object('id',k.id,'type',k.contact_type,'value',k.contact_value,'primary',k.is_primary,'verifiedAt',k.verified_at) order by k.is_primary desc,k.contact_type,k.created_at),'[]'::jsonb)
    from hotel_private.customer_contacts k where k.company_id=c and k.customer_id=cid and k.revoked_at is null),
   'reservations',(select coalesce(jsonb_agg(jsonb_build_object(
      'reservationId',b.id,'roomId',b.room_id,'status',b.status,'arrival',a.arrival,'departure',a.departure,
      'roomCode',r.code,'currency',q.currency,'totalMinor',q.total_minor,
      'paidMinor',(select coalesce(sum(case when e.kind='receipt' then e.amount_minor else -e.amount_minor end),0)
        from hotel_private.reservation_settlement_entries e
        where e.company_id=c and e.property_id=p and e.reservation_id=b.id and e.reversal_of is null
         and not exists(select 1 from hotel_private.reservation_settlement_entries z where z.reversal_of=e.id)),
      'balanceMinor',(select coalesce(sum(case when j.debit_account='booking_receivable' then j.amount_minor when j.credit_account='booking_receivable' then -j.amount_minor else 0 end),0)
        from hotel_private.reservation_subledger j where j.company_id=c and j.property_id=p and j.reservation_id=b.id),
      'checkedInAt',s.checked_in_at,'checkedOutAt',s.checked_out_at
    ) order by a.arrival desc,b.created_at desc),'[]'::jsonb)
    from hotel_private.reservations b
    join hotel_private.room_allocations a on a.company_id=b.company_id and a.property_id=b.property_id and a.id=b.allocation_id
    join hotel_private.rooms r on r.company_id=b.company_id and r.property_id=b.property_id and r.id=b.room_id
    left join hotel_private.reservation_prices q on q.company_id=b.company_id and q.property_id=b.property_id and q.reservation_id=b.id
    left join hotel_private.reservation_stays s on s.company_id=b.company_id and s.property_id=b.property_id and s.reservation_id=b.id
    where b.company_id=c and b.property_id=p and b.customer_profile_id=cid),
   'summary',(select jsonb_build_object(
      'reservationCount',count(*),
      'completedStays',count(*) filter(where s.checked_out_at is not null),
      'nights',coalesce(sum(case when s.checked_out_at is not null then a.departure-a.arrival else 0 end),0),
      'actualNetPaidMinor',coalesce(sum((select coalesce(sum(case when e.kind='receipt' then e.amount_minor else -e.amount_minor end),0)
       from hotel_private.reservation_settlement_entries e where e.company_id=c and e.property_id=p and e.reservation_id=b.id
       and e.reversal_of is null and not exists(select 1 from hotel_private.reservation_settlement_entries z where z.reversal_of=e.id))),0),
      'outstandingMinor',coalesce(sum((select coalesce(sum(case when j.debit_account='booking_receivable' then j.amount_minor when j.credit_account='booking_receivable' then -j.amount_minor else 0 end),0)
       from hotel_private.reservation_subledger j where j.company_id=c and j.property_id=p and j.reservation_id=b.id)),0),
      'lastVisit',max(s.checked_out_at)
    ) from hotel_private.reservations b
      join hotel_private.room_allocations a on a.company_id=b.company_id and a.property_id=b.property_id and a.id=b.allocation_id
      left join hotel_private.reservation_stays s on s.company_id=b.company_id and s.property_id=b.property_id and s.reservation_id=b.id
      where b.company_id=c and b.property_id=p and b.customer_profile_id=cid),
   'notes',(case when hotel_private.customer_manager_allowed(c,p) then
     (select coalesce(jsonb_agg(jsonb_build_object('id',n.id,'note',n.note,'createdBy',n.created_by,'createdAt',n.created_at)
      order by n.created_at desc),'[]'::jsonb) from hotel_private.customer_notes n
      where n.company_id=c and n.customer_id=cid and n.archived_at is null)
     else '[]'::jsonb end));
 end if;

 if op='update' then
  update hotel_private.customer_profiles set
   full_name=coalesce(nullif(nm,''),full_name),
   full_name_en=case when d ? 'fullNameEn' then nullif(btrim(d->>'fullNameEn'),'') else full_name_en end,
   nationality=case when d ? 'nationality' then nullif(d->>'nationality','') else nationality end,
   country_code=case when d ? 'countryCode' then nullif(d->>'countryCode','') else country_code end,
   city=case when d ? 'city' then nullif(btrim(d->>'city'),'') else city end,
   preferred_language=case when d ? 'preferredLanguage' then lang else preferred_language end,
   updated_by=actor,updated_at=clock_timestamp()
   where company_id=c and id=cid;
  if d ? 'email' and nullif(lower(btrim(d->>'email')),'') is not null then
   if length(em)>254 or em !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then raise invalid_parameter_value;end if;
   update hotel_private.customer_contacts set is_primary=false where company_id=c and customer_id=cid and contact_type='email' and revoked_at is null;
   insert into hotel_private.customer_contacts(company_id,customer_id,contact_type,contact_value,is_primary,created_by)
    values(c,cid,'email',em,true,actor);
  end if;
  if d ? 'phone' and nullif(btrim(d->>'phone'),'') is not null then
   if length(hotel_private.customer_normalize_contact('phone',ph)) not between 7 and 18 then raise invalid_parameter_value;end if;
   update hotel_private.customer_contacts set is_primary=false where company_id=c and customer_id=cid and contact_type='phone' and revoked_at is null;
   insert into hotel_private.customer_contacts(company_id,customer_id,contact_type,contact_value,is_primary,created_by)
    values(c,cid,'phone',ph,true,actor);
  end if;
  insert into hotel_private.customer_activity(company_id,customer_id,property_id,actor_id,event_type,details)
   values(c,cid,p,actor,'profile_updated',jsonb_build_object('fields',jsonb_build_array(
    case when d ? 'fullName' then 'fullName' end,case when d ? 'fullNameEn' then 'fullNameEn' end,
    case when d ? 'email' then 'email' end,case when d ? 'phone' then 'phone' end,
    case when d ? 'nationality' then 'nationality' end,case when d ? 'countryCode' then 'countryCode' end,
    case when d ? 'city' then 'city' end,case when d ? 'preferredLanguage' then 'preferredLanguage' end)));
  return jsonb_build_object('updated',true,'customerId',cid);
 end if;

 if op='linkReservation' then
  if cid is null or rid is null then raise invalid_parameter_value;end if;
  perform 1 from hotel_private.reservations b
   where b.company_id=c and b.property_id=p and b.id=rid and b.status<>'expired' for update;
  if not found or not exists(select 1 from hotel_private.customer_profiles q where q.company_id=c and q.id=cid and q.account_status='active'
    and (hotel_private.customer_company_manager_allowed(c,p) or q.origin_property_id=p or exists(select 1 from hotel_private.reservations b where b.company_id=c and b.property_id=p and b.customer_profile_id=q.id))) then
   raise exception 'reservation_or_customer_unavailable' using errcode='22023';end if;
  update hotel_private.reservations set customer_profile_id=cid
   where company_id=c and property_id=p and id=rid and (customer_profile_id is null or customer_profile_id=cid);
  if not found then raise exception 'reservation_already_linked' using errcode='22023';end if;
  insert into hotel_private.customer_activity(company_id,customer_id,property_id,actor_id,event_type,details)
   values(c,cid,p,actor,'reservation_linked',jsonb_build_object('reservationId',rid));
  return jsonb_build_object('linked',true,'customerId',cid,'reservationId',rid);
 end if;

 if op='addNote' then
  if not hotel_private.customer_manager_allowed(c,p) then raise insufficient_privilege;end if;
  note_text:=btrim(coalesce(d->>'note',''));
  if length(note_text) not between 1 and 2000 then raise invalid_parameter_value;end if;
  insert into hotel_private.customer_notes(company_id,customer_id,note,created_by)
   values(c,cid,note_text,actor) returning id into result_id;
  insert into hotel_private.customer_activity(company_id,customer_id,property_id,actor_id,event_type)
   values(c,cid,p,actor,'note_added');
  return jsonb_build_object('noteId',result_id);
 end if;

 if op='setMarketingConsent' then
  if not hotel_private.customer_manager_allowed(c,p)
   or coalesce(d->>'source','') not in ('guest_portal','signed_form','booking_flow')
   or jsonb_typeof(d->'granted') is distinct from 'boolean' then raise insufficient_privilege;end if;
  insert into hotel_private.customer_preferences(company_id,customer_id,marketing_consent,marketing_consent_at,marketing_consent_source,updated_by)
  values(c,cid,(d->>'granted')::boolean,case when (d->>'granted')::boolean then clock_timestamp() end,
   btrim(d->>'source'),actor)
  on conflict(company_id,customer_id) do update set marketing_consent=excluded.marketing_consent,
   marketing_consent_at=excluded.marketing_consent_at,marketing_consent_source=excluded.marketing_consent_source,
   updated_by=actor,updated_at=clock_timestamp();
  insert into hotel_private.customer_consent_events(company_id,customer_id,granted,source,actor_id)
   values(c,cid,(d->>'granted')::boolean,btrim(d->>'source'),actor);
  insert into hotel_private.customer_activity(company_id,customer_id,property_id,actor_id,event_type)
   values(c,cid,p,actor,'marketing_consent_changed');
  return jsonb_build_object('marketingConsent',(d->>'granted')::boolean);
 end if;

 if op='merge' then
  if source_id is null or target_id is null or source_id=target_id or req is null
    or length(btrim(coalesce(d->>'reason',''))) not between 8 and 500 then
   raise insufficient_privilege;end if;
  if not hotel_private.customer_company_manager_allowed(c,p) then raise insufficient_privilege;end if;
  perform pg_advisory_xact_lock(hashtextextended('customer-merge:'||c::text||':'||least(source_id,target_id)::text||':'||greatest(source_id,target_id)::text,0));
  if exists(select 1 from hotel_private.customer_merge_history where company_id=c and property_id=p and request_id=req) then
   if not exists(select 1 from hotel_private.customer_merge_history where company_id=c and property_id=p and request_id=req
     and source_customer_id=source_id and target_customer_id=target_id and reason=btrim(d->>'reason')) then
    raise exception 'idempotency_conflict' using errcode='22023';end if;
   return jsonb_build_object('merged',true,'replayed',true,'customerId',target_id);
  end if;
  select * into strict profile_row from hotel_private.customer_profiles
   where company_id=c and id=source_id and account_status<>'merged' for update;
  perform 1 from hotel_private.customer_profiles where company_id=c and id=target_id and account_status='active' for update;
  if not found then raise exception 'merge_target_unavailable' using errcode='22023';end if;
  insert into hotel_private.customer_merge_history(company_id,property_id,source_customer_id,target_customer_id,request_id,reason,actor_id)
   values(c,p,source_id,target_id,req,btrim(d->>'reason'),actor);
  update hotel_private.reservations set customer_profile_id=target_id
   where company_id=c and customer_profile_id=source_id;
  update hotel_private.customer_contacts source_contact
   set revoked_at=clock_timestamp(),is_primary=false
   where source_contact.company_id=c and source_contact.customer_id=source_id and source_contact.revoked_at is null
    and exists(select 1 from hotel_private.customer_contacts target_contact
      where target_contact.company_id=c and target_contact.customer_id=target_id
       and target_contact.contact_type=source_contact.contact_type
       and target_contact.normalized_value=source_contact.normalized_value and target_contact.revoked_at is null);
  update hotel_private.customer_contacts set is_primary=false
   where company_id=c and customer_id=source_id and revoked_at is null;
  update hotel_private.customer_contacts set customer_id=target_id
   where company_id=c and customer_id=source_id and revoked_at is null;
  update hotel_private.customer_notes set customer_id=target_id
   where company_id=c and customer_id=source_id;
  insert into hotel_private.customer_preferences(company_id,customer_id,marketing_consent,marketing_consent_at,marketing_consent_source,updated_by)
   select company_id,target_id,marketing_consent,marketing_consent_at,marketing_consent_source,actor
    from hotel_private.customer_preferences where company_id=c and customer_id=source_id
   on conflict(company_id,customer_id) do update set
    marketing_consent=hotel_private.customer_preferences.marketing_consent and excluded.marketing_consent,
    marketing_consent_at=case when hotel_private.customer_preferences.marketing_consent and excluded.marketing_consent then least(hotel_private.customer_preferences.marketing_consent_at,excluded.marketing_consent_at) else null end,
    marketing_consent_source=case when hotel_private.customer_preferences.marketing_consent and excluded.marketing_consent then hotel_private.customer_preferences.marketing_consent_source else null end,
    updated_by=actor,updated_at=clock_timestamp();
  delete from hotel_private.customer_preferences where company_id=c and customer_id=source_id;
  update hotel_private.customer_consent_events set customer_id=target_id
   where company_id=c and customer_id=source_id;
  update hotel_private.customer_profile_requests set customer_id=target_id
   where company_id=c and customer_id=source_id;
  update hotel_private.customer_profiles set account_status='merged',merged_into=target_id,merged_at=clock_timestamp(),
   updated_by=actor,updated_at=clock_timestamp() where company_id=c and id=source_id;
  insert into hotel_private.customer_activity(company_id,customer_id,property_id,actor_id,event_type,details)
   values(c,target_id,p,actor,'profile_merged',jsonb_build_object('sourceCustomerId',source_id,'mergeHistoryId',
    (select id from hotel_private.customer_merge_history where company_id=c and property_id=p and request_id=req)));
  return jsonb_build_object('merged',true,'replayed',false,'customerId',target_id);
 end if;

 raise exception 'unsupported_customer_action' using errcode='22023';
end
$$;

create function public.hotel_customer_crm(c uuid,p uuid,d jsonb)
returns jsonb language sql security invoker set search_path='' as $$
 select hotel_private.customer_crm(c,p,d)
$$;
revoke all on function hotel_private.customer_crm(uuid,uuid,jsonb),public.hotel_customer_crm(uuid,uuid,jsonb)
 from public,anon,authenticated,service_role;
grant execute on function hotel_private.customer_crm(uuid,uuid,jsonb) to authenticated;
grant execute on function public.hotel_customer_crm(uuid,uuid,jsonb) to authenticated;

notify pgrst,'reload schema';
commit;

-- 133: Company-scoped guest CRM foundation (Customer 360).
-- Additive only: historical reservation snapshots remain immutable and are not auto-merged.
begin;

create table hotel_private.guest_profiles (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  origin_property_id uuid not null,
  display_name text not null check (length(btrim(display_name)) between 1 and 200),
  preferred_language text not null default 'ar' check (preferred_language in ('ar','en','fr')),
  merged_into uuid,
  archived_at timestamptz,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default clock_timestamp(),
  updated_by uuid not null references auth.users(id) on delete restrict,
  updated_at timestamptz not null default clock_timestamp(),
  unique (company_id,id),
  foreign key (company_id,origin_property_id)
    references public.hotel_properties(company_id,id) on delete restrict,
  foreign key (company_id,merged_into)
    references hotel_private.guest_profiles(company_id,id) on delete restrict,
  check (merged_into is null or merged_into <> id),
  check (merged_into is null or archived_at is not null)
);

create index guest_profiles_company_recent
  on hotel_private.guest_profiles(company_id,updated_at desc,id)
  where merged_into is null and archived_at is null;
create index guest_profiles_origin_property
  on hotel_private.guest_profiles(company_id,origin_property_id)
  where merged_into is null and archived_at is null;

create table hotel_private.guest_profile_contacts (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  profile_id uuid not null,
  kind text not null check (kind in ('email','phone')),
  display_value text not null check (length(btrim(display_value)) between 1 and 320),
  normalized_value text not null check (length(normalized_value) between 3 and 320),
  is_primary boolean not null default false,
  verified_at timestamptz,
  verified_by uuid references auth.users(id) on delete restrict,
  retired_at timestamptz,
  retired_by uuid references auth.users(id) on delete restrict,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default clock_timestamp(),
  unique (company_id,id),
  foreign key (company_id,profile_id)
    references hotel_private.guest_profiles(company_id,id) on delete restrict,
  check ((verified_at is null) = (verified_by is null)),
  check ((retired_at is null) = (retired_by is null))
);
create unique index guest_profile_contacts_active_value
  on hotel_private.guest_profile_contacts(company_id,profile_id,kind,normalized_value)
  where retired_at is null;
create unique index guest_profile_contacts_one_primary
  on hotel_private.guest_profile_contacts(company_id,profile_id,kind)
  where retired_at is null and is_primary;
create index guest_profile_contacts_lookup
  on hotel_private.guest_profile_contacts(company_id,kind,normalized_value)
  where retired_at is null;

create table hotel_private.guest_profile_reservation_links (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  property_id uuid not null,
  profile_id uuid not null,
  reservation_id uuid not null,
  relationship_role text not null check (relationship_role in
    ('reservationHolder','leadGuest','occupant','payer','invoiceRecipient','authorizedRepresentative')),
  source text not null default 'staff' check (source in ('staff','verified_import')),
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default clock_timestamp(),
  revoked_at timestamptz,
  revoked_by uuid references auth.users(id) on delete restrict,
  revocation_reason text,
  request_id uuid not null,
  foreign key (company_id,profile_id)
    references hotel_private.guest_profiles(company_id,id) on delete restrict,
  foreign key (company_id,property_id)
    references public.hotel_properties(company_id,id) on delete restrict,
  foreign key (company_id,property_id,reservation_id)
    references hotel_private.reservations(company_id,property_id,id) on delete restrict,
  check ((revoked_at is null) = (revoked_by is null)),
  check ((revoked_at is null) = (revocation_reason is null))
);
create unique index guest_profile_reservation_role_active
  on hotel_private.guest_profile_reservation_links
    (company_id,property_id,reservation_id,profile_id,relationship_role)
  where revoked_at is null;
create index guest_profile_reservation_profile
  on hotel_private.guest_profile_reservation_links(company_id,profile_id,property_id,created_at desc);
create index guest_profile_reservation_scope
  on hotel_private.guest_profile_reservation_links(company_id,property_id,reservation_id)
  where revoked_at is null;

create table hotel_private.guest_profile_consents (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  property_id uuid not null,
  profile_id uuid not null,
  contact_id uuid not null,
  purpose text not null default 'marketing' check (purpose = 'marketing'),
  channel text not null check (channel in ('email','sms','whatsapp')),
  granted boolean not null,
  source text not null check (length(btrim(source)) between 3 and 200),
  source_reference text check (source_reference is null or length(source_reference) <= 200),
  recorded_by uuid not null references auth.users(id) on delete restrict,
  recorded_at timestamptz not null default clock_timestamp(),
  request_id uuid not null,
  foreign key (company_id,profile_id)
    references hotel_private.guest_profiles(company_id,id) on delete restrict,
  foreign key (company_id,property_id)
    references public.hotel_properties(company_id,id) on delete restrict,
  foreign key (company_id,contact_id)
    references hotel_private.guest_profile_contacts(company_id,id) on delete restrict
);
create index guest_profile_consents_latest
  on hotel_private.guest_profile_consents(company_id,profile_id,property_id,channel,recorded_at desc);

create table hotel_private.guest_profile_merge_events (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  property_id uuid not null,
  source_profile_id uuid not null,
  target_profile_id uuid not null,
  merged_by uuid not null references auth.users(id) on delete restrict,
  reason text not null check (length(btrim(reason)) between 8 and 500),
  moved_contacts integer not null check (moved_contacts >= 0),
  duplicate_contacts_retired integer not null check (duplicate_contacts_retired >= 0),
  moved_reservation_links integer not null check (moved_reservation_links >= 0),
  duplicate_reservation_links_revoked integer not null check (duplicate_reservation_links_revoked >= 0),
  request_id uuid not null,
  merged_at timestamptz not null default clock_timestamp(),
  foreign key (company_id,property_id)
    references public.hotel_properties(company_id,id) on delete restrict,
  foreign key (company_id,source_profile_id)
    references hotel_private.guest_profiles(company_id,id) on delete restrict,
  foreign key (company_id,target_profile_id)
    references hotel_private.guest_profiles(company_id,id) on delete restrict,
  check (source_profile_id <> target_profile_id),
  unique (company_id,source_profile_id)
);
create index guest_profile_merge_target
  on hotel_private.guest_profile_merge_events(company_id,target_profile_id,merged_at desc);

create table hotel_private.guest_profile_audit_events (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  property_id uuid not null,
  profile_id uuid not null,
  event_kind text not null check (event_kind in
    ('profile_created','profile_updated','contact_added','contact_retired','reservation_linked',
     'consent_recorded','profile_merged','profile_archived')),
  actor_id uuid not null references auth.users(id) on delete restrict,
  request_id uuid not null,
  details jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  occurred_at timestamptz not null default clock_timestamp(),
  foreign key (company_id,property_id)
    references public.hotel_properties(company_id,id) on delete restrict,
  foreign key (company_id,profile_id)
    references hotel_private.guest_profiles(company_id,id) on delete restrict
);
create index guest_profile_audit_timeline
  on hotel_private.guest_profile_audit_events(company_id,profile_id,occurred_at desc);

create table hotel_private.guest_crm_request_log (
  company_id uuid not null,
  property_id uuid not null,
  actor_id uuid not null references auth.users(id) on delete restrict,
  request_id uuid not null,
  operation text not null,
  payload_hash bytea not null check (octet_length(payload_hash) = 32),
  result jsonb not null check (jsonb_typeof(result) = 'object'),
  created_at timestamptz not null default clock_timestamp(),
  primary key (company_id,property_id,actor_id,request_id),
  foreign key (company_id,property_id)
    references public.hotel_properties(company_id,id) on delete restrict
);

alter table hotel_private.guest_profiles enable row level security;
alter table hotel_private.guest_profile_contacts enable row level security;
alter table hotel_private.guest_profile_reservation_links enable row level security;
alter table hotel_private.guest_profile_consents enable row level security;
alter table hotel_private.guest_profile_merge_events enable row level security;
alter table hotel_private.guest_profile_audit_events enable row level security;
alter table hotel_private.guest_crm_request_log enable row level security;

revoke all on hotel_private.guest_profiles,hotel_private.guest_profile_contacts,
  hotel_private.guest_profile_reservation_links,hotel_private.guest_profile_consents,
  hotel_private.guest_profile_merge_events,hotel_private.guest_profile_audit_events,
  hotel_private.guest_crm_request_log from public,anon,authenticated,service_role;

create function hotel_private.can_manage_guest_crm(c uuid,p uuid)
returns boolean
language sql stable security definer set search_path=''
as $$
  select auth.uid() is not null
    and hotel_private.current_session_exists()
    and hotel_private.branch_session(c,p,null::uuid)
    and exists (
      select 1
      from public.hotel_companies co
      join public.hotel_properties pr on pr.company_id=co.id
      join public.hotel_memberships m on m.company_id=co.id and m.user_id=auth.uid() and m.active
      where co.id=c and pr.id=p and co.active and pr.active
    )
    and (
      exists (
        select 1 from public.hotel_company_grants g
        where g.company_id=c and g.user_id=auth.uid()
          and g.role in ('companyOwner','headOfficeAdmin')
          and g.revoked_at is null and g.starts_at<=now()
          and (g.ends_at is null or g.ends_at>now())
      )
      or exists (
        select 1 from public.hotel_property_grants g
        where g.company_id=c and g.property_id=p and g.user_id=auth.uid()
          and g.role='propertyManager'
          and g.revoked_at is null and g.starts_at<=now()
          and (g.ends_at is null or g.ends_at>now())
      )
      or exists (
        select 1
        from public.hotel_department_grants g
        join public.hotel_departments d
          on d.company_id=g.company_id and d.property_id=g.property_id and d.id=g.department_id
        where g.company_id=c and g.property_id=p and g.user_id=auth.uid()
          and d.active and g.revoked_at is null and g.starts_at<=now()
          and (g.ends_at is null or g.ends_at>now())
          and ((g.role='guestRelations' and d.code='guestRelations')
            or (g.role in ('frontDeskManager','frontDesk') and d.code='frontOffice'))
      )
    )
$$;

create function hotel_private.guest_crm_profile_visible(c uuid,p uuid,g uuid)
returns boolean
language sql stable security definer set search_path=''
as $$
  select hotel_private.can_manage_guest_crm(c,p)
    and exists (
      select 1 from hotel_private.guest_profiles gp
      where gp.company_id=c and gp.id=g and gp.merged_into is null and gp.archived_at is null
        and (
          gp.origin_property_id=p
          or exists (
            select 1 from hotel_private.guest_profile_reservation_links l
            where l.company_id=c and l.profile_id=g and l.property_id=p and l.revoked_at is null
          )
          or exists (
            select 1 from public.hotel_company_grants cg
            where cg.company_id=c and cg.user_id=auth.uid()
              and cg.role in ('companyOwner','headOfficeAdmin')
              and cg.revoked_at is null and cg.starts_at<=now()
              and (cg.ends_at is null or cg.ends_at>now())
          )
        )
    )
$$;

create function hotel_private.guest_crm(c uuid,p uuid,d jsonb)
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare
  actor uuid:=auth.uid();
  op text;
  request_key uuid;
  request_hash bytea;
  prior_hash bytea;
  prior_result jsonb;
  result jsonb;
  query_text text;
  page_size integer;
  page_offset integer;
  total_count integer;
  items jsonb;
  profile_key uuid;
  contact_key uuid;
  reservation_key uuid;
  source_profile uuid;
  target_profile uuid;
  relationship text;
  language_code text;
  display_name_value text;
  email_value text;
  phone_value text;
  normalized_email text;
  normalized_phone text;
  contact_kind text;
  contact_value text;
  normalized_contact text;
  communication_channel text;
  consent_granted boolean;
  consent_source text;
  reason_value text;
  candidates jsonb;
  moved_contacts integer:=0;
  duplicate_contacts integer:=0;
  moved_links integer:=0;
  duplicate_links integer:=0;
begin
  if jsonb_typeof(d) is distinct from 'object' then
    raise exception 'invalid_guest_crm_payload' using errcode='22023';
  end if;
  if not hotel_private.can_manage_guest_crm(c,p) then
    raise exception 'scope_forbidden' using errcode='42501';
  end if;
  op:=d->>'op';

  if op='search' then
    if (d-array['op','query','limit','offset']) <> '{}'::jsonb then
      raise exception 'invalid_guest_crm_payload' using errcode='22023';
    end if;
    query_text:=lower(btrim(coalesce(d->>'query','')));
    if length(query_text)>120 then raise exception 'invalid_search_query' using errcode='22023'; end if;
    page_size:=least(greatest(coalesce((d->>'limit')::integer,50),1),100);
    page_offset:=greatest(coalesce((d->>'offset')::integer,0),0);
    select count(*)::integer into total_count
    from hotel_private.guest_profiles gp
    where gp.company_id=c and gp.merged_into is null and gp.archived_at is null
      and hotel_private.guest_crm_profile_visible(c,p,gp.id)
      and (query_text='' or position(query_text in lower(gp.display_name))>0
        or exists(select 1 from hotel_private.guest_profile_contacts ct
          where ct.company_id=c and ct.profile_id=gp.id and ct.retired_at is null
            and position(query_text in lower(ct.display_value))>0));
    select coalesce(jsonb_agg(x.item order by x.updated_at desc,x.id),'[]'::jsonb) into items
    from (
      select gp.id,gp.updated_at,
        jsonb_build_object(
          'id',gp.id,'displayName',gp.display_name,'preferredLanguage',gp.preferred_language,
          'originPropertyId',gp.origin_property_id,'createdAt',gp.created_at,'updatedAt',gp.updated_at,
          'contacts',coalesce((select jsonb_agg(jsonb_build_object(
            'id',ct.id,'kind',ct.kind,'value',ct.display_value,'isPrimary',ct.is_primary,
            'verifiedAt',ct.verified_at) order by ct.is_primary desc,ct.kind,ct.created_at)
            from hotel_private.guest_profile_contacts ct
            where ct.company_id=c and ct.profile_id=gp.id and ct.retired_at is null),'[]'::jsonb),
          'reservationCount',(select count(*) from hotel_private.guest_profile_reservation_links l
            where l.company_id=c and l.profile_id=gp.id and l.property_id=p and l.revoked_at is null)
        ) as item
      from hotel_private.guest_profiles gp
      where gp.company_id=c and gp.merged_into is null and gp.archived_at is null
        and hotel_private.guest_crm_profile_visible(c,p,gp.id)
        and (query_text='' or position(query_text in lower(gp.display_name))>0
          or exists(select 1 from hotel_private.guest_profile_contacts ct
            where ct.company_id=c and ct.profile_id=gp.id and ct.retired_at is null
              and position(query_text in lower(ct.display_value))>0))
      order by gp.updated_at desc,gp.id
      limit page_size offset page_offset
    ) x;
    return jsonb_build_object('items',items,'total',total_count,'limit',page_size,'offset',page_offset);
  elsif op='get' then
    if (d-array['op','profileId']) <> '{}'::jsonb or coalesce(d->>'profileId','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'invalid_guest_crm_payload' using errcode='22023';
    end if;
    profile_key:=(d->>'profileId')::uuid;
    if not hotel_private.guest_crm_profile_visible(c,p,profile_key) then
      raise exception 'guest_profile_not_found' using errcode='P0002';
    end if;
    select jsonb_build_object(
      'id',gp.id,'displayName',gp.display_name,'preferredLanguage',gp.preferred_language,
      'originPropertyId',gp.origin_property_id,'createdAt',gp.created_at,'updatedAt',gp.updated_at,
      'contacts',coalesce((select jsonb_agg(jsonb_build_object(
        'id',ct.id,'kind',ct.kind,'value',ct.display_value,'isPrimary',ct.is_primary,
        'verifiedAt',ct.verified_at,'createdAt',ct.created_at)
        order by ct.is_primary desc,ct.kind,ct.created_at)
        from hotel_private.guest_profile_contacts ct
        where ct.company_id=c and ct.profile_id=gp.id and ct.retired_at is null),'[]'::jsonb),
      'reservations',coalesce((select jsonb_agg(jsonb_build_object(
        'reservationId',l.reservation_id,'role',l.relationship_role,
        'propertyId',l.property_id,'status',r.status,'linkedAt',l.created_at)
        order by l.created_at desc)
        from hotel_private.guest_profile_reservation_links l
        join hotel_private.reservations r
          on r.company_id=l.company_id and r.property_id=l.property_id and r.id=l.reservation_id
        where l.company_id=c and l.profile_id=gp.id and l.revoked_at is null
          and (l.property_id=p or exists(select 1 from public.hotel_company_grants cg
            where cg.company_id=c and cg.user_id=actor and cg.role in ('companyOwner','headOfficeAdmin')
              and cg.revoked_at is null and cg.starts_at<=now()
              and (cg.ends_at is null or cg.ends_at>now())))),'[]'::jsonb),
      'consents',coalesce((select jsonb_agg(jsonb_build_object(
        'id',co.id,'channel',co.channel,'granted',co.granted,'source',co.source,
        'recordedAt',co.recorded_at,'contactId',co.contact_id)
        order by co.recorded_at desc)
        from hotel_private.guest_profile_consents co
        where co.company_id=c and co.profile_id=gp.id
          and (co.property_id=p or exists(select 1 from public.hotel_company_grants cg
            where cg.company_id=c and cg.user_id=actor and cg.role in ('companyOwner','headOfficeAdmin')
              and cg.revoked_at is null and cg.starts_at<=now()
              and (cg.ends_at is null or cg.ends_at>now())))),'[]'::jsonb),
      'mergeHistory',coalesce((select jsonb_agg(jsonb_build_object(
        'sourceProfileId',me.source_profile_id,'targetProfileId',me.target_profile_id,
        'reason',me.reason,'mergedAt',me.merged_at,'mergedBy',me.merged_by)
        order by me.merged_at desc)
        from hotel_private.guest_profile_merge_events me
        where me.company_id=c and (me.source_profile_id=gp.id or me.target_profile_id=gp.id)
          and (me.property_id=p or exists(select 1 from public.hotel_company_grants cg
            where cg.company_id=c and cg.user_id=actor and cg.role in ('companyOwner','headOfficeAdmin')
              and cg.revoked_at is null and cg.starts_at<=now()
              and (cg.ends_at is null or cg.ends_at>now())))),'[]'::jsonb)
    ) into result
    from hotel_private.guest_profiles gp
    where gp.company_id=c and gp.id=profile_key;
    return result;
  end if;

  if op is null or op not in ('create','update','contact_add','contact_retire','link_reservation','consent','merge','archive') then
    raise exception 'unknown_guest_crm_operation' using errcode='22023';
  end if;
  if coalesce(d->>'requestId','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    raise exception 'request_id_required' using errcode='22023';
  end if;
  request_key:=(d->>'requestId')::uuid;
  request_hash:=sha256(convert_to(d::text,'UTF8'));
  select l.payload_hash,l.result into prior_hash,prior_result
  from hotel_private.guest_crm_request_log l
  where l.company_id=c and l.property_id=p and l.actor_id=actor and l.request_id=request_key;
  if found then
    if prior_hash<>request_hash then
      raise exception 'request_replay_mismatch' using errcode='23505';
    end if;
    return prior_result;
  end if;

  if op='create' then
    if (d-array['op','requestId','displayName','preferredLanguage','email','phone','confirmDistinct','matchReviewReason']) <> '{}'::jsonb then
      raise exception 'invalid_guest_crm_payload' using errcode='22023';
    end if;
    display_name_value:=btrim(coalesce(d->>'displayName',''));
    language_code:=coalesce(d->>'preferredLanguage','ar');
    email_value:=nullif(btrim(coalesce(d->>'email','')),'');
    phone_value:=nullif(btrim(coalesce(d->>'phone','')),'');
    normalized_email:=case when email_value is null then null else lower(email_value) end;
    normalized_phone:=case when phone_value is null then null else regexp_replace(phone_value,'[^0-9+]','','g') end;
    if length(display_name_value) not between 1 and 200 or language_code not in ('ar','en','fr')
      or (email_value is not null and (length(email_value)>320 or email_value !~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'))
      or (phone_value is not null and (length(normalized_phone) not between 7 and 24))
      or (email_value is null and phone_value is null) then
      raise exception 'invalid_guest_profile' using errcode='22023';
    end if;
    select coalesce(jsonb_agg(jsonb_build_object(
      'profileId',x.id,'displayName',x.display_name,'matchedOn',to_jsonb(x.matched_on)
      ) order by x.display_name),'[]'::jsonb) into candidates
    from (
      select gp.id,gp.display_name,
        array_remove(array[
          case when lower(gp.display_name)=lower(display_name_value) then 'name'::text end,
          case when normalized_email is not null and exists(
            select 1 from hotel_private.guest_profile_contacts ct
            where ct.company_id=c and ct.profile_id=gp.id and ct.kind='email'
              and ct.normalized_value=normalized_email and ct.retired_at is null) then 'email'::text end,
          case when normalized_phone is not null and exists(
            select 1 from hotel_private.guest_profile_contacts ct
            where ct.company_id=c and ct.profile_id=gp.id and ct.kind='phone'
              and ct.normalized_value=normalized_phone and ct.retired_at is null) then 'phone'::text end
        ],null) as matched_on
      from hotel_private.guest_profiles gp
      where gp.company_id=c and gp.merged_into is null and gp.archived_at is null
        and hotel_private.guest_crm_profile_visible(c,p,gp.id)
    ) x
    where cardinality(x.matched_on)>0;
    if jsonb_array_length(candidates)>0 and coalesce((d->>'confirmDistinct')::boolean,false) is not true then
      return jsonb_build_object('status','review_required','potentialMatches',candidates);
    end if;
    if jsonb_array_length(candidates)>0 and length(btrim(coalesce(d->>'matchReviewReason','')))<8 then
      raise exception 'duplicate_review_reason_required' using errcode='22023';
    end if;
    insert into hotel_private.guest_profiles(company_id,origin_property_id,display_name,
      preferred_language,created_by,updated_by)
    values(c,p,display_name_value,language_code,actor,actor) returning id into profile_key;
    if email_value is not null then
      insert into hotel_private.guest_profile_contacts(company_id,profile_id,kind,display_value,
        normalized_value,is_primary,created_by)
      values(c,profile_key,'email',email_value,normalized_email,true,actor);
    end if;
    if phone_value is not null then
      insert into hotel_private.guest_profile_contacts(company_id,profile_id,kind,display_value,
        normalized_value,is_primary,created_by)
      values(c,profile_key,'phone',phone_value,normalized_phone,true,actor);
    end if;
    insert into hotel_private.guest_profile_audit_events(company_id,property_id,profile_id,event_kind,actor_id,request_id,details)
    values(c,p,profile_key,'profile_created',actor,request_key,
      jsonb_build_object('contactCount',(email_value is not null)::integer+(phone_value is not null)::integer,
        'potentialMatchCount',jsonb_array_length(candidates),
        'distinctReviewReasonProvided',jsonb_array_length(candidates)>0));
    result:=jsonb_build_object('status','created','profileId',profile_key);
  elsif op='update' then
    if (d-array['op','requestId','profileId','displayName','preferredLanguage']) <> '{}'::jsonb
      or coalesce(d->>'profileId','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'invalid_guest_crm_payload' using errcode='22023';
    end if;
    profile_key:=(d->>'profileId')::uuid;
    display_name_value:=btrim(coalesce(d->>'displayName',''));
    language_code:=coalesce(d->>'preferredLanguage','ar');
    if length(display_name_value) not between 1 and 200 or language_code not in ('ar','en','fr')
      or not hotel_private.guest_crm_profile_visible(c,p,profile_key) then
      raise exception 'guest_profile_not_found_or_invalid' using errcode='22023';
    end if;
    update hotel_private.guest_profiles set display_name=display_name_value,
      preferred_language=language_code,updated_by=actor,updated_at=clock_timestamp()
    where company_id=c and id=profile_key and merged_into is null and archived_at is null;
    insert into hotel_private.guest_profile_audit_events(company_id,property_id,profile_id,event_kind,actor_id,request_id,details)
    values(c,p,profile_key,'profile_updated',actor,request_key,'{}'::jsonb);
    result:=jsonb_build_object('status','updated','profileId',profile_key);
  elsif op='contact_add' then
    if (d-array['op','requestId','profileId','kind','value']) <> '{}'::jsonb
      or coalesce(d->>'profileId','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'invalid_guest_crm_payload' using errcode='22023';
    end if;
    profile_key:=(d->>'profileId')::uuid;
    contact_kind:=d->>'kind';
    contact_value:=btrim(coalesce(d->>'value',''));
    if not hotel_private.guest_crm_profile_visible(c,p,profile_key)
      or contact_kind not in ('email','phone') or length(contact_value) not between 3 and 320 then
      raise exception 'invalid_guest_contact' using errcode='22023';
    end if;
    normalized_contact:=case when contact_kind='email' then lower(contact_value)
      else regexp_replace(contact_value,'[^0-9+]','','g') end;
    if (contact_kind='email' and contact_value !~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$')
      or (contact_kind='phone' and length(normalized_contact) not between 7 and 24) then
      raise exception 'invalid_guest_contact' using errcode='22023';
    end if;
    insert into hotel_private.guest_profile_contacts(company_id,profile_id,kind,display_value,
      normalized_value,is_primary,created_by)
    values(c,profile_key,contact_kind,contact_value,normalized_contact,false,actor)
    on conflict (company_id,profile_id,kind,normalized_value) where retired_at is null do nothing
    returning id into contact_key;
    if contact_key is null then
      select id into contact_key from hotel_private.guest_profile_contacts
      where company_id=c and profile_id=profile_key and kind=contact_kind
        and normalized_value=normalized_contact and retired_at is null;
    end if;
    insert into hotel_private.guest_profile_audit_events(company_id,property_id,profile_id,event_kind,actor_id,request_id,details)
    values(c,p,profile_key,'contact_added',actor,request_key,
      jsonb_build_object('contactId',contact_key,'kind',contact_kind));
    result:=jsonb_build_object('status','saved','contactId',contact_key);
  elsif op='contact_retire' then
    if (d-array['op','requestId','profileId','contactId']) <> '{}'::jsonb
      or coalesce(d->>'profileId','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      or coalesce(d->>'contactId','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'invalid_guest_crm_payload' using errcode='22023';
    end if;
    profile_key:=(d->>'profileId')::uuid;
    contact_key:=(d->>'contactId')::uuid;
    if not hotel_private.guest_crm_profile_visible(c,p,profile_key) then
      raise exception 'guest_profile_not_found' using errcode='P0002';
    end if;
    update hotel_private.guest_profile_contacts set retired_at=clock_timestamp(),
      retired_by=actor,is_primary=false
    where company_id=c and profile_id=profile_key and id=contact_key and retired_at is null;
    if not found then raise exception 'guest_contact_not_found' using errcode='P0002'; end if;
    insert into hotel_private.guest_profile_audit_events(company_id,property_id,profile_id,event_kind,actor_id,request_id,details)
    values(c,p,profile_key,'contact_retired',actor,request_key,jsonb_build_object('contactId',contact_key));
    result:=jsonb_build_object('status','retired','contactId',contact_key);
  elsif op='link_reservation' then
    if (d-array['op','requestId','profileId','reservationId','relationshipRole']) <> '{}'::jsonb
      or coalesce(d->>'profileId','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      or coalesce(d->>'reservationId','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'invalid_guest_crm_payload' using errcode='22023';
    end if;
    profile_key:=(d->>'profileId')::uuid;
    reservation_key:=(d->>'reservationId')::uuid;
    relationship:=d->>'relationshipRole';
    if relationship not in ('reservationHolder','leadGuest','occupant','payer','invoiceRecipient','authorizedRepresentative')
      or not hotel_private.guest_crm_profile_visible(c,p,profile_key)
      or not exists(select 1 from hotel_private.reservations r
        where r.company_id=c and r.property_id=p and r.id=reservation_key) then
      raise exception 'guest_reservation_link_unavailable' using errcode='22023';
    end if;
    insert into hotel_private.guest_profile_reservation_links(company_id,property_id,profile_id,
      reservation_id,relationship_role,source,created_by,request_id)
    values(c,p,profile_key,reservation_key,relationship,'staff',actor,request_key)
    on conflict (company_id,property_id,reservation_id,profile_id,relationship_role)
      where revoked_at is null do nothing
    returning id into contact_key;
    if contact_key is null then
      select id into contact_key from hotel_private.guest_profile_reservation_links
      where company_id=c and property_id=p and profile_id=profile_key
        and reservation_id=reservation_key and relationship_role=relationship and revoked_at is null;
    else
      insert into hotel_private.guest_profile_audit_events(company_id,property_id,profile_id,event_kind,actor_id,request_id,details)
      values(c,p,profile_key,'reservation_linked',actor,request_key,
        jsonb_build_object('reservationId',reservation_key,'relationshipRole',relationship,'linkId',contact_key));
    end if;
    result:=jsonb_build_object('status','linked','linkId',contact_key);
  elsif op='consent' then
    if (d-array['op','requestId','profileId','contactId','channel','granted','source','sourceReference']) <> '{}'::jsonb
      or coalesce(d->>'profileId','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      or coalesce(d->>'contactId','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      or jsonb_typeof(d->'granted') is distinct from 'boolean' then
      raise exception 'invalid_guest_crm_payload' using errcode='22023';
    end if;
    profile_key:=(d->>'profileId')::uuid;
    contact_key:=(d->>'contactId')::uuid;
    communication_channel:=d->>'channel';
    consent_granted:=(d->>'granted')::boolean;
    consent_source:=btrim(coalesce(d->>'source',''));
    if communication_channel not in ('email','sms','whatsapp') or length(consent_source) not between 3 and 200
      or not hotel_private.guest_crm_profile_visible(c,p,profile_key)
      or not exists(select 1 from hotel_private.guest_profile_contacts ct
        where ct.company_id=c and ct.id=contact_key and ct.profile_id=profile_key and ct.retired_at is null
          and ((communication_channel='email' and ct.kind='email')
            or (communication_channel in ('sms','whatsapp') and ct.kind='phone'))) then
      raise exception 'invalid_guest_consent' using errcode='22023';
    end if;
    insert into hotel_private.guest_profile_consents(company_id,property_id,profile_id,contact_id,
      channel,granted,source,source_reference,recorded_by,request_id)
    values(c,p,profile_key,contact_key,communication_channel,consent_granted,consent_source,
      nullif(btrim(coalesce(d->>'sourceReference','')),''),actor,request_key)
    returning id into contact_key;
    insert into hotel_private.guest_profile_audit_events(company_id,property_id,profile_id,event_kind,actor_id,request_id,details)
    values(c,p,profile_key,'consent_recorded',actor,request_key,
      jsonb_build_object('consentId',contact_key,'channel',communication_channel,'granted',consent_granted));
    result:=jsonb_build_object('status','recorded','consentId',contact_key,'granted',consent_granted);
  elsif op='merge' then
    if (d-array['op','requestId','sourceProfileId','targetProfileId','reason']) <> '{}'::jsonb
      or coalesce(d->>'sourceProfileId','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      or coalesce(d->>'targetProfileId','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'invalid_guest_crm_payload' using errcode='22023';
    end if;
    source_profile:=(d->>'sourceProfileId')::uuid;
    target_profile:=(d->>'targetProfileId')::uuid;
    reason_value:=btrim(coalesce(d->>'reason',''));
    if source_profile=target_profile or length(reason_value) not between 8 and 500
      or not hotel_private.guest_crm_profile_visible(c,p,source_profile)
      or not hotel_private.guest_crm_profile_visible(c,p,target_profile) then
      raise exception 'guest_profile_merge_unavailable' using errcode='22023';
    end if;
    perform 1 from hotel_private.guest_profiles
      where company_id=c and id in (source_profile,target_profile)
      order by id for update;
    if (select count(*) from hotel_private.guest_profiles
        where company_id=c and id in (source_profile,target_profile)
          and merged_into is null and archived_at is null) <> 2 then
      raise exception 'guest_profile_merge_unavailable' using errcode='22023';
    end if;

    update hotel_private.guest_profile_contacts s
      set retired_at=clock_timestamp(),retired_by=actor,is_primary=false
    where s.company_id=c and s.profile_id=source_profile and s.retired_at is null
      and exists(select 1 from hotel_private.guest_profile_contacts t
        where t.company_id=c and t.profile_id=target_profile and t.retired_at is null
          and t.kind=s.kind and t.normalized_value=s.normalized_value);
    get diagnostics duplicate_contacts=row_count;
    update hotel_private.guest_profile_contacts s
      set is_primary=false
    where s.company_id=c and s.profile_id=source_profile and s.retired_at is null and s.is_primary
      and exists(select 1 from hotel_private.guest_profile_contacts t
        where t.company_id=c and t.profile_id=target_profile and t.retired_at is null
          and t.kind=s.kind and t.is_primary);
    update hotel_private.guest_profile_contacts
      set profile_id=target_profile
    where company_id=c and profile_id=source_profile and retired_at is null;
    get diagnostics moved_contacts=row_count;

    update hotel_private.guest_profile_reservation_links s
      set revoked_at=clock_timestamp(),revoked_by=actor,revocation_reason='duplicate_after_profile_merge'
    where s.company_id=c and s.profile_id=source_profile and s.revoked_at is null
      and exists(select 1 from hotel_private.guest_profile_reservation_links t
        where t.company_id=c and t.profile_id=target_profile and t.property_id=s.property_id
          and t.reservation_id=s.reservation_id and t.relationship_role=s.relationship_role
          and t.revoked_at is null);
    get diagnostics duplicate_links=row_count;
    update hotel_private.guest_profile_reservation_links
      set profile_id=target_profile
    where company_id=c and profile_id=source_profile and revoked_at is null;
    get diagnostics moved_links=row_count;

    update hotel_private.guest_profile_consents
      set profile_id=target_profile
    where company_id=c and profile_id=source_profile;

    update hotel_private.guest_profiles
      set merged_into=target_profile,archived_at=clock_timestamp(),
          updated_by=actor,updated_at=clock_timestamp()
    where company_id=c and id=source_profile;

    insert into hotel_private.guest_profile_merge_events(company_id,property_id,source_profile_id,
      target_profile_id,merged_by,reason,moved_contacts,duplicate_contacts_retired,
      moved_reservation_links,duplicate_reservation_links_revoked,request_id)
    values(c,p,source_profile,target_profile,actor,reason_value,moved_contacts,
      duplicate_contacts,moved_links,duplicate_links,request_key);
    insert into hotel_private.guest_profile_audit_events(company_id,property_id,profile_id,event_kind,actor_id,request_id,details)
    values(c,p,target_profile,'profile_merged',actor,request_key,
      jsonb_build_object('sourceProfileId',source_profile,'movedContacts',moved_contacts,
        'duplicateContactsRetired',duplicate_contacts,'movedReservationLinks',moved_links,
        'duplicateReservationLinksRevoked',duplicate_links));
    result:=jsonb_build_object('status','merged','sourceProfileId',source_profile,
      'targetProfileId',target_profile,'movedContacts',moved_contacts,
      'duplicateContactsRetired',duplicate_contacts,'movedReservationLinks',moved_links,
      'duplicateReservationLinksRevoked',duplicate_links);
  elsif op='archive' then
    if (d-array['op','requestId','profileId','reason']) <> '{}'::jsonb
      or coalesce(d->>'profileId','') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'invalid_guest_crm_payload' using errcode='22023';
    end if;
    profile_key:=(d->>'profileId')::uuid;
    reason_value:=btrim(coalesce(d->>'reason',''));
    if length(reason_value) not between 8 and 300
      or not hotel_private.guest_crm_profile_visible(c,p,profile_key) then
      raise exception 'guest_profile_archive_unavailable' using errcode='22023';
    end if;
    update hotel_private.guest_profiles set archived_at=clock_timestamp(),
      updated_by=actor,updated_at=clock_timestamp()
    where company_id=c and id=profile_key and merged_into is null and archived_at is null;
    if not found then raise exception 'guest_profile_not_found' using errcode='P0002'; end if;
    insert into hotel_private.guest_profile_audit_events(company_id,property_id,profile_id,event_kind,actor_id,request_id,details)
    values(c,p,profile_key,'profile_archived',actor,request_key,jsonb_build_object('reason',reason_value));
    result:=jsonb_build_object('status','archived','profileId',profile_key);
  end if;

  insert into hotel_private.guest_crm_request_log(company_id,property_id,actor_id,
    request_id,operation,payload_hash,result)
  values(c,p,actor,request_key,op,request_hash,result);
  return result;
end
$$;

create function public.hotel_guest_crm(c uuid,p uuid,d jsonb)
returns jsonb
language sql security invoker set search_path=''
as $$ select hotel_private.guest_crm(c,p,d) $$;

create function hotel_private.reject_guest_crm_audit_mutation()
returns trigger
language plpgsql security definer set search_path=''
as $$
begin
  raise exception 'guest_crm_audit_is_append_only' using errcode='55000';
end
$$;

create trigger guest_profile_consents_append_only
before update or delete on hotel_private.guest_profile_consents
for each row execute function hotel_private.reject_guest_crm_audit_mutation();
create trigger guest_profile_merge_events_append_only
before update or delete on hotel_private.guest_profile_merge_events
for each row execute function hotel_private.reject_guest_crm_audit_mutation();
create trigger guest_profile_audit_events_append_only
before update or delete on hotel_private.guest_profile_audit_events
for each row execute function hotel_private.reject_guest_crm_audit_mutation();

revoke all on function hotel_private.can_manage_guest_crm(uuid,uuid),
  hotel_private.guest_crm_profile_visible(uuid,uuid,uuid),
  hotel_private.guest_crm(uuid,uuid,jsonb),
  hotel_private.reject_guest_crm_audit_mutation(),
  public.hotel_guest_crm(uuid,uuid,jsonb)
  from public,anon,authenticated,service_role;
grant execute on function hotel_private.guest_crm(uuid,uuid,jsonb) to authenticated;
grant execute on function public.hotel_guest_crm(uuid,uuid,jsonb) to authenticated;

comment on table hotel_private.guest_profiles is
  'Company-scoped canonical guest identity; separate from reservation contact snapshots and Auth accounts.';
comment on table hotel_private.guest_profile_reservation_links is
  'Explicit, auditable contextual roles connecting a canonical guest profile to one reservation.';
comment on table hotel_private.guest_profile_consents is
  'Append-only marketing consent decisions by contact channel; no consent is implied by a booking or account.';
comment on table hotel_private.guest_profile_merge_events is
  'Append-only audit history of canonical profile merges; source profiles are retained as merged records.';
comment on function public.hotel_guest_crm(uuid,uuid,jsonb) is
  'Authenticated, session- and tenant-scoped guest CRM operations. No automatic historical reservation identity matching.';

commit;
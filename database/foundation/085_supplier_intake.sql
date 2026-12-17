-- Property-level due diligence intake only. Verification creates no purchase or payment authority.
begin;
create table hotel_private.supplier_intake (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null, property_id uuid not null,
 request_id uuid not null, submitted_by uuid not null,
 submitted_at timestamptz not null default clock_timestamp(),
 business_name text not null check(length(business_name) between 1 and 160),
 category text not null check(length(category) between 1 and 100),
 contact text not null check(length(contact) between 1 and 200),
 status text not null default 'pending' check(status in ('pending','verified','returned')),
 review_id uuid, reviewed_by uuid, reviewed_at timestamptz, review_reason text,
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 foreign key(company_id,submitted_by) references public.hotel_memberships(company_id,user_id),
 foreign key(company_id,reviewed_by) references public.hotel_memberships(company_id,user_id),
 unique(company_id,property_id,request_id), unique(company_id,property_id,review_id),
 check(submitted_by<>reviewed_by),
 check((status='pending' and num_nonnulls(review_id,reviewed_by,reviewed_at,review_reason)=0)
    or (status<>'pending' and num_nonnulls(review_id,reviewed_by,reviewed_at,review_reason)=4
        and length(review_reason) between 1 and 500))
);
create unique index supplier_intake_active_name on hotel_private.supplier_intake(company_id,property_id,lower(business_name)) where status<>'returned';
create index supplier_intake_recent on hotel_private.supplier_intake(company_id,property_id,submitted_at desc,id);
alter table hotel_private.supplier_intake enable row level security;
revoke all on hotel_private.supplier_intake from public,anon,authenticated;

create function hotel_private.supplier_intake_action(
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
 if not hotel_private.current_session_exists() then raise exception 'scope_forbidden' using errcode='42501';end if;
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
revoke all on function hotel_private.supplier_intake_action(uuid,uuid,text,uuid,uuid,text,text,text,text) from public,anon,authenticated;
grant execute on function hotel_private.supplier_intake_action(uuid,uuid,text,uuid,uuid,text,text,text,text) to authenticated;

create function public.hotel_supplier_intake(c uuid,p uuid,op text,req uuid default null,item uuid default null,
 business text default null,category_name text default null,contact_info text default null,why text default null)
returns jsonb language sql security invoker set search_path='' as $$
 select hotel_private.supplier_intake_action(c,p,op,req,item,business,category_name,contact_info,why)
$$;
revoke all on function public.hotel_supplier_intake(uuid,uuid,text,uuid,uuid,text,text,text,text) from public,anon,authenticated;
grant execute on function public.hotel_supplier_intake(uuid,uuid,text,uuid,uuid,text,text,text,text) to authenticated;
commit;

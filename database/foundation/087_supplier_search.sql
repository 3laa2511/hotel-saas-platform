-- Paged search keeps the original catalog RPC available to older previews.
-- Zero-based windows with a deterministic tie-breaker. Match literal text, including % and _.
begin;
create index supplier_master_recent on hotel_private.supplier_master(company_id,updated_at desc,id);
create index supplier_intake_verified_queue on hotel_private.supplier_intake(company_id,reviewed_at,id) where status='verified';

create function hotel_private.supplier_page(c uuid,p uuid,term text,listing int,waiting int) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare governor boolean:=hotel_private.supplier_governor(c); hotels jsonb:='[]'; pending jsonb:='[]'; items jsonb; needle text:=lower(btrim(term));
begin
 if not hotel_private.current_session_exists() or not (governor or hotel_private.supplier_operator(c,p))
 or not exists(select 1 from public.hotel_properties where company_id=c and id=p and active)
 then raise exception 'scope_forbidden' using errcode='42501';end if;
 if term is null or length(term)>100 or term ~ '[[:cntrl:]]'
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
   where i.company_id=c and i.status='verified' and not exists(select 1 from hotel_private.supplier_master m where m.intake_id=i.id)
   and (needle='' or strpos(lower(i.business_name),needle)>0 or strpos(lower(i.category),needle)>0)
   order by i.reviewed_at,i.id limit 21 offset (waiting * 20)) v;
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
  and (needle='' or strpos(lower(m.business_name),needle)>0 or strpos(lower(m.category),needle)>0)
  order by m.updated_at desc,m.id limit 21 offset (listing * 20)) q;
 return jsonb_build_object('companyId',c,'propertyId',p,'canManage',governor,'hotels',hotels,'pending',pending - 20,'items',items - 20,
   'morePending',jsonb_array_length(pending)>20,'moreItems',jsonb_array_length(items)>20,
   'listing',listing,'waiting',waiting);
end $$;

-- Use immutable versions as the backwards cursor so new decisions cannot shift historical pages.
create function hotel_private.supplier_history(c uuid,p uuid,item uuid,before_version int) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare entries jsonb;
begin
 if not hotel_private.current_session_exists() or not hotel_private.supplier_governor(c)
 or not exists(select 1 from public.hotel_properties where company_id=c and id=p and active)
 or not exists(select 1 from hotel_private.supplier_master where company_id=c and id=item and before_version between 2 and version)
 then raise exception 'scope_forbidden' using errcode='42501';end if;
 select coalesce(jsonb_agg(to_jsonb(a) order by a.version desc),'[]') into entries from (
  select e.operation,e.version,e.reason,e.evidence,e.occurred_at,e.actor_id,e.properties,e.valid_until
  from hotel_private.supplier_master_events e where e.company_id=c and e.supplier_id=item and e.version<before_version
  order by e.version desc limit 20) a;
 return jsonb_build_object('companyId',c,'propertyId',p,'itemId',item,'history',entries);
end $$;

create function public.hotel_supplier_page(c uuid,p uuid,term text,listing int,waiting int)
returns jsonb language sql stable security invoker set search_path='' as $$select hotel_private.supplier_page(c,p,term,listing,waiting)$$;
create function public.hotel_supplier_history(c uuid,p uuid,item uuid,before_version int)
returns jsonb language sql stable security invoker set search_path='' as $$select hotel_private.supplier_history(c,p,item,before_version)$$;
revoke all on function hotel_private.supplier_page(uuid,uuid,text,int,int), hotel_private.supplier_history(uuid,uuid,uuid,int),
 public.hotel_supplier_page(uuid,uuid,text,int,int), public.hotel_supplier_history(uuid,uuid,uuid,int) from public,anon,authenticated;
grant execute on function hotel_private.supplier_page(uuid,uuid,text,int,int), hotel_private.supplier_history(uuid,uuid,uuid,int),
 public.hotel_supplier_page(uuid,uuid,text,int,int), public.hotel_supplier_history(uuid,uuid,uuid,int) to authenticated;
commit;

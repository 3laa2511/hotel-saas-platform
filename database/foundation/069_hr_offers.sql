-- Recruitment offers: independent approval, recorded candidate decision, headcount guard.
begin;
create table hotel_private.hr_offers(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,candidate_id uuid not null,request_id uuid not null,
 start_day date not null,expires_at timestamptz not null,terms text not null check(length(btrim(terms)) between 1 and 1500),
 created_by uuid not null,created_at timestamptz not null default clock_timestamp(),
 status text not null default 'pending' check(status in ('pending','approved','rejected','accepted','declined','withdrawn')),
 version int not null default 1 check(version>0),
 unique(company_id,property_id,id),unique(company_id,property_id,request_id),
 foreign key(company_id,property_id,candidate_id) references hotel_private.hr_candidates(company_id,property_id,id)
);
create unique index hr_offer_one_open on hotel_private.hr_offers(candidate_id) where status in ('pending','approved','accepted');
create table hotel_private.hr_offer_events(
 company_id uuid not null,property_id uuid not null,offer_id uuid not null,request_id uuid not null,actor_id uuid not null,
 previous_version int not null,next_version int not null,decision text not null,reason text not null check(length(btrim(reason)) between 1 and 1000),occurred_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,request_id),unique(offer_id,next_version),foreign key(company_id,property_id,offer_id) references hotel_private.hr_offers(company_id,property_id,id),check(next_version=previous_version+1)
);
alter table hotel_private.hr_offers enable row level security;
alter table hotel_private.hr_offer_events enable row level security;
revoke all on hotel_private.hr_offers,hotel_private.hr_offer_events from public,anon,authenticated;
create function hotel_private.hr_offer_create(c uuid,p uuid,item uuid,req uuid,start_on date,expiry timestamptz,details text) returns uuid language plpgsql security definer set search_path='' as $$
declare x hotel_private.hr_offers%rowtype;t text:=nullif(btrim(details),'');tz text;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or start_on is null or not isfinite(start_on) or expiry is null or not isfinite(expiry) or t is null or length(t)>1500 then raise exception 'invalid_offer' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('hr-offer:'||c::text||':'||p::text||':'||req::text,0));
 select * into x from hotel_private.hr_offers o where o.company_id=c and o.property_id=p and o.request_id=req;
 if found then
  if x.created_by<>auth.uid() or x.candidate_id<>item or x.start_day<>start_on or x.expires_at<>expiry or x.terms<>t then raise exception 'idempotency_conflict' using errcode='22023';end if;return x.id;
 end if;
 select pr.time_zone into tz from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 if expiry<=clock_timestamp() or expiry>clock_timestamp()+interval '30 days' or start_on<(expiry at time zone tz)::date or start_on>(clock_timestamp() at time zone tz)::date+180 then raise exception 'invalid_offer_dates' using errcode='22023';end if;
 perform 1 from hotel_private.hr_candidates a where a.company_id=c and a.property_id=p and a.id=item for update;
 if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
 if not exists(select 1 from hotel_private.hr_interviews j where j.candidate_id=item and j.status='completed' and j.recommendation='proceed') or exists(select 1 from hotel_private.hr_offers o where o.candidate_id=item and o.status in ('pending','approved','accepted')) then raise exception 'offer_requires_review' using errcode='22023';end if;
 insert into hotel_private.hr_offers(company_id,property_id,candidate_id,request_id,start_day,expires_at,terms,created_by) values(c,p,item,req,start_on,expiry,t,auth.uid()) returning id into x.id;
 return x.id;
end $$;
create function hotel_private.hr_offer_change(c uuid,p uuid,item uuid,req uuid,expected int,decision text,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare x hotel_private.hr_offers%rowtype;e hotel_private.hr_offer_events%rowtype;r hotel_private.hr_requisitions%rowtype;rid uuid;note text:=nullif(btrim(why),'');
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or expected is null or expected<1 or decision is null or decision not in ('approved','rejected','accepted','declined','withdrawn') or note is null or length(note)>1000 then raise exception 'invalid_offer_decision' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('hr-offer-event:'||c::text||':'||p::text||':'||req::text,0));
 select * into e from hotel_private.hr_offer_events z where z.company_id=c and z.property_id=p and z.request_id=req;
 if found then
  if e.offer_id<>item or e.actor_id<>auth.uid() or e.previous_version<>expected or e.decision<>decision or e.reason<>note then raise exception 'idempotency_conflict' using errcode='22023';end if;return item;
 end if;
 select a.requisition_id into rid from hotel_private.hr_offers o join hotel_private.hr_candidates a on a.id=o.candidate_id where o.company_id=c and o.property_id=p and o.id=item;
 if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
 select * into r from hotel_private.hr_requisitions z where z.id=rid for update;
 select * into x from hotel_private.hr_offers z where z.id=item for update;
 if x.version<>expected or not ((x.status='pending' and decision in ('approved','rejected','withdrawn')) or (x.status='approved' and decision in ('accepted','declined','withdrawn'))) then raise exception 'offer_requires_review' using errcode='22023';end if;
 if decision in ('approved','rejected') and x.created_by=auth.uid() then raise exception 'scope_forbidden' using errcode='42501';end if;
 if decision in ('approved','accepted') and x.expires_at<=clock_timestamp() then raise exception 'offer_expired' using errcode='22023';end if;
 if decision in ('approved','accepted') and (select count(*) from hotel_private.hr_offers o join hotel_private.hr_candidates a on a.id=o.candidate_id where a.requisition_id=rid and o.id<>item and (o.status='accepted' or (o.status='approved' and o.expires_at>clock_timestamp())))>=r.positions then raise exception 'headcount_exceeded' using errcode='22023';end if;
 update hotel_private.hr_offers z set status=decision,version=x.version+1 where z.id=item;
 insert into hotel_private.hr_offer_events(company_id,property_id,offer_id,request_id,actor_id,previous_version,next_version,decision,reason) values(c,p,item,req,auth.uid(),expected,expected+1,decision,note);
 return item;
end $$;
create function hotel_private.hr_offer_register(c uuid,p uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare rows jsonb;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc,x.id),'[]') into rows from (select o.id,o.candidate_id,o.start_day,o.expires_at,o.terms,o.status,o.version,o.created_at,(o.created_by<>auth.uid()) as independent from hotel_private.hr_offers o where o.company_id=c and o.property_id=p order by o.created_at desc,o.id limit 200) x;
 return jsonb_build_object('items',rows);
end $$;
revoke all on function hotel_private.hr_offer_create(uuid,uuid,uuid,uuid,date,timestamptz,text) from public,anon,authenticated;
grant execute on function hotel_private.hr_offer_create(uuid,uuid,uuid,uuid,date,timestamptz,text) to authenticated;
create function public.hotel_hr_offer_create(c uuid,p uuid,item uuid,req uuid,start_on date,expiry timestamptz,details text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.hr_offer_create(c,p,item,req,start_on,expiry,details) $$;
revoke all on function public.hotel_hr_offer_create(uuid,uuid,uuid,uuid,date,timestamptz,text) from public,anon,authenticated;
grant execute on function public.hotel_hr_offer_create(uuid,uuid,uuid,uuid,date,timestamptz,text) to authenticated;
revoke all on function hotel_private.hr_offer_change(uuid,uuid,uuid,uuid,int,text,text) from public,anon,authenticated;
grant execute on function hotel_private.hr_offer_change(uuid,uuid,uuid,uuid,int,text,text) to authenticated;
create function public.hotel_hr_offer_change(c uuid,p uuid,item uuid,req uuid,expected int,decision text,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.hr_offer_change(c,p,item,req,expected,decision,why) $$;
revoke all on function public.hotel_hr_offer_change(uuid,uuid,uuid,uuid,int,text,text) from public,anon,authenticated;
grant execute on function public.hotel_hr_offer_change(uuid,uuid,uuid,uuid,int,text,text) to authenticated;
revoke all on function hotel_private.hr_offer_register(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.hr_offer_register(uuid,uuid) to authenticated;
create function public.hotel_hr_offer_register(c uuid,p uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.hr_offer_register(c,p) $$;
revoke all on function public.hotel_hr_offer_register(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_hr_offer_register(uuid,uuid) to authenticated;
commit;

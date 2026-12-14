-- Live HR document metadata only. No file bytes, public URLs or identity numbers.
begin;
create table hotel_private.hr_document_records(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,worker_id uuid not null,request_id uuid not null,
 title text not null check(length(btrim(title)) between 1 and 160),category text not null check(category in ('contract','training','policy','other')),
 issued_day date not null,expiry_day date check(expiry_day is null or expiry_day>=issued_day),
 shared boolean not null default false,legal_hold boolean not null default false,archived boolean not null default false,version int not null default 1 check(version>0),
 created_by uuid not null,created_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,id),unique(company_id,property_id,request_id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),foreign key(company_id,worker_id) references public.hotel_memberships(company_id,user_id),
 check(not (legal_hold and archived)),check(created_by<>worker_id)
);
create table hotel_private.hr_document_events(
 company_id uuid not null,property_id uuid not null,document_id uuid not null,request_id uuid not null,actor_id uuid not null,
 previous_version int not null,next_version int not null,action text not null,reason text not null check(length(btrim(reason)) between 1 and 500),
 occurred_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,request_id),unique(document_id,next_version),
 foreign key(company_id,property_id,document_id) references hotel_private.hr_document_records(company_id,property_id,id),check(next_version=previous_version+1)
);
alter table hotel_private.hr_document_records enable row level security;
alter table hotel_private.hr_document_events enable row level security;
revoke all on hotel_private.hr_document_records,hotel_private.hr_document_events from public,anon,authenticated;
create function hotel_private.hr_document_create(c uuid,p uuid,w uuid,req uuid,heading text,k text,issued date,expiry date) returns uuid language plpgsql security definer set search_path='' as $$
declare x hotel_private.hr_document_records%rowtype;t text:=nullif(btrim(heading),'');
begin
 if not hotel_private.workforce_manager(c,p) or w=auth.uid() then raise exception 'scope_forbidden' using errcode='42501';end if;
 if w is null or req is null or t is null or length(t)>160 or k is null or k not in ('contract','training','policy','other') or issued is null or not isfinite(issued) or (expiry is not null and (not isfinite(expiry) or expiry<issued)) then raise exception 'invalid_document' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('hr-doc-create:'||c::text||':'||p::text||':'||req::text,0));
 select * into x from hotel_private.hr_document_records r where r.company_id=c and r.property_id=p and r.request_id=req;
 if found then
  if x.worker_id<>w or x.created_by<>auth.uid() or x.title<>t or x.category<>k or x.issued_day<>issued or x.expiry_day is distinct from expiry then raise exception 'idempotency_conflict' using errcode='22023';end if;return x.id;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 if not hotel_private.workforce_eligible(c,p,w) then raise exception 'scope_forbidden' using errcode='42501';end if;
 insert into hotel_private.hr_document_records(company_id,property_id,worker_id,request_id,title,category,issued_day,expiry_day,created_by) values(c,p,w,req,t,k,issued,expiry,auth.uid()) returning id into x.id;
 return x.id;
end $$;
create function hotel_private.hr_document_change(c uuid,p uuid,item uuid,req uuid,expected int,op text,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare x hotel_private.hr_document_records%rowtype;e hotel_private.hr_document_events%rowtype;note text:=nullif(btrim(why),'');
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or expected is null or expected<1 or op is null or op not in ('share','unshare','hold','releaseHold','archive') or note is null or length(note)>500 then raise exception 'invalid_document_action' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('hr-doc-event:'||c::text||':'||p::text||':'||req::text,0));
 select * into x from hotel_private.hr_document_records r where r.company_id=c and r.property_id=p and r.id=item for update;
 if not found or x.worker_id=auth.uid() then raise exception 'scope_forbidden' using errcode='42501';end if;
 select * into e from hotel_private.hr_document_events r where r.company_id=c and r.property_id=p and r.request_id=req;
 if found then
  if e.document_id<>item or e.actor_id<>auth.uid() or e.previous_version<>expected or e.action<>op or e.reason<>note then raise exception 'idempotency_conflict' using errcode='22023';end if;return item;
 end if;
 if x.version<>expected or x.archived or not ((op='share' and not x.shared) or (op='unshare' and x.shared) or (op='hold' and not x.legal_hold) or (op='releaseHold' and x.legal_hold) or (op='archive' and not x.legal_hold)) then raise exception 'document_requires_review' using errcode='22023';end if;
 update hotel_private.hr_document_records r set shared=case when op='share' then true when op in ('unshare','archive') then false else r.shared end,legal_hold=case when op='hold' then true when op='releaseHold' then false else r.legal_hold end,archived=op='archive',version=x.version+1 where r.id=item;
 insert into hotel_private.hr_document_events(company_id,property_id,document_id,request_id,actor_id,previous_version,next_version,action,reason) values(c,p,item,req,auth.uid(),expected,expected+1,op,note);
 return item;
end $$;
create function hotel_private.hr_document_register(c uuid,p uuid,self_only boolean) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare manager boolean:=self_only is false and hotel_private.workforce_manager(c,p);items jsonb;total bigint;today date;
begin
 if not hotel_private.current_session_exists() or (not manager and (self_only is distinct from true or not hotel_private.workforce_eligible(c,p,auth.uid()))) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select (clock_timestamp() at time zone pr.time_zone)::date into today from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 with selected as (select r.id,r.worker_id,l.display_name,r.title,r.category,r.issued_day,r.expiry_day,r.shared,(manager and r.legal_hold) as legal_hold,r.archived,r.version,r.created_at,case when r.archived then 'archived' when r.expiry_day<today then 'expired' else 'current' end as status from hotel_private.hr_document_records r left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=r.worker_id where r.company_id=c and r.property_id=p and (manager or (r.worker_id=auth.uid() and r.shared and not r.archived)))
 select (select coalesce(jsonb_agg(to_jsonb(x) order by x.created_at desc,x.id),'[]') from (select * from selected order by created_at desc,id limit 200) x),count(*) into items,total from selected;
 return jsonb_build_object('managerView',manager,'items',items,'count',total);
end $$;
revoke all on function hotel_private.hr_document_create(uuid,uuid,uuid,uuid,text,text,date,date) from public,anon,authenticated;
grant execute on function hotel_private.hr_document_create(uuid,uuid,uuid,uuid,text,text,date,date) to authenticated;
create function public.hotel_hr_document_create(c uuid,p uuid,w uuid,req uuid,heading text,k text,issued date,expiry date) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.hr_document_create(c,p,w,req,heading,k,issued,expiry) $$;
revoke all on function public.hotel_hr_document_create(uuid,uuid,uuid,uuid,text,text,date,date) from public,anon,authenticated;
grant execute on function public.hotel_hr_document_create(uuid,uuid,uuid,uuid,text,text,date,date) to authenticated;
revoke all on function hotel_private.hr_document_change(uuid,uuid,uuid,uuid,int,text,text) from public,anon,authenticated;
grant execute on function hotel_private.hr_document_change(uuid,uuid,uuid,uuid,int,text,text) to authenticated;
create function public.hotel_hr_document_change(c uuid,p uuid,item uuid,req uuid,expected int,op text,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.hr_document_change(c,p,item,req,expected,op,why) $$;
revoke all on function public.hotel_hr_document_change(uuid,uuid,uuid,uuid,int,text,text) from public,anon,authenticated;
grant execute on function public.hotel_hr_document_change(uuid,uuid,uuid,uuid,int,text,text) to authenticated;
revoke all on function hotel_private.hr_document_register(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function hotel_private.hr_document_register(uuid,uuid,boolean) to authenticated;
create function public.hotel_hr_document_register(c uuid,p uuid,self_only boolean) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.hr_document_register(c,p,self_only) $$;
revoke all on function public.hotel_hr_document_register(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.hotel_hr_document_register(uuid,uuid,boolean) to authenticated;
commit;

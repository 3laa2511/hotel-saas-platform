-- HR job title history: descriptive employment records, never authorization.
begin;
create table hotel_private.workforce_job_title_events(
 company_id uuid not null,property_id uuid not null,worker_id uuid not null,version integer not null check(version>0),
 request_id uuid not null,actor_id uuid not null,title text not null check(length(btrim(title)) between 1 and 120),
 kind text not null check(kind in ('initial','titleChange','promotion')),reason text not null check(length(btrim(reason)) between 1 and 500),
 occurred_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,worker_id,version),unique(company_id,property_id,request_id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 foreign key(company_id,worker_id) references public.hotel_memberships(company_id,user_id),
 check(actor_id<>worker_id),check((version=1)=(kind='initial'))
);
alter table hotel_private.workforce_job_title_events enable row level security;
revoke all on hotel_private.workforce_job_title_events from public,anon,authenticated;

create function hotel_private.workforce_job_profile(c uuid,p uuid,w uuid,self_only boolean) returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare target uuid; manager boolean; items jsonb; latest integer;
begin
 if not hotel_private.current_session_exists() then raise exception 'scope_forbidden' using errcode='42501';end if;
 manager:=self_only is false and hotel_private.workforce_manager(c,p);
 if self_only is true and w is null then
  target:=auth.uid();
  if not hotel_private.workforce_eligible(c,p,target) then raise exception 'scope_forbidden' using errcode='42501';end if;
 elsif manager and w is not null then
  target:=w;
  if not hotel_private.workforce_eligible(c,p,target) and not exists(select 1 from hotel_private.workforce_job_title_events e where e.company_id=c and e.property_id=p and e.worker_id=target) then raise exception 'scope_forbidden' using errcode='42501';end if;
 else raise exception 'scope_forbidden' using errcode='42501';end if;
 select coalesce(max(e.version),0) into latest from hotel_private.workforce_job_title_events e where e.company_id=c and e.property_id=p and e.worker_id=target;
 select coalesce(jsonb_agg(to_jsonb(x) order by x.version desc),'[]'::jsonb) into items from (
  select e.version,e.title,e.kind,e.occurred_at,case when manager then e.reason else null end as reason,case when manager then e.actor_id else null end as actor_id
  from hotel_private.workforce_job_title_events e where e.company_id=c and e.property_id=p and e.worker_id=target order by e.version desc limit 100
 ) x;
 return jsonb_build_object('workerId',target,'managerView',manager,'version',latest,'canEdit',manager and target<>auth.uid() and hotel_private.workforce_eligible(c,p,target),'items',items);
end $$;

create function hotel_private.record_workforce_job_title(c uuid,p uuid,w uuid,req uuid,expected integer,new_title text,k text,why text) returns uuid
language plpgsql security definer set search_path='' as $$
declare prior hotel_private.workforce_job_title_events%rowtype;last_version integer;last_title text;clean text:=nullif(btrim(new_title),'');note text:=nullif(btrim(why),'');
begin
 if not hotel_private.workforce_manager(c,p) or w=auth.uid() then raise exception 'scope_forbidden' using errcode='42501';end if;
 if w is null or req is null or expected is null or expected<0 or expected>=2147483647 or clean is null or length(clean)>120 or note is null or length(note)>500 or k is null or k not in ('initial','titleChange','promotion') or ((expected=0)<>(k='initial')) then raise exception 'invalid_job_title' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-job-title-request:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.workforce_job_title_events e where e.company_id=c and e.property_id=p and e.request_id=req;
 if found then
  if prior.worker_id<>w or prior.actor_id<>auth.uid() or prior.version<>expected+1 or prior.title<>clean or prior.kind<>k or prior.reason<>note then raise exception 'idempotency_conflict' using errcode='22023';end if;return w;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 if not hotel_private.workforce_eligible(c,p,w) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select e.version,e.title into last_version,last_title from hotel_private.workforce_job_title_events e where e.company_id=c and e.property_id=p and e.worker_id=w order by e.version desc limit 1;
 if coalesce(last_version,0)<>expected or last_title is not distinct from clean then raise exception 'job_title_requires_review' using errcode='22023';end if;
 insert into hotel_private.workforce_job_title_events(company_id,property_id,worker_id,version,request_id,actor_id,title,kind,reason) values(c,p,w,expected+1,req,auth.uid(),clean,k,note);
 return w;
end $$;
revoke all on function hotel_private.workforce_job_profile(uuid,uuid,uuid,boolean),hotel_private.record_workforce_job_title(uuid,uuid,uuid,uuid,integer,text,text,text) from public,anon,authenticated;
grant execute on function hotel_private.workforce_job_profile(uuid,uuid,uuid,boolean),hotel_private.record_workforce_job_title(uuid,uuid,uuid,uuid,integer,text,text,text) to authenticated;
create function public.hotel_workforce_job_profile(c uuid,p uuid,w uuid,self_only boolean) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.workforce_job_profile(c,p,w,self_only) $$;
create function public.hotel_record_workforce_job_title(c uuid,p uuid,w uuid,req uuid,expected integer,new_title text,k text,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.record_workforce_job_title(c,p,w,req,expected,new_title,k,why) $$;
revoke all on function public.hotel_workforce_job_profile(uuid,uuid,uuid,boolean),public.hotel_record_workforce_job_title(uuid,uuid,uuid,uuid,integer,text,text,text) from public,anon,authenticated;
grant execute on function public.hotel_workforce_job_profile(uuid,uuid,uuid,boolean),public.hotel_record_workforce_job_title(uuid,uuid,uuid,uuid,integer,text,text,text) to authenticated;
commit;

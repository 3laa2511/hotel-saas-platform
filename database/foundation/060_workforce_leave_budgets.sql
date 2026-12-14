-- B1.5k: explicitly configured annual leave budgets (minutes, not statutory/payroll entitlements).
begin;
create table hotel_private.workforce_leave_budgets(
 company_id uuid not null,property_id uuid not null,worker_id uuid not null,year int not null check(year between 2000 and 2100),
 allowance_minutes int not null check(allowance_minutes between 0 and 527040),version bigint not null check(version>0),
 primary key(company_id,property_id,worker_id,year),foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 foreign key(company_id,worker_id) references public.hotel_memberships(company_id,user_id)
);
create table hotel_private.workforce_leave_budget_events(
 company_id uuid not null,property_id uuid not null,worker_id uuid not null,year int not null,request_id uuid not null,actor_id uuid not null,
 previous_version bigint not null,next_version bigint not null,old_minutes int,new_minutes int not null,reason text not null check(length(btrim(reason)) between 1 and 500),
 occurred_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,request_id),unique(company_id,property_id,worker_id,year,next_version),
 foreign key(company_id,property_id,worker_id,year) references hotel_private.workforce_leave_budgets(company_id,property_id,worker_id,year),
 check(actor_id<>worker_id and next_version=previous_version+1)
);
alter table hotel_private.workforce_leave_budgets enable row level security;
alter table hotel_private.workforce_leave_budget_events enable row level security;
revoke all on hotel_private.workforce_leave_budgets,hotel_private.workforce_leave_budget_events from public,anon,authenticated;
create function hotel_private.leave_used_minutes(c uuid,p uuid,w uuid,y int,excluded uuid default null) returns bigint language sql stable security definer set search_path='' as $$
 with bounds as (select make_date(y,1,1)::timestamp at time zone pr.time_zone as lo,make_date(y+1,1,1)::timestamp at time zone pr.time_zone as hi from public.hotel_properties pr where pr.company_id=c and pr.id=p)
 select coalesce(sum(ceil(extract(epoch from (least(x.ends_at,b.hi)-greatest(x.starts_at,b.lo)))/60)),0)::bigint
 from hotel_private.workforce_time_off x cross join bounds b where x.company_id=c and x.property_id=p and x.worker_id=w and x.kind='leave' and x.status='approved' and x.id is distinct from excluded and x.starts_at<b.hi and x.ends_at>b.lo
$$;
create function hotel_private.set_workforce_leave_budget(c uuid,p uuid,w uuid,y int,minutes int,expected_version bigint,req uuid,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare r hotel_private.workforce_leave_budgets%rowtype;e hotel_private.workforce_leave_budget_events%rowtype;clean text:=nullif(btrim(why),'');prior bigint;
begin
 if not hotel_private.workforce_manager(c,p) or w=auth.uid() then raise exception 'scope_forbidden' using errcode='42501';end if;
 if w is null or req is null or y is null or y not between 2000 and 2100 or minutes is null or minutes not between 0 and 527040 or expected_version is null or expected_version<0 or clean is null or length(clean)>500 then raise exception 'invalid_leave_budget' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('leave-budget-request:'||c::text||':'||p::text||':'||req::text,0));
 select * into e from hotel_private.workforce_leave_budget_events x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if e.worker_id<>w or e.year<>y or e.actor_id<>auth.uid() or e.previous_version<>expected_version or e.new_minutes<>minutes or e.reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;return w;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||w::text,0));
 select * into r from hotel_private.workforce_leave_budgets x where x.company_id=c and x.property_id=p and x.worker_id=w and x.year=y for update;
 prior:=coalesce(r.version,0);
 if not hotel_private.workforce_eligible(c,p,w) or prior<>expected_version or minutes<hotel_private.leave_used_minutes(c,p,w,y) then raise exception 'leave_budget_requires_review' using errcode='22023';end if;
 insert into hotel_private.workforce_leave_budgets(company_id,property_id,worker_id,year,allowance_minutes,version) values(c,p,w,y,minutes,prior+1)
 on conflict(company_id,property_id,worker_id,year) do update set allowance_minutes=excluded.allowance_minutes,version=excluded.version;
 insert into hotel_private.workforce_leave_budget_events(company_id,property_id,worker_id,year,request_id,actor_id,previous_version,next_version,old_minutes,new_minutes,reason) values(c,p,w,y,req,auth.uid(),prior,prior+1,r.allowance_minutes,minutes,clean);
 return w;
end $$;
create function hotel_private.guard_workforce_leave_budget() returns trigger language plpgsql security definer set search_path='' as $$
declare tz text;y int;first_year int;last_year int;allowance int;new_minutes bigint;lo timestamptz;hi timestamptz;
begin
 if new.kind<>'leave' or new.status<>'approved' then return new;end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-worker:'||new.worker_id::text,0));
 select pr.time_zone into tz from public.hotel_properties pr where pr.company_id=new.company_id and pr.id=new.property_id;
 first_year:=extract(year from new.starts_at at time zone tz)::int;last_year:=extract(year from (new.ends_at-interval '1 microsecond') at time zone tz)::int;
 for y in first_year..last_year loop
  select b.allowance_minutes into allowance from hotel_private.workforce_leave_budgets b where b.company_id=new.company_id and b.property_id=new.property_id and b.worker_id=new.worker_id and b.year=y;
  if found then
   lo:=make_date(y,1,1)::timestamp at time zone tz;hi:=make_date(y+1,1,1)::timestamp at time zone tz;
   new_minutes:=ceil(extract(epoch from (least(new.ends_at,hi)-greatest(new.starts_at,lo)))/60)::bigint;
   if hotel_private.leave_used_minutes(new.company_id,new.property_id,new.worker_id,y,new.id)+new_minutes>allowance then raise exception 'leave_budget_exceeded' using errcode='22023';end if;
  end if;
 end loop;
 return new;
end $$;
revoke all on function hotel_private.leave_used_minutes(uuid,uuid,uuid,int,uuid),hotel_private.guard_workforce_leave_budget() from public,anon,authenticated;
create trigger guard_workforce_leave_budget before insert or update of status on hotel_private.workforce_time_off for each row execute function hotel_private.guard_workforce_leave_budget();
create function hotel_private.workforce_leave_balance(c uuid,p uuid,y int,self_only boolean) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare manager boolean:=self_only is false and hotel_private.workforce_manager(c,p);items jsonb;total bigint;
begin
 if not hotel_private.current_session_exists() or (not manager and (self_only is distinct from true or not hotel_private.workforce_eligible(c,p,auth.uid()))) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if y is null or y not between 2000 and 2100 then raise exception 'invalid_leave_year' using errcode='22023';end if;
 with selected as (select m.user_id as worker_id,l.display_name,b.allowance_minutes,coalesce(b.version,0) as version,hotel_private.leave_used_minutes(c,p,m.user_id,y) as used_minutes
 from public.hotel_memberships m left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=m.user_id
 left join hotel_private.workforce_leave_budgets b on b.company_id=c and b.property_id=p and b.worker_id=m.user_id and b.year=y
 where m.company_id=c and (manager or m.user_id=auth.uid()) and hotel_private.workforce_eligible(c,p,m.user_id)),
 rows as (select *,case when allowance_minutes is null then null else allowance_minutes-used_minutes end as remaining_minutes from selected)
 select (select coalesce(jsonb_agg(to_jsonb(x) order by x.worker_id),'[]') from (select * from rows order by worker_id limit 200) x),count(*) into items,total from rows;
 return jsonb_build_object('managerView',manager,'year',y,'count',total,'items',items);
end $$;
revoke all on function hotel_private.set_workforce_leave_budget(uuid,uuid,uuid,int,int,bigint,uuid,text) from public,anon,authenticated;
grant execute on function hotel_private.set_workforce_leave_budget(uuid,uuid,uuid,int,int,bigint,uuid,text) to authenticated;
create function public.hotel_set_workforce_leave_budget(c uuid,p uuid,w uuid,y int,minutes int,expected_version bigint,req uuid,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.set_workforce_leave_budget(c,p,w,y,minutes,expected_version,req,why) $$;
revoke all on function public.hotel_set_workforce_leave_budget(uuid,uuid,uuid,int,int,bigint,uuid,text) from public,anon,authenticated;
grant execute on function public.hotel_set_workforce_leave_budget(uuid,uuid,uuid,int,int,bigint,uuid,text) to authenticated;
revoke all on function hotel_private.workforce_leave_balance(uuid,uuid,int,boolean) from public,anon,authenticated;
grant execute on function hotel_private.workforce_leave_balance(uuid,uuid,int,boolean) to authenticated;
create function public.hotel_workforce_leave_balance(c uuid,p uuid,y int,self_only boolean) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.workforce_leave_balance(c,p,y,self_only) $$;
revoke all on function public.hotel_workforce_leave_balance(uuid,uuid,int,boolean) from public,anon,authenticated;
grant execute on function public.hotel_workforce_leave_balance(uuid,uuid,int,boolean) to authenticated;
commit;

-- B1.5m: actual eligible staff register and audited display-name updates.
begin;
create table hotel_private.workforce_staff_label_events(
 company_id uuid not null,property_id uuid not null,worker_id uuid not null,request_id uuid not null,actor_id uuid not null,
 old_name text,new_name text not null check(length(btrim(new_name)) between 1 and 160),reason text not null check(length(btrim(reason)) between 1 and 500),
 occurred_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,request_id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 foreign key(company_id,worker_id) references public.hotel_memberships(company_id,user_id)
);
alter table hotel_private.workforce_staff_label_events enable row level security;
revoke all on hotel_private.workforce_staff_label_events from public,anon,authenticated;
create function hotel_private.workforce_staff_register(c uuid,p uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare items jsonb;total bigint;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 with selected as (
 select m.user_id,l.display_name,coalesce((select jsonb_agg(distinct g.role order by g.role) from (
 select x.role from public.hotel_property_grants x where x.company_id=c and x.property_id=p and x.user_id=m.user_id and x.revoked_at is null and x.starts_at<=now() and (x.ends_at is null or x.ends_at>now())
 union select x.role from public.hotel_department_grants x join public.hotel_departments d on d.company_id=x.company_id and d.property_id=x.property_id and d.id=x.department_id and d.active where x.company_id=c and x.property_id=p and x.user_id=m.user_id and public.hotel_department_role_matches(d.code,x.role) and x.revoked_at is null and x.starts_at<=now() and (x.ends_at is null or x.ends_at>now())
 union select x.role from public.hotel_limited_grants x where x.company_id=c and x.property_id=p and x.user_id=m.user_id and x.subject_id=m.user_id and x.role in ('employee','maintenance') and x.revoked_at is null and x.starts_at<=now() and (x.ends_at is null or x.ends_at>now())
 ) g),'[]'::jsonb) as roles
 from public.hotel_memberships m left join hotel_private.operational_staff_labels l on l.company_id=c and l.property_id=p and l.user_id=m.user_id where m.company_id=c and hotel_private.workforce_eligible(c,p,m.user_id))
 select (select coalesce(jsonb_agg(to_jsonb(y) order by y.display_name nulls last,y.user_id),'[]') from (select * from selected order by display_name nulls last,user_id limit 200) y),count(*) into items,total from selected;
 return jsonb_build_object('items',items,'count',total);
end $$;
create function hotel_private.set_workforce_staff_label(c uuid,p uuid,w uuid,req uuid,expected_name text,new_name text,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare prior text;r hotel_private.workforce_staff_label_events%rowtype;clean text:=nullif(btrim(new_name),'');note text:=nullif(btrim(why),'');
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if w is null or req is null or clean is null or length(clean)>160 or length(expected_name)>160 or note is null or length(note)>500 then raise exception 'invalid_staff_label' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-label-request:'||c::text||':'||p::text||':'||req::text,0));
 select * into r from hotel_private.workforce_staff_label_events x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if r.worker_id<>w or r.actor_id<>auth.uid() or r.old_name is distinct from expected_name or r.new_name<>clean or r.reason<>note then raise exception 'idempotency_conflict' using errcode='22023';end if;return w;
 end if;
 perform pg_advisory_xact_lock(hashtextextended('operational-label:'||c::text||':'||p::text||':'||w::text,0));
 if not hotel_private.workforce_eligible(c,p,w) then raise exception 'scope_forbidden' using errcode='42501';end if;
 select x.display_name into prior from hotel_private.operational_staff_labels x where x.company_id=c and x.property_id=p and x.user_id=w for update;
 if prior is distinct from expected_name or prior is not distinct from clean then raise exception 'staff_label_requires_review' using errcode='22023';end if;
 insert into hotel_private.operational_staff_labels(company_id,property_id,user_id,display_name,registered_by) values(c,p,w,clean,auth.uid())
 on conflict(company_id,property_id,user_id) do update set display_name=excluded.display_name,registered_by=excluded.registered_by,registered_at=clock_timestamp();
 insert into hotel_private.workforce_staff_label_events(company_id,property_id,worker_id,request_id,actor_id,old_name,new_name,reason) values(c,p,w,req,auth.uid(),prior,clean,note);
 return w;
end $$;
revoke all on function hotel_private.workforce_staff_register(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.workforce_staff_register(uuid,uuid) to authenticated;
create function public.hotel_workforce_staff_register(c uuid,p uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.workforce_staff_register(c,p) $$;
revoke all on function public.hotel_workforce_staff_register(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_workforce_staff_register(uuid,uuid) to authenticated;
revoke all on function hotel_private.set_workforce_staff_label(uuid,uuid,uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function hotel_private.set_workforce_staff_label(uuid,uuid,uuid,uuid,text,text,text) to authenticated;
create function public.hotel_set_workforce_staff_label(c uuid,p uuid,w uuid,req uuid,expected_name text,new_name text,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.set_workforce_staff_label(c,p,w,req,expected_name,new_name,why) $$;
revoke all on function public.hotel_set_workforce_staff_label(uuid,uuid,uuid,uuid,text,text,text) from public,anon,authenticated;
grant execute on function public.hotel_set_workforce_staff_label(uuid,uuid,uuid,uuid,text,text,text) to authenticated;
commit;

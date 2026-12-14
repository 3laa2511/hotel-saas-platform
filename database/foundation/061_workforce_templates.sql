-- Reusable immutable property-scoped shift templates.
begin;
create table hotel_private.workforce_shift_templates(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,request_id uuid not null,created_by uuid not null,
 name text not null check(length(btrim(name)) between 1 and 100),start_minute int not null check(start_minute between 0 and 1439),
 duration_minutes int not null check(duration_minutes between 1 and 1440),created_at timestamptz not null default clock_timestamp(),
 unique(company_id,property_id,request_id),foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
create unique index workforce_template_name on hotel_private.workforce_shift_templates(company_id,property_id,lower(name));
alter table hotel_private.workforce_shift_templates enable row level security;
revoke all on hotel_private.workforce_shift_templates from public,anon,authenticated;
create function hotel_private.create_workforce_template(c uuid,p uuid,req uuid,heading text,start_minute int,duration_minutes int) returns uuid language plpgsql security definer set search_path='' as $$
declare r hotel_private.workforce_shift_templates%rowtype;clean text:=nullif(btrim(heading),'');
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if req is null or clean is null or length(clean)>100 or start_minute is null or start_minute not between 0 and 1439 or duration_minutes is null or duration_minutes not between 1 and 1440 then raise exception 'invalid_template' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-template:'||c::text||':'||p::text,0));
 select * into r from hotel_private.workforce_shift_templates x where x.company_id=c and x.property_id=p and x.request_id=req;
 if found then
  if r.created_by<>auth.uid() or r.name<>clean or r.start_minute<>create_workforce_template.start_minute or r.duration_minutes<>create_workforce_template.duration_minutes then raise exception 'idempotency_conflict' using errcode='22023';end if;return r.id;
 end if;
 if exists(select 1 from hotel_private.workforce_shift_templates x where x.company_id=c and x.property_id=p and lower(x.name)=lower(clean)) then raise exception 'duplicate_template' using errcode='22023';end if;
 insert into hotel_private.workforce_shift_templates(company_id,property_id,request_id,created_by,name,start_minute,duration_minutes) values(c,p,req,auth.uid(),clean,start_minute,duration_minutes) returning id into r.id;
 return r.id;
end $$;
create function hotel_private.workforce_template_register(c uuid,p uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare items jsonb;total bigint;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 with selected as (select x.id,x.name,x.start_minute,x.duration_minutes,x.created_by,x.created_at from hotel_private.workforce_shift_templates x where x.company_id=c and x.property_id=p)
 select (select coalesce(jsonb_agg(to_jsonb(y) order by y.name,y.id),'[]') from (select * from selected order by name,id limit 200) y),count(*) into items,total from selected;
 return jsonb_build_object('items',items,'count',total);
end $$;
revoke all on function hotel_private.create_workforce_template(uuid,uuid,uuid,text,int,int) from public,anon,authenticated;
grant execute on function hotel_private.create_workforce_template(uuid,uuid,uuid,text,int,int) to authenticated;
create function public.hotel_create_workforce_template(c uuid,p uuid,req uuid,heading text,start_minute int,duration_minutes int) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.create_workforce_template(c,p,req,heading,start_minute,duration_minutes) $$;
revoke all on function public.hotel_create_workforce_template(uuid,uuid,uuid,text,int,int) from public,anon,authenticated;
grant execute on function public.hotel_create_workforce_template(uuid,uuid,uuid,text,int,int) to authenticated;
revoke all on function hotel_private.workforce_template_register(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.workforce_template_register(uuid,uuid) to authenticated;
create function public.hotel_workforce_template_register(c uuid,p uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.workforce_template_register(c,p) $$;
revoke all on function public.hotel_workforce_template_register(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_workforce_template_register(uuid,uuid) to authenticated;
commit;

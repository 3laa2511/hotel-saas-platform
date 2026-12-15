-- Retire obsolete templates without changing published shifts.
begin;
alter table hotel_private.workforce_shift_templates
 add column archived_at timestamptz,add column archived_by uuid,add column archive_reason text,add column archive_request uuid,
 add constraint workforce_template_archive_request unique(company_id,property_id,archive_request),
 add constraint workforce_template_archive_evidence check(
 (archived_at is null and archived_by is null and archive_reason is null and archive_request is null)
 or (archived_at is not null and archived_by is not null and archive_reason is not null and length(btrim(archive_reason)) between 1 and 500 and archive_request is not null));
create function hotel_private.archive_workforce_template(c uuid,p uuid,item uuid,req uuid,why text) returns uuid language plpgsql security definer set search_path='' as $$
declare r hotel_private.workforce_shift_templates%rowtype;clean text:=nullif(btrim(why),'');
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 if item is null or req is null or clean is null or length(clean)>500 then raise exception 'invalid_archive' using errcode='22023';end if;
 perform pg_advisory_xact_lock(hashtextextended('workforce-template:'||c::text||':'||p::text,0));
 select * into r from hotel_private.workforce_shift_templates x where x.company_id=c and x.property_id=p and x.archive_request=req;
 if found then
  if r.id<>item or r.archived_by<>auth.uid() or r.archive_reason<>clean then raise exception 'idempotency_conflict' using errcode='22023';end if;return item;
 end if;
 select * into r from hotel_private.workforce_shift_templates x where x.company_id=c and x.property_id=p and x.id=item for update;
 if not found then raise exception 'scope_forbidden' using errcode='42501';end if;
 if r.archived_at is not null then raise exception 'template_already_archived' using errcode='22023';end if;
 update hotel_private.workforce_shift_templates set archived_at=clock_timestamp(),archived_by=auth.uid(),archive_reason=clean,archive_request=req where id=item;
 return item;
end $$;
revoke all on function hotel_private.archive_workforce_template(uuid,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function hotel_private.archive_workforce_template(uuid,uuid,uuid,uuid,text) to authenticated;
create function public.hotel_archive_workforce_template(c uuid,p uuid,item uuid,req uuid,why text) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.archive_workforce_template(c,p,item,req,why) $$;
revoke all on function public.hotel_archive_workforce_template(uuid,uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.hotel_archive_workforce_template(uuid,uuid,uuid,uuid,text) to authenticated;
create or replace function hotel_private.workforce_template_register(c uuid,p uuid) returns jsonb language plpgsql stable security definer set search_path='' as $$
declare items jsonb;total bigint;
begin
 if not hotel_private.workforce_manager(c,p) then raise exception 'scope_forbidden' using errcode='42501';end if;
 with selected as (select x.id,x.name,x.start_minute,x.duration_minutes,x.created_by,x.created_at,x.archived_at,x.archived_by,x.archive_reason from hotel_private.workforce_shift_templates x where x.company_id=c and x.property_id=p)
 select (select coalesce(jsonb_agg(to_jsonb(y) order by (y.archived_at is not null),y.name,y.id),'[]') from (select * from selected order by (archived_at is not null),name,id limit 200) y),count(*) into items,total from selected;
 return jsonb_build_object('items',items,'count',total);
end $$;
commit;

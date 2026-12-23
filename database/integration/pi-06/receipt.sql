-- PI-06 integration candidate; deliberately outside foundation migration sequence.
-- Install only after PI-04/05/07 adapters are reviewed and installed in disposable DB.
begin;
do $$ begin
 if to_regprocedure('hotel_private.pi06_lock_order_line(uuid,uuid,uuid,uuid)') is null
 or to_regprocedure('hotel_private.pi06_validate_destination(uuid,uuid,uuid,uuid,text,date)') is null
 or to_regprocedure('hotel_private.pi06_post_stock(uuid,uuid,uuid,uuid,uuid,uuid,numeric,text,date)') is null
 then raise exception 'pi06_dependencies_missing'; end if;
end $$;
create table hotel_private.pi06_commands (
 company_id uuid not null, property_id uuid not null, request_id uuid not null,
 actor_id uuid not null, payload jsonb not null, created_at timestamptz not null default now(),
 primary key(company_id,property_id,request_id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 foreign key(company_id,actor_id) references public.hotel_memberships(company_id,user_id)
);
create table hotel_private.pi06_events (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null, property_id uuid not null, request_id uuid not null,
 order_id uuid not null, line_id uuid not null, item_id uuid not null, unit_id uuid not null,
 location_id uuid not null, batch text, expiry date,
 kind text not null check(kind in ('receipt','return_accepted','return_rejected')),
 source_id uuid, delivered numeric(18,3) not null default 0,
 accepted numeric(18,3) not null default 0, rejected numeric(18,3) not null default 0,
 returned numeric(18,3) not null default 0,
 reason text not null check(length(btrim(reason)) between 1 and 500),
 created_at timestamptz not null default now(),
 unique(company_id,property_id,order_id,line_id,id),
 unique(company_id,property_id,request_id,line_id),
 foreign key(company_id,property_id,request_id) references hotel_private.pi06_commands,
 foreign key(company_id,property_id,order_id,line_id,source_id)
 references hotel_private.pi06_events(company_id,property_id,order_id,line_id,id),
 check(delivered>=0 and accepted>=0 and rejected>=0 and returned>=0),
 check((kind='receipt' and source_id is null and delivered>0 and delivered=accepted+rejected and returned=0)
 or (kind<>'receipt' and source_id is not null and delivered=0 and accepted=0 and rejected=0 and returned>0))
);
create index pi06_order_line on hotel_private.pi06_events(company_id,property_id,order_id,line_id,created_at,id);
create index pi06_return_source on hotel_private.pi06_events(source_id,kind);
alter table hotel_private.pi06_commands enable row level security;
alter table hotel_private.pi06_events enable row level security;
revoke all on hotel_private.pi06_commands,hotel_private.pi06_events from public,anon,authenticated;

create function hotel_private.pi06_scope(c uuid,p uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not hotel_private.current_session_exists() or not hotel_private.supplier_operator(c,p)
 then raise exception 'scope_forbidden' using errcode='42501'; end if;
end $$;
create function hotel_private.pi06_quantity(v jsonb) returns numeric
language plpgsql immutable set search_path='' as $$
begin
 if v is null or jsonb_typeof(v)<>'string' or (v#>>'{}') !~ '^(0|[1-9][0-9]{0,11})(\.[0-9]{1,3})?$'
 then raise exception 'invalid_quantity' using errcode='22023'; end if;
 return (v#>>'{}')::numeric;
end $$;

-- Each call is a single DB transaction. Never catch a ledger failure here.
create function hotel_private.pi06_write(c uuid,p uuid,req uuid,body jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare prior hotel_private.pi06_commands%rowtype; source hotel_private.pi06_events%rowtype;
 actor uuid:=auth.uid(); po uuid; line uuid; item uuid; unit_id_value uuid; location uuid;
 b text; expiration date; why text; op text; x jsonb; authline jsonb;
 accepted_qty numeric; rejected_qty numeric; return_qty numeric; net_qty numeric; old_returns numeric;
 event_id uuid; source_key uuid; ordered numeric; seen integer;
begin
 perform hotel_private.pi06_scope(c,p);
 if req is null or jsonb_typeof(body) is distinct from 'object' or octet_length(body::text)>14000
 then raise exception 'invalid_request' using errcode='22023'; end if;
 op:=body->>'action'; po:=(body->>'orderId')::uuid;
 if po is null or op is null or op not in ('receive','return') then raise exception 'invalid_request' using errcode='22023'; end if;
 -- Serialize identical request keys before lookup. Hash collisions only cause waiting.
 perform pg_advisory_xact_lock(hashtextextended(c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.pi06_commands where company_id=c and property_id=p and request_id=req;
 if found then
  if prior.actor_id<>actor or prior.payload<>body then raise exception 'idempotency_conflict' using errcode='23505'; end if;
  return jsonb_build_object('id',req);
 end if;
 insert into hotel_private.pi06_commands(company_id,property_id,request_id,actor_id,payload)
 values(c,p,req,actor,body);
 if op='receive' then
  if jsonb_typeof(body->'lines') is distinct from 'array' then raise exception 'invalid_lines' using errcode='22023'; end if;
  if jsonb_array_length(body->'lines') not between 1 and 20 then raise exception 'invalid_lines' using errcode='22023'; end if;
  select count(distinct (v->>'lineId')::uuid) into seen from jsonb_array_elements(body->'lines') v;
  if seen<>jsonb_array_length(body->'lines') then raise exception 'duplicate_line' using errcode='22023'; end if;
 else
  if body->>'lineId' is null or body->>'sourceId' is null then raise exception 'invalid_return' using errcode='22023'; end if;
 end if;
 -- Stable ordering across overlapping multi-line receipts. PI-04 adapter locks PO header first.
 for x in select v from jsonb_array_elements(case when op='receive' then body->'lines' else jsonb_build_array(body) end) v order by (v->>'lineId')::uuid loop
  line:=(x->>'lineId')::uuid; why:=btrim(x->>'reason');
  if line is null or why is null or length(why) not between 1 and 500 or why ~ '[[:cntrl:]]'
  then raise exception 'invalid_inspection_reason' using errcode='22023'; end if;
  authline:=hotel_private.pi06_lock_order_line(c,p,po,line);
  if authline is null or jsonb_typeof(authline) is distinct from 'object' then raise exception 'scope_forbidden' using errcode='42501'; end if;
  item:=(authline->>'itemId')::uuid; unit_id_value:=(authline->>'unitId')::uuid;
  ordered:=hotel_private.pi06_quantity(authline->'authorized');
  if item is null or unit_id_value is null or ordered<=0 then raise exception 'invalid_order_contract' using errcode='22023'; end if;
  if op='receive' then
   if authline->'receivable' is distinct from 'true'::jsonb then raise exception 'order_not_receivable' using errcode='23514'; end if;
   location:=(x->>'locationId')::uuid; b:=nullif(btrim(x->>'batch'),''); expiration:=(x->>'expiry')::date;
   if location is null or length(b)>120 or b ~ '[[:cntrl:]]' or (expiration is not null and not isfinite(expiration))
   then raise exception 'invalid_destination' using errcode='22023'; end if;
   accepted_qty:=hotel_private.pi06_quantity(x->'accepted'); rejected_qty:=hotel_private.pi06_quantity(x->'rejected');
   if accepted_qty+rejected_qty<=0 or (accepted_qty>0 and expiration<current_date)
   then raise exception 'invalid_receipt' using errcode='22023'; end if;
   perform hotel_private.pi06_validate_destination(c,p,item,location,b,expiration);
   select coalesce(sum(e.accepted-case when e.kind='return_accepted' then e.returned else 0 end),0)
   into net_qty from hotel_private.pi06_events e where e.company_id=c and e.property_id=p and e.order_id=po and e.line_id=line;
   -- Rejected goods do not fill the order. A replacement requires available authorized capacity.
   if net_qty+accepted_qty+rejected_qty>ordered then raise exception 'authorized_quantity_exceeded' using errcode='23514'; end if;
   insert into hotel_private.pi06_events(company_id,property_id,request_id,order_id,line_id,item_id,unit_id,location_id,batch,expiry,kind,delivered,accepted,rejected,reason)
   values(c,p,req,po,line,item,unit_id_value,location,b,expiration,'receipt',accepted_qty+rejected_qty,accepted_qty,rejected_qty,why)
   returning id into event_id;
   if accepted_qty>0 then
    perform hotel_private.pi06_post_stock(c,p,event_id,item,unit_id_value,location,accepted_qty,b,expiration);
   end if;
  else
   source_key:=(x->>'sourceId')::uuid;
   if x->>'kind' is null or x->>'kind' not in ('return_accepted','return_rejected') then raise exception 'invalid_return_kind' using errcode='22023'; end if;
   select * into source from hotel_private.pi06_events e where e.company_id=c and e.property_id=p and e.order_id=po and e.line_id=line and e.id=source_key and e.kind='receipt';
   if not found then raise exception 'scope_forbidden' using errcode='42501'; end if;
   return_qty:=hotel_private.pi06_quantity(x->'quantity');
   select coalesce(sum(e.returned),0) into old_returns from hotel_private.pi06_events e where e.source_id=source.id and e.kind=x->>'kind';
   if return_qty<=0 or return_qty+old_returns>(case when x->>'kind'='return_accepted' then source.accepted else source.rejected end)
   then raise exception 'return_quantity_exceeded' using errcode='23514'; end if;
   insert into hotel_private.pi06_events(company_id,property_id,request_id,order_id,line_id,item_id,unit_id,location_id,batch,expiry,kind,source_id,returned,reason)
   values(c,p,req,po,line,source.item_id,source.unit_id,source.location_id,source.batch,source.expiry,x->>'kind',source.id,return_qty,why)
   returning id into event_id;
   if x->>'kind'='return_accepted' then
    perform hotel_private.pi06_post_stock(c,p,event_id,source.item_id,source.unit_id,source.location_id,-return_qty,source.batch,source.expiry);
   end if;
  end if;
 end loop;
 return jsonb_build_object('id',req);
end $$;

create function hotel_private.pi06_report(c uuid,p uuid,po uuid,line uuid,skip integer) returns jsonb
language plpgsql security definer set search_path='' as $$
declare a jsonb; totals jsonb; events jsonb;
begin
 perform hotel_private.pi06_scope(c,p);
 if skip is null or skip not between 0 and 1000000 or po is null or line is null
 then raise exception 'invalid_page' using errcode='22023'; end if;
 a:=hotel_private.pi06_lock_order_line(c,p,po,line);
 if a is null or jsonb_typeof(a) is distinct from 'object' then raise exception 'scope_forbidden' using errcode='42501'; end if;
 select jsonb_build_object('ordered',hotel_private.pi06_quantity(a->'authorized')::text,
 'delivered',coalesce(sum(e.delivered),0)::text,'accepted',coalesce(sum(e.accepted),0)::text,'rejected',coalesce(sum(e.rejected),0)::text,
 'returnedAccepted',coalesce(sum(e.returned) filter(where e.kind='return_accepted'),0)::text,
 'returnedRejected',coalesce(sum(e.returned) filter(where e.kind='return_rejected'),0)::text,
 'remaining',greatest(0,hotel_private.pi06_quantity(a->'authorized')-coalesce(sum(e.accepted-case when e.kind='return_accepted' then e.returned else 0 end),0))::text)
 into totals from hotel_private.pi06_events e where e.company_id=c and e.property_id=p and e.order_id=po and e.line_id=line;
 select coalesce(jsonb_agg(to_jsonb(q) order by q.created_at desc,q.id),'[]') into events from (
 select e.id,e.kind,e.delivered::text,e.accepted::text,e.rejected::text,e.returned::text,e.reason,e.source_id,e.location_id,e.batch,e.expiry,e.created_at,k.actor_id
 from hotel_private.pi06_events e join hotel_private.pi06_commands k using(company_id,property_id,request_id)
 where e.company_id=c and e.property_id=p and e.order_id=po and e.line_id=line
 order by e.created_at desc,e.id limit 51 offset skip) q;
 return jsonb_build_object('companyId',c,'propertyId',p,'orderId',po,'lineId',line,'totals',totals,'events',events-50,'more',jsonb_array_length(events)>50);
end $$;
create function public.hotel_pi06_write(c uuid,p uuid,req uuid,body jsonb) returns jsonb
language sql security invoker set search_path='' as $$select hotel_private.pi06_write(c,p,req,body)$$;
create function public.hotel_pi06_report(c uuid,p uuid,po uuid,line uuid,skip integer) returns jsonb
language sql security invoker set search_path='' as $$select hotel_private.pi06_report(c,p,po,line,skip)$$;
revoke all on function hotel_private.pi06_scope(uuid,uuid),hotel_private.pi06_quantity(jsonb),
 hotel_private.pi06_write(uuid,uuid,uuid,jsonb),hotel_private.pi06_report(uuid,uuid,uuid,uuid,integer),
 public.hotel_pi06_write(uuid,uuid,uuid,jsonb),public.hotel_pi06_report(uuid,uuid,uuid,uuid,integer) from public,anon,authenticated;
grant execute on function hotel_private.pi06_write(uuid,uuid,uuid,jsonb),hotel_private.pi06_report(uuid,uuid,uuid,uuid,integer),
 public.hotel_pi06_write(uuid,uuid,uuid,jsonb),public.hotel_pi06_report(uuid,uuid,uuid,uuid,integer) to authenticated;
commit;

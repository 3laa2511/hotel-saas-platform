begin;
create or replace function hotel_private.record_reservation_settlement(c uuid,p uuid,res uuid,req uuid,entry_kind text,amount bigint,entry_currency text,entry_method text,reference text)
returns uuid language plpgsql security definer set search_path='' as $$
declare prior hotel_private.reservation_settlement_entries%rowtype; summary jsonb; result uuid;
begin
 if not hotel_private.branch_session(c,p,null) or not (hotel_private.can_record_settlement(c,p) or (entry_kind='receipt' and hotel_private.can_manage_stays(c,p))) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if req is null or res is null or entry_kind is null or entry_kind not in ('receipt','refund') or amount is null or amount not between 1 and 28000000000 or entry_currency is null or entry_method is null or entry_method not in ('cash','bankTransfer','externalCard') or reference is null or reference !~ '^[A-Za-z0-9_.:-]{1,120}$' then raise exception 'invalid_settlement' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('settlement:'||c::text||':'||p::text||':'||req::text,0));
 select * into prior from hotel_private.reservation_settlement_entries e where e.company_id=c and e.property_id=p and e.request_id=req;
 if found then
 if prior.reservation_id<>res or prior.kind<>entry_kind or prior.amount_minor<>amount or prior.currency<>entry_currency or prior.method<>entry_method or prior.external_reference<>reference or prior.recorded_by<>auth.uid() then raise exception 'idempotency_conflict' using errcode='22023'; end if;
 return prior.id;
 end if;
 perform 1 from hotel_private.reservations b where b.company_id=c and b.property_id=p and b.id=res for update;
 if not found then raise exception 'settlement_unavailable' using errcode='22023'; end if;
 summary:=hotel_private.settlement_summary_internal(c,p,res);
 if summary is null or (summary->>'reviewRequired')::boolean or summary->>'currency' is distinct from entry_currency then raise exception 'settlement_unavailable' using errcode='22023'; end if;
 if (entry_kind='receipt' and amount>(summary->>'dueMinor')::bigint) or (entry_kind='refund' and amount>(summary->>'creditMinor')::bigint) then raise exception 'settlement_exceeds_balance' using errcode='22023'; end if;
 insert into hotel_private.reservation_settlement_entries(company_id,property_id,reservation_id,currency,kind,amount_minor,method,external_reference,request_id,recorded_by)
 values(c,p,res,entry_currency,entry_kind,amount,entry_method,reference,req,auth.uid()) returning id into result;
 return result;
end $$;
create or replace function hotel_private.finance_settlement_worklist(c uuid,p uuid)
returns table(reservation_id uuid,arrival date,departure date,status text,summary jsonb)
language plpgsql stable security definer set search_path='' as $$
begin
 if not hotel_private.branch_session(c,p,null) or not (hotel_private.can_record_settlement(c,p) or hotel_private.can_manage_stays(c,p)) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 return query select b.id,a.arrival,a.departure,b.status,hotel_private.settlement_summary_internal(c,p,b.id)
 from hotel_private.reservations b join hotel_private.room_allocations a on a.id=b.allocation_id and a.company_id=c and a.property_id=p
 join hotel_private.reservation_prices q on q.reservation_id=b.id and q.company_id=c and q.property_id=p
 where b.company_id=c and b.property_id=p
 order by b.created_at desc,b.id limit 100;
end $$;
create table hotel_private.guest_menu(
 id uuid primary key default gen_random_uuid(),company_id uuid not null,property_id uuid not null,
 title text not null check(length(title) between 1 and 80),kind text not null check(kind in ('cafe','supply')),
 price bigint not null check(price between 0 and 100000000),cap int not null check(cap between 0 and 999),
 active boolean not null default true,unique(property_id,title),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 check((kind='cafe' and price>0) or (kind='supply' and price=0))
);
create table hotel_private.guest_tickets(
 id uuid primary key default gen_random_uuid(),res uuid not null references hotel_private.reservation_stays(reservation_id),
 author uuid not null,request_id uuid not null,created timestamptz not null default clock_timestamp(),
 kind text not null check(kind in ('cafe','supply','message','complaint')),
 item uuid references hotel_private.guest_menu(id),qty int not null check(qty between 0 and 999),
 note text check(length(note)<=800),total bigint not null,currency text not null,method text check(method in ('cash','terminal')),
 state text not null check(state in ('exception','open','sent','done','rejected','returned')),
 approved_by uuid,worker text check(length(worker) between 1 and 80),reply text check(length(reply) between 1 and 800),
 collected_by uuid,paid_at timestamptz,unique(author,request_id)
);
create index guest_tickets_stay on hotel_private.guest_tickets(res,created);
create table hotel_private.guest_actions(
 ticket uuid not null references hotel_private.guest_tickets(id),actor uuid not null,action text not null,at_time timestamptz default clock_timestamp()
);
alter table hotel_private.guest_menu enable row level security;
alter table hotel_private.guest_tickets enable row level security;
alter table hotel_private.guest_actions enable row level security;
revoke all on hotel_private.guest_menu,hotel_private.guest_tickets,hotel_private.guest_actions from public,anon,authenticated;

create function hotel_private.guest_services(c uuid,p uuid,d jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); staff boolean:=coalesce((d->>'staff')::boolean,false); mgr boolean;
 op text:=d->>'op'; sid uuid:=(d->>'stay')::uuid; cur text; m hotel_private.guest_menu; k hotel_private.guest_tickets;
 n int:=(d->>'qty')::int; msg text:=nullif(btrim(d->>'note'),''); h text:=d->>'kind'; st text; ref uuid;
begin
 if not hotel_private.branch_session(c,p,null) or (staff and not hotel_private.can_manage_stays(c,p)) then raise insufficient_privilege; end if;
 select pr.currency into strict cur from public.hotel_properties pr join public.hotel_companies co on co.id=pr.company_id where pr.id=p and co.id=c and co.active and pr.active;
 mgr:=staff and exists(select from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=u and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()));
 if op='view' then
  return jsonb_build_object('manager',mgr,'currency',cur,
  'menu',coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'title',a.title,'kind',a.kind,'price',a.price,'cap',a.cap,'active',a.active) order by a.title)
    from hotel_private.guest_menu a where a.company_id=c and a.property_id=p),'[]'::jsonb),
  'stays',coalesce((select jsonb_agg(v order by v.arrived desc) from (
    select s.reservation_id as id,r.code as room,s.checked_in_at as arrived,s.checked_out_at as departed,b.guest_name as guest,
    coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'item',t.item,'kind',t.kind,'qty',t.qty,'state',t.state,'note',t.note,'reply',t.reply,
     'method',t.method,'total',t.total,'worker',t.worker,'created',t.created,'currency',t.currency,'paid',t.paid_at) order by t.created desc)
     from hotel_private.guest_tickets t where t.res=s.reservation_id),'[]'::jsonb) as tickets
    from hotel_private.reservation_stays s join hotel_private.rooms r on r.id=s.room_id join hotel_private.reservations b on b.id=s.reservation_id
    where s.company_id=c and s.property_id=p and
    ((staff and (s.checked_out_at is null or exists(select from hotel_private.guest_tickets t where t.res=s.reservation_id and t.state in ('open','sent','exception'))))
     or (not staff and (hotel_private.owns_booking(c,p,s.reservation_id) or exists(select from hotel_private.web_requests w where w.reservation=s.reservation_id and w.customer=u and not exists(select from hotel_private.customer_reservation_links l where l.reservation_id=w.reservation and (l.revoked_at is not null or (l.user_id is not null and l.user_id<>u)))))))
  ) v),'[]'::jsonb));
 end if;
 if mgr and op='menu' then
  insert into hotel_private.guest_menu(company_id,property_id,title,kind,price,cap)
   values(c,p,btrim(d->>'title'),h,(d->>'price')::bigint,(d->>'cap')::int)
   on conflict(property_id,title) do update set price=excluded.price,cap=excluded.cap,active=true
   where guest_menu.kind=excluded.kind returning id into strict ref;
  return jsonb_build_object('id',ref);
 elsif mgr and op='toggle' then
  update hotel_private.guest_menu set active=(d->>'active')::boolean where company_id=c and property_id=p and id=(d->>'item')::uuid returning id into strict ref;
  return jsonb_build_object('id',ref);
 end if;
 perform 1 from hotel_private.reservation_stays s where s.company_id=c and s.property_id=p and s.reservation_id=sid
 and (s.checked_out_at is null or (staff and op in ('reply','reject','collect'))) for update;
 if not found then raise invalid_parameter_value;end if;
 if not staff and not (hotel_private.owns_booking(c,p,sid) or exists(select from hotel_private.web_requests w where w.reservation=sid and w.customer=u and not exists(select from hotel_private.customer_reservation_links l where l.reservation_id=sid and (l.revoked_at is not null or (l.user_id is not null and l.user_id<>u))))) then raise insufficient_privilege;end if;
 if op='claim' and staff and msg is not null and length(msg)<=254 and msg ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then
  update hotel_private.reservations set guest_email=lower(msg) where id=sid and company_id=c and property_id=p and (guest_email is null or guest_email=lower(msg));
  if not found then raise invalid_parameter_value;end if;
  return jsonb_build_object('code',hotel_private.issue_booking_claim(c,p,sid));
 end if;
 if op='request' then
  st:='open';
  if h in ('supply','cafe') then
   select * into strict m from hotel_private.guest_menu where company_id=c and property_id=p and id=(d->>'item')::uuid and active and kind=h for share;
   if n is null or n<1 or m.price is distinct from (d->>'price')::bigint or cur is distinct from d->>'currency' or (h='cafe' and (staff or d->>'method' is null)) then raise invalid_parameter_value;end if;
   if n+(select coalesce(sum(qty),0) from hotel_private.guest_tickets where res=sid and item=m.id and state not in ('rejected','returned'))>m.cap then st:='exception';
   elsif staff then st:='done'; end if;
  elsif h in ('message','complaint') and msg is not null and not staff then n:=0;
  else raise invalid_parameter_value;end if;
  insert into hotel_private.guest_tickets(res,author,request_id,kind,item,qty,note,total,currency,method,state)
   values(sid,u,(d->>'requestId')::uuid,h,m.id,n,msg,coalesce(m.price,0)*n,cur,case when h='cafe' then d->>'method' end,st) returning id into ref;
 elsif staff then
  select * into strict k from hotel_private.guest_tickets where id=(d->>'ticket')::uuid and res=sid for update;
  ref:=k.id;
  if op='approve' and mgr and k.state='exception' and k.author<>u then
   update hotel_private.guest_tickets set approved_by=u,state='open' where id=ref;
  elsif op='reject' and (k.state='open' or (mgr and k.state='exception')) and msg is not null then
   update hotel_private.guest_tickets set state='rejected',reply=msg where id=ref;
  elsif op='reply' and k.kind in ('message','complaint') and k.state='open' and msg is not null then
   update hotel_private.guest_tickets set state='done',reply=msg where id=ref;
  elsif op='dispatch' and k.kind='cafe' and k.state='open' and msg is not null then
   update hotel_private.guest_tickets set state='sent',worker=msg where id=ref;
  elsif op='collect' and k.kind='cafe' and k.state='sent' and k.method=d->>'method' and k.total=(d->>'total')::bigint then
   update hotel_private.guest_tickets set state='done',collected_by=u,paid_at=clock_timestamp() where id=ref;
  elsif op='issue' and k.kind='supply' and k.state='open' then
   update hotel_private.guest_tickets set state='done' where id=ref;
  elsif op='return' and k.kind='supply' and k.state='done' then
   update hotel_private.guest_tickets set state='returned' where id=ref;
  else raise invalid_parameter_value;end if;
 else raise insufficient_privilege;end if;
 insert into hotel_private.guest_actions(ticket,actor,action) values(ref,u,op);
 return jsonb_build_object('id',ref);
end $$;
create function public.hotel_guest_services(c uuid,p uuid,d jsonb) returns jsonb language sql security invoker set search_path='' as $$select hotel_private.guest_services(c,p,d)$$;
revoke all on function hotel_private.guest_services(uuid,uuid,jsonb),public.hotel_guest_services(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function hotel_private.guest_services(uuid,uuid,jsonb),public.hotel_guest_services(uuid,uuid,jsonb) to authenticated;
commit;

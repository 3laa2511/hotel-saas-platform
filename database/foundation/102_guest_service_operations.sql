begin;
-- Preserve the original catalogue, tickets and payment history.
alter table hotel_private.guest_menu add column description text not null default '' check(length(description)<=300),
 add column returnable boolean not null default false;
update hotel_private.guest_menu set returnable=true where kind='supply';
alter table hotel_private.guest_menu add check(kind='supply' or not returnable);
alter table hotel_private.guest_tickets add column returnable boolean not null default false,
 add column returned_qty int not null default 0 check(returned_qty between 0 and qty);
update hotel_private.guest_tickets t set returnable=m.returnable,returned_qty=case when t.state='returned' then t.qty else 0 end
 from hotel_private.guest_menu m where m.id=t.item;
alter table hotel_private.guest_actions add column details jsonb;
create table hotel_private.guest_messages(
 id bigint generated always as identity primary key, ticket uuid not null references hotel_private.guest_tickets(id),
 actor uuid not null, from_staff boolean not null, body text not null check(length(btrim(body)) between 1 and 800),
 sent_at timestamptz not null default clock_timestamp()
);
create index guest_message_ticket on hotel_private.guest_messages(ticket,id);
create table hotel_private.cafe_receipts(
 id uuid primary key default gen_random_uuid(),ticket uuid not null unique references hotel_private.guest_tickets(id),
 company_id uuid not null,property_id uuid not null,amount_minor bigint not null check(amount_minor>0),currency text not null,
 method text not null check(method in ('cash','terminal')),reference text not null check(reference ~ '^[A-Za-z0-9_.:-]{1,120}$'),
 recorded_by uuid not null,recorded_at timestamptz not null default clock_timestamp(),unique(company_id,property_id,method,reference),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
alter table hotel_private.guest_messages enable row level security;
alter table hotel_private.cafe_receipts enable row level security;
revoke all on hotel_private.guest_messages,hotel_private.cafe_receipts from public,anon,authenticated;
-- Verified website bookings use the same ownership relation as bookings claimed at reception.
create function hotel_private.link_confirmed_web_booking() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.decision='confirmed' and new.reservation is not null and new.reviewer is not null and exists(
 select from auth.users u join hotel_private.reservations r on r.id=new.reservation and r.company_id=new.company_id and r.property_id=new.property_id
 where u.id=new.customer and u.email_confirmed_at is not null and lower(btrim(u.email))=r.guest_email)
 then
 insert into hotel_private.customer_reservation_links(company_id,property_id,reservation_id,token_hash,expires_at,issued_by,user_id,linked_at)
 values(new.company_id,new.property_id,new.reservation,sha256(convert_to(gen_random_uuid()::text,'UTF8')),now(),new.reviewer,new.customer,now())
 on conflict(reservation_id) do nothing;
 end if;
 return new;
end $$;
revoke all on function hotel_private.link_confirmed_web_booking() from public,anon,authenticated;
create trigger link_confirmed_web_booking after insert or update of decision,reservation on hotel_private.web_requests
 for each row execute function hotel_private.link_confirmed_web_booking();
insert into hotel_private.customer_reservation_links(company_id,property_id,reservation_id,token_hash,expires_at,issued_by,user_id,linked_at)
 select w.company_id,w.property_id,w.reservation,sha256(convert_to(gen_random_uuid()::text,'UTF8')),now(),w.reviewer,w.customer,now()
 from hotel_private.web_requests w join auth.users u on u.id=w.customer and u.email_confirmed_at is not null
 join hotel_private.reservations r on r.id=w.reservation and r.company_id=w.company_id and r.property_id=w.property_id and lower(btrim(u.email))=r.guest_email
 where w.decision='confirmed' and w.reviewer is not null on conflict(reservation_id) do nothing;
alter table hotel_private.guest_tickets drop constraint guest_tickets_state_check;
alter table hotel_private.guest_tickets add check(state in ('exception','open','sent','delivered','done','rejected','returned'));
create or replace function hotel_private.guest_services(c uuid,p uuid,d jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 u uuid:=auth.uid(); staff boolean:=coalesce((d->>'staff')::boolean,false); mgr boolean;
 op text:=d->>'op'; sid uuid:=(d->>'stay')::uuid; cur text; m hotel_private.guest_menu; k hotel_private.guest_tickets;
 n int:=(d->>'qty')::int; msg text:=nullif(btrim(d->>'note'),''); h text:=d->>'kind'; st text; ref uuid; receipt uuid; linked boolean;
begin
 if u is null or not hotel_private.branch_session(c,p,null) or (staff and not hotel_private.can_manage_stays(c,p)) then raise insufficient_privilege; end if;
 select pr.currency into strict cur from public.hotel_properties pr join public.hotel_companies co on co.id=pr.company_id where pr.id=p and co.id=c and co.active and pr.active;
 mgr:=staff and exists(select from public.hotel_property_grants g where g.company_id=c and g.property_id=p and g.user_id=u and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()));
 if op='view' then
  return jsonb_build_object('manager',mgr,'currency',cur,
  'menu',coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'title',a.title,'kind',a.kind,'price',a.price,'cap',a.cap,'active',a.active,'description',a.description,'returnable',a.returnable) order by a.title)
    from hotel_private.guest_menu a where a.company_id=c and a.property_id=p and (staff or a.active or exists(select from hotel_private.guest_tickets t join hotel_private.reservation_stays s on s.reservation_id=t.res where t.item=a.id and hotel_private.owns_booking(c,p,s.reservation_id)))),'[]'::jsonb),
  'stays',coalesce((select jsonb_agg(v order by v.arrived desc) from (
    select s.reservation_id as id,r.code as room,s.checked_in_at as arrived,s.checked_out_at as departed,b.guest_name as guest,
    coalesce((select jsonb_agg(jsonb_build_object('id',t.id,'item',t.item,'kind',t.kind,'qty',t.qty,'state',t.state,'note',t.note,'reply',t.reply,
     'method',t.method,'total',t.total,'worker',t.worker,'created',t.created,'currency',t.currency,'paid',t.paid_at,'returnable',t.returnable,'returnedQty',t.returned_qty,
     'receipt',(select jsonb_build_object('id',j.id,'method',j.method,'reference',case when staff then j.reference end,'at',j.recorded_at) from hotel_private.cafe_receipts j where j.ticket=t.id),
     'messages',coalesce((select jsonb_agg(jsonb_build_object('id',v.id,'staff',v.from_staff,'body',v.body,'at',v.sent_at) order by v.id) from hotel_private.guest_messages v where v.ticket=t.id),'[]'::jsonb)) order by t.created desc)
     from hotel_private.guest_tickets t where t.res=s.reservation_id),'[]'::jsonb) as tickets
    from hotel_private.reservation_stays s join hotel_private.rooms r on r.id=s.room_id join hotel_private.reservations b on b.id=s.reservation_id
    where s.company_id=c and s.property_id=p and
    ((staff and (s.checked_out_at is null or exists(select from hotel_private.guest_tickets t where t.res=s.reservation_id and (t.state in ('open','sent','exception','delivered') or (t.kind='supply' and t.returnable and t.state='done' and t.returned_qty<t.qty)))))
     or (not staff and (hotel_private.owns_booking(c,p,s.reservation_id))))
  ) v),'[]'::jsonb));
 end if;
 if mgr and op='menu' then
  insert into hotel_private.guest_menu(company_id,property_id,title,kind,price,cap,description,returnable)
   values(c,p,btrim(d->>'title'),h,(d->>'price')::bigint,(d->>'cap')::int,coalesce(btrim(d->>'description'),''),h='supply' and coalesce((d->>'returnable')::boolean,false))
   on conflict(property_id,title) do update set price=excluded.price,cap=excluded.cap,description=excluded.description,returnable=excluded.returnable,active=true
   where guest_menu.kind=excluded.kind returning id into strict ref;
  return jsonb_build_object('id',ref);
 elsif mgr and op='toggle' then
  update hotel_private.guest_menu set active=(d->>'active')::boolean where company_id=c and property_id=p and id=(d->>'item')::uuid returning id into strict ref;
  return jsonb_build_object('id',ref);
 end if;
 perform 1 from hotel_private.reservation_stays s where s.company_id=c and s.property_id=p and s.reservation_id=sid
 and (s.checked_out_at is null or (staff and op in ('reply','reject','collect','deliver','return','close','fail'))) for update;
 if not found then raise invalid_parameter_value;end if;
 if not staff and not (hotel_private.owns_booking(c,p,sid)) then raise insufficient_privilege;end if;
 if op='claim' and staff and msg is not null and length(msg)<=254 and msg ~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then
  update hotel_private.reservations set guest_email=lower(msg) where id=sid and company_id=c and property_id=p and (guest_email is null or guest_email=lower(msg));
  if not found then raise invalid_parameter_value;end if;
  return jsonb_build_object('code',hotel_private.issue_booking_claim(c,p,sid));
 end if;
 if op='request' then
  if (d->>'requestId') is null then raise invalid_parameter_value;end if;
  select * into k from hotel_private.guest_tickets where author=u and request_id=(d->>'requestId')::uuid;
  if found then
   if k.res<>sid or k.kind is distinct from h or k.item is distinct from (d->>'item')::uuid or k.qty<>coalesce(n,0) or k.note is distinct from msg or k.method is distinct from (d->>'method') then raise invalid_parameter_value;end if;
   return jsonb_build_object('id',k.id);
  end if;
  st:='open';
  if h in ('supply','cafe') then
   select * into strict m from hotel_private.guest_menu where company_id=c and property_id=p and id=(d->>'item')::uuid and active and kind=h for share;
   if n is null or n<1 or m.price is distinct from (d->>'price')::bigint or cur is distinct from d->>'currency' or (h='cafe' and (staff or d->>'method' is null)) then raise invalid_parameter_value;end if;
   if n+(select coalesce(sum(qty-returned_qty),0) from hotel_private.guest_tickets where res=sid and item=m.id and state not in ('rejected','returned'))>m.cap then st:='exception';
   elsif staff then st:='done'; end if;
  elsif h in ('message','complaint') and msg is not null and not staff then n:=0;
  else raise invalid_parameter_value;end if;
  insert into hotel_private.guest_tickets(res,author,request_id,kind,item,qty,note,total,currency,method,state,returnable)
   values(sid,u,(d->>'requestId')::uuid,h,m.id,n,msg,coalesce(m.price,0)*n,cur,case when h='cafe' then d->>'method' end,st,coalesce(m.returnable,false)) returning id into ref;
 elsif op in ('followup','cancel') and not staff then
  select * into strict k from hotel_private.guest_tickets where id=(d->>'ticket')::uuid and res=sid for update;
  ref:=k.id;
  if op='followup' and k.kind in ('message','complaint') and k.state in ('open','done') and msg is not null then
   insert into hotel_private.guest_messages(ticket,actor,from_staff,body) values(ref,u,false,msg);
   update hotel_private.guest_tickets set state='open' where id=ref;
  elsif op='cancel' and k.author=u and k.kind in ('supply','cafe') and k.state in ('exception','open') then
   update hotel_private.guest_tickets set state='rejected',reply='Cancelled by guest' where id=ref;
  else raise invalid_parameter_value;end if;
 elsif staff then
  select * into strict k from hotel_private.guest_tickets where id=(d->>'ticket')::uuid and res=sid for update;
  ref:=k.id;
  if op='approve' and mgr and k.state='exception' and k.author<>u and msg is not null then
   update hotel_private.guest_tickets set approved_by=u,state='open',reply=msg where id=ref;
  elsif op='reject' and (k.state='open' or (mgr and k.state='exception')) and msg is not null then
   update hotel_private.guest_tickets set state='rejected',reply=msg where id=ref;
  elsif op='reply' and k.kind in ('message','complaint') and k.state='open' and msg is not null then
   insert into hotel_private.guest_messages(ticket,actor,from_staff,body) values(ref,u,true,msg);
  elsif op='close' and k.kind in ('message','complaint') and k.state='open' then
   update hotel_private.guest_tickets set state='done' where id=ref;
  elsif op='dispatch' and k.kind='cafe' and k.state='open' and msg is not null then
   update hotel_private.guest_tickets set state='sent',worker=msg where id=ref;
  elsif op='deliver' and k.kind='cafe' and k.state='sent' then
   update hotel_private.guest_tickets set state='delivered' where id=ref;
  elsif op='fail' and k.kind='cafe' and k.state='sent' and msg is not null then
   update hotel_private.guest_tickets set state='rejected',reply=msg where id=ref;
  elsif op='collect' and k.kind='cafe' and k.state in ('sent','delivered') and d->>'method' in ('cash','terminal') and k.total=(d->>'total')::bigint and msg is not null then
   insert into hotel_private.cafe_receipts(ticket,company_id,property_id,amount_minor,currency,method,reference,recorded_by)
   values(ref,c,p,k.total,k.currency,d->>'method',msg,u) returning id into receipt;
   update hotel_private.guest_tickets set state='done',method=d->>'method',collected_by=u,paid_at=clock_timestamp() where id=ref;
  elsif op='issue' and k.kind='supply' and k.state='open' then
   update hotel_private.guest_tickets set state='done' where id=ref;
  elsif op='return' and k.kind='supply' and k.returnable and k.state='done' and n between 1 and k.qty-k.returned_qty then
   update hotel_private.guest_tickets set returned_qty=returned_qty+n,state=case when returned_qty+n=qty then 'returned' else 'done' end where id=ref;
  else raise invalid_parameter_value;end if;
 else raise insufficient_privilege;end if;
 insert into hotel_private.guest_actions(ticket,actor,action,details) values(ref,u,op,jsonb_strip_nulls(jsonb_build_object('qty',n,'note',msg,'receipt',receipt)));
 return jsonb_build_object('id',ref);
end $$;
commit;

-- B1.3f: verified reservation ownership, transactional notifications, customer date requests.
begin;
create table hotel_private.customer_reservation_links (
 company_id uuid not null, property_id uuid not null, reservation_id uuid primary key,
 token_hash bytea not null, expires_at timestamptz not null,
 issued_by uuid not null, user_id uuid references auth.users(id) on delete restrict,
 linked_at timestamptz, revoked_at timestamptz,
 foreign key(company_id,property_id,reservation_id) references hotel_private.reservations(company_id,property_id,id),
 check((user_id is null)=(linked_at is null))
);
create index hotel_customer_links_idx on hotel_private.customer_reservation_links(user_id,company_id,property_id);
create table hotel_private.customer_date_requests (
 id uuid primary key, company_id uuid not null, property_id uuid not null, reservation_id uuid not null,
 user_id uuid not null references auth.users(id) on delete restrict,
 expected_allocation uuid not null, arrival date not null, departure date not null, drop_offer boolean not null,
 rate_plan_id uuid not null, offer_id uuid, currency text not null, total_minor bigint not null check(total_minor>=0),
 status text not null default 'pending' check(status in ('pending','approved','rejected','withdrawn')),
 created_at timestamptz not null default clock_timestamp(), decided_at timestamptz, decided_by uuid,
 decision_reason text, amendment_id uuid references hotel_private.reservation_date_changes(id),
 foreign key(company_id,property_id,reservation_id) references hotel_private.reservations(company_id,property_id,id),
 foreign key(company_id,property_id,expected_allocation) references hotel_private.room_allocations(company_id,property_id,id),
 foreign key(company_id,property_id,rate_plan_id) references hotel_private.rate_plans(company_id,property_id,id),
 foreign key(company_id,property_id,offer_id) references hotel_private.special_offers(company_id,property_id,id),
 check(isfinite(arrival) and isfinite(departure) and departure-arrival between 1 and 14),
 check((status='pending')=(decided_at is null)),check((status='approved')=(amendment_id is not null))
);
create unique index hotel_one_pending_date_request on hotel_private.customer_date_requests(reservation_id) where status='pending';
create table hotel_private.customer_notification_reads (
 user_id uuid not null references auth.users(id) on delete cascade,
 company_id uuid not null, property_id uuid not null, event_key text not null, read_at timestamptz not null default clock_timestamp(),
 primary key(user_id,company_id,property_id,event_key),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
alter table hotel_private.customer_reservation_links enable row level security;
alter table hotel_private.customer_date_requests enable row level security;
alter table hotel_private.customer_notification_reads enable row level security;
revoke all on hotel_private.customer_reservation_links,hotel_private.customer_date_requests,hotel_private.customer_notification_reads from public,anon,authenticated;

create function hotel_private.issue_booking_claim(c uuid,p uuid,res uuid)
returns text language plpgsql security definer set search_path='' as $$
declare secret text:=replace(gen_random_uuid()::text,'-','')||replace(gen_random_uuid()::text,'-',''); b hotel_private.reservations%rowtype;
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(auth.uid(),c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 select * into b from hotel_private.reservations x where x.company_id=c and x.property_id=p and x.id=res for update;
 if not found or b.guest_email is null then raise exception 'claim_unavailable' using errcode='22023'; end if;
 insert into hotel_private.customer_reservation_links(company_id,property_id,reservation_id,token_hash,expires_at,issued_by)
 values(c,p,res,sha256(convert_to(secret,'UTF8')),clock_timestamp()+interval '24 hours',auth.uid())
 on conflict(reservation_id) do update set token_hash=excluded.token_hash,expires_at=excluded.expires_at,issued_by=excluded.issued_by
 where hotel_private.customer_reservation_links.user_id is null and hotel_private.customer_reservation_links.revoked_at is null;
 if not found then raise exception 'claim_unavailable' using errcode='22023'; end if;
 return secret;
end $$;
create function hotel_private.claim_booking(c uuid,p uuid,res uuid,secret text)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); b hotel_private.reservations%rowtype; l hotel_private.customer_reservation_links%rowtype;
begin
 if not hotel_private.current_session_exists() or secret is null or secret !~ '^[0-9a-f]{64}$' then return false; end if;
 select * into b from hotel_private.reservations x where x.company_id=c and x.property_id=p and x.id=res for update;
 if not found then return false; end if;
 select * into l from hotel_private.customer_reservation_links x where x.company_id=c and x.property_id=p and x.reservation_id=res for update;
 if not found or l.user_id is not null or l.revoked_at is not null or l.expires_at<=clock_timestamp() or l.token_hash<>sha256(convert_to(secret,'UTF8')) then return false; end if;
 if not exists(select 1 from auth.users u where u.id=actor and u.email_confirmed_at is not null and lower(btrim(u.email))=b.guest_email) then return false; end if;
 update hotel_private.customer_reservation_links x set user_id=actor,linked_at=clock_timestamp() where x.reservation_id=res;
 return true;
end $$;
create function hotel_private.owns_booking(c uuid,p uuid,res uuid)
returns boolean language sql stable security invoker set search_path='' as $$
 select hotel_private.current_session_exists() and exists(
 select 1 from hotel_private.customer_reservation_links l join public.hotel_properties pr on pr.company_id=l.company_id and pr.id=l.property_id
 join public.hotel_companies co on co.id=pr.company_id where l.company_id=c and l.property_id=p and l.reservation_id=res and l.user_id=auth.uid() and l.revoked_at is null and pr.active and co.active)
$$;
revoke all on function hotel_private.owns_booking(uuid,uuid,uuid) from public,anon,authenticated;
create function hotel_private.revoke_booking_claim(c uuid,p uuid,res uuid)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(auth.uid(),c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 perform 1 from hotel_private.reservations x where x.company_id=c and x.property_id=p and x.id=res for update;
 update hotel_private.customer_reservation_links x set revoked_at=clock_timestamp() where x.company_id=c and x.property_id=p and x.reservation_id=res and x.revoked_at is null;
 return found;
end $$;
-- Private calculation core, no direct grants; staff and verified owners have separate checked entry points.
create function hotel_private.calculate_price_internal(c uuid,p uuid,room uuid,a date,b date,ad integer,ch integer,plan uuid,offer uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare rp hotel_private.rate_plans%rowtype; promo hotel_private.special_offers%rowtype; curr text; n integer; subtotal bigint; discount bigint:=0; tax bigint;
begin
 if not coalesce(hotel_private.valid_stay(c,p,a,b,ad,ch),false) then raise exception 'invalid_stay' using errcode='22023'; end if;
 select pr.currency into curr from public.hotel_properties pr where pr.company_id=c and pr.id=p;
 select * into rp from hotel_private.rate_plans x where x.company_id=c and x.property_id=p and x.id=plan for share;
 n:=b-a;
 if not found or not rp.active or rp.currency<>curr or a<rp.valid_from or b-1>rp.valid_to or n not between rp.min_nights and rp.max_nights
 or not exists(select 1 from hotel_private.rooms r join hotel_private.room_types t on t.company_id=r.company_id and t.property_id=r.property_id and t.id=r.room_type_id where r.company_id=c and r.property_id=p and r.id=room and r.room_type_id=rp.room_type_id and r.inventory_status='active' and t.active and ad+ch<=least(r.capacity,t.max_occupancy))
 then raise exception 'rate_unavailable' using errcode='22023'; end if;
 subtotal:=rp.nightly_minor*n;
 if offer is not null then
  select * into promo from hotel_private.special_offers x where x.company_id=c and x.property_id=p and x.id=offer and x.rate_plan_id=plan for share;
  if not found or promo.withdrawn_at is not null or promo.ends_at<=clock_timestamp() then raise exception 'offer_unavailable' using errcode='22023'; end if;
  discount:=round(subtotal::numeric*promo.discount_bps/10000)::bigint;
 end if;
 tax:=round((subtotal-discount)::numeric*rp.tax_bps/10000)::bigint;
 return jsonb_build_object('currency',curr,'nights',n,'nightlyMinor',rp.nightly_minor,'subtotalMinor',subtotal,'discountMinor',discount,'taxMinor',tax,'totalMinor',subtotal-discount+tax);
end $$;
revoke all on function hotel_private.calculate_price_internal(uuid,uuid,uuid,date,date,integer,integer,uuid,uuid) from public,anon,authenticated;
create or replace function hotel_private.calculate_price(c uuid,p uuid,room uuid,a date,b date,ad integer,ch integer,plan uuid,offer uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(auth.uid(),c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 return hotel_private.calculate_price_internal(c,p,room,a,b,ad,ch,plan,offer);
end $$;
create function hotel_private.customer_bookings(c uuid,p uuid)
returns table(reservation_id uuid,allocation_id uuid,status text,arrival date,departure date,currency text,total_minor bigint)
language plpgsql stable security definer set search_path='' as $$
begin
 if not hotel_private.current_session_exists() then raise exception 'scope_forbidden' using errcode='42501'; end if;
 return query select b.id,b.allocation_id,b.status,a.arrival,a.departure,q.currency,q.total_minor
 from hotel_private.reservations b join hotel_private.room_allocations a on a.id=b.allocation_id
 join hotel_private.reservation_prices q on q.reservation_id=b.id
 where b.company_id=c and b.property_id=p and hotel_private.owns_booking(c,p,b.id)
 order by b.created_at desc,b.id limit 100;
end $$;
create function hotel_private.customer_date_quote(c uuid,p uuid,res uuid,expected_allocation uuid,a date,b date,drop_offer boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare booking hotel_private.reservations%rowtype; alloc hotel_private.room_allocations%rowtype; price hotel_private.reservation_prices%rowtype; promo uuid; quote jsonb;
begin
 if not hotel_private.owns_booking(c,p,res) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 select * into booking from hotel_private.reservations x where x.company_id=c and x.property_id=p and x.id=res;
 if not found or drop_offer is null or expected_allocation is null or booking.allocation_id<>expected_allocation or booking.status not in ('hold','confirmed') or (booking.status='hold' and booking.hold_expires_at<=clock_timestamp()) then raise exception 'invalid_date_change' using errcode='22023'; end if;
 select * into alloc from hotel_private.room_allocations x where x.id=booking.allocation_id;
 select * into price from hotel_private.reservation_prices x where x.reservation_id=res;
 if not found or (a=alloc.arrival and b=alloc.departure) or not coalesce(hotel_private.valid_stay(c,p,alloc.arrival,alloc.departure,alloc.adults,alloc.children),false) then raise exception 'invalid_stay' using errcode='22023'; end if;
 promo:=case when drop_offer then null else price.offer_id end;
 quote:=hotel_private.calculate_price_internal(c,p,booking.room_id,a,b,alloc.adults,alloc.children,price.rate_plan_id,promo);
 if quote->>'currency' is distinct from price.currency or exists(select 1 from hotel_private.room_nights n where n.company_id=c and n.property_id=p and n.room_id=booking.room_id and n.night>=a and n.night<b and n.allocation_id<>booking.allocation_id) then raise exception 'date_unavailable' using errcode='22023'; end if;
 return quote||jsonb_build_object('ratePlanId',price.rate_plan_id,'offerId',promo,'previousTotalMinor',price.total_minor,'allocationId',expected_allocation);
end $$;
create function hotel_private.request_customer_dates(c uuid,p uuid,res uuid,expected_allocation uuid,a date,b date,drop_offer boolean,expected_total bigint,req uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare old hotel_private.customer_date_requests%rowtype; quote jsonb; actor uuid:=auth.uid();
begin
 if not hotel_private.owns_booking(c,p,res) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if req is null or expected_total is null or expected_total<0 or drop_offer is null then raise exception 'invalid_request' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('customer-date:'||req::text,0));
 select * into old from hotel_private.customer_date_requests x where x.id=req;
 if found then
  if old.user_id<>actor or old.company_id<>c or old.property_id<>p or old.reservation_id<>res or old.expected_allocation is distinct from expected_allocation or old.arrival is distinct from a or old.departure is distinct from b or old.total_minor<>expected_total or old.drop_offer is distinct from drop_offer then raise exception 'request_conflict' using errcode='22023'; end if;
  return req;
 end if;
 perform 1 from hotel_private.reservations x where x.company_id=c and x.property_id=p and x.id=res for update;
 if not hotel_private.owns_booking(c,p,res) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 quote:=hotel_private.customer_date_quote(c,p,res,expected_allocation,a,b,drop_offer);
 if (quote->>'totalMinor')::bigint<>expected_total then raise exception 'quote_changed' using errcode='22023'; end if;
 insert into hotel_private.customer_date_requests(id,company_id,property_id,reservation_id,user_id,expected_allocation,arrival,departure,drop_offer,rate_plan_id,offer_id,currency,total_minor)
 values(req,c,p,res,actor,expected_allocation,a,b,drop_offer,(quote->>'ratePlanId')::uuid,(quote->>'offerId')::uuid,quote->>'currency',expected_total);
 return req;
end $$;
create function hotel_private.decide_customer_dates(c uuid,p uuid,req uuid,approve boolean,why text)
returns text language plpgsql security definer set search_path='' as $$
declare x hotel_private.customer_date_requests%rowtype; amendment uuid; cleaned text:=nullif(btrim(why),''); result text;
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(auth.uid(),c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if approve is null or cleaned is null or length(cleaned)>500 then raise exception 'invalid_request' using errcode='22023'; end if;
 select * into x from hotel_private.customer_date_requests v where v.company_id=c and v.property_id=p and v.id=req for update;
 if not found then raise exception 'request_unavailable' using errcode='22023'; end if;
 result:=case when approve then 'approved' else 'rejected' end;
 if x.status=result and x.decision_reason=cleaned then return result; end if;
 if x.status<>'pending' then raise exception 'request_unavailable' using errcode='22023'; end if;
 if approve then
  perform 1 from hotel_private.reservations b where b.id=x.reservation_id and b.company_id=c and b.property_id=p for update;
  if not exists(select 1 from hotel_private.customer_reservation_links l where l.company_id=c and l.property_id=p and l.reservation_id=x.reservation_id and l.user_id=x.user_id and l.revoked_at is null) then raise exception 'request_unavailable' using errcode='22023'; end if;
  amendment:=hotel_private.change_reservation_dates(c,p,x.reservation_id,x.expected_allocation,x.arrival,x.departure,x.rate_plan_id,x.offer_id,x.total_minor,gen_random_uuid(),cleaned);
 end if;
 update hotel_private.customer_date_requests v set status=result,decided_at=clock_timestamp(),decided_by=auth.uid(),decision_reason=cleaned,amendment_id=amendment where v.id=req;
 return result;
end $$;
create function hotel_private.withdraw_customer_dates(c uuid,p uuid,req uuid)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not hotel_private.current_session_exists() then return false; end if;
 update hotel_private.customer_date_requests x set status='withdrawn',decided_at=clock_timestamp(),decided_by=auth.uid()
 where x.company_id=c and x.property_id=p and x.id=req and x.user_id=auth.uid() and x.status='pending' and hotel_private.owns_booking(c,p,x.reservation_id);
 return found;
end $$;
create function hotel_private.list_staff_date_requests(c uuid,p uuid)
returns table(request_id uuid,reservation_id uuid,arrival date,departure date,currency text,total_minor bigint,status text)
language plpgsql stable security definer set search_path='' as $$
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(auth.uid(),c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 return query select x.id,x.reservation_id,x.arrival,x.departure,x.currency,x.total_minor,x.status from hotel_private.customer_date_requests x where x.company_id=c and x.property_id=p and x.status='pending' order by x.created_at,x.id limit 100;
end $$;
-- Derive customer notifications from committed events; no duplicated fan-out writes.
create view hotel_private.customer_booking_events as
 select e.company_id,e.property_id,e.reservation_id,'booking:'||e.id::text as event_key,e.event_type as kind,e.occurred_at as event_at,null::date as arrival,null::date as departure,null::text as currency,null::bigint as total_minor
 from hotel_private.reservation_events e
 union all select x.company_id,x.property_id,x.reservation_id,'room:'||x.id::text,'room_changed',x.changed_at,null,null,null,null from hotel_private.reservation_room_changes x
 union all select x.company_id,x.property_id,x.reservation_id,'dates:'||x.id::text,'dates_changed',x.changed_at,a.arrival,a.departure,x.next_price->>'currency',(x.next_price->>'total_minor')::bigint from hotel_private.reservation_date_changes x join hotel_private.room_allocations a on a.id=x.next_allocation_id
 union all select x.company_id,x.property_id,x.reservation_id,'request:'||x.id::text||':submitted','date_request_submitted',x.created_at,x.arrival,x.departure,x.currency,x.total_minor from hotel_private.customer_date_requests x
 union all select x.company_id,x.property_id,x.reservation_id,'request:'||x.id::text||':'||x.status,'date_request_'||x.status,x.decided_at,x.arrival,x.departure,x.currency,x.total_minor from hotel_private.customer_date_requests x where x.status<>'pending';
revoke all on hotel_private.customer_booking_events from public,anon,authenticated;
create function hotel_private.customer_booking_feed(c uuid,p uuid)
returns table(event_key text,reservation_id uuid,kind text,event_at timestamptz,arrival date,departure date,currency text,total_minor bigint,is_read boolean)
language plpgsql stable security definer set search_path='' as $$
begin
 if not hotel_private.current_session_exists() then raise exception 'scope_forbidden' using errcode='42501'; end if;
 return query select e.event_key,e.reservation_id,e.kind,e.event_at,e.arrival,e.departure,e.currency,e.total_minor,(r.event_key is not null)
 from hotel_private.customer_booking_events e left join hotel_private.customer_notification_reads r on r.user_id=auth.uid() and r.company_id=e.company_id and r.property_id=e.property_id and r.event_key=e.event_key
 where e.company_id=c and e.property_id=p and hotel_private.owns_booking(c,p,e.reservation_id)
 order by e.event_at desc,e.event_key desc limit 100;
end $$;
create function hotel_private.mark_booking_event_read(c uuid,p uuid,event text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not hotel_private.current_session_exists() or event is null or length(event)>100 or not exists(select 1 from hotel_private.customer_booking_events e where e.company_id=c and e.property_id=p and e.event_key=event and hotel_private.owns_booking(c,p,e.reservation_id)) then return false; end if;
 insert into hotel_private.customer_notification_reads(user_id,company_id,property_id,event_key) values(auth.uid(),c,p,event) on conflict do nothing;
 return true;
end $$;
revoke all on function hotel_private.issue_booking_claim(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.issue_booking_claim(uuid,uuid,uuid) to authenticated;
create function public.hotel_issue_booking_claim(c uuid,p uuid,res uuid) returns text language sql security invoker set search_path='' as $$ select hotel_private.issue_booking_claim(c,p,res) $$;
revoke all on function public.hotel_issue_booking_claim(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_issue_booking_claim(uuid,uuid,uuid) to authenticated;
revoke all on function hotel_private.claim_booking(uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function hotel_private.claim_booking(uuid,uuid,uuid,text) to authenticated;
create function public.hotel_claim_booking(c uuid,p uuid,res uuid,secret text) returns boolean language sql security invoker set search_path='' as $$ select hotel_private.claim_booking(c,p,res,secret) $$;
revoke all on function public.hotel_claim_booking(uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.hotel_claim_booking(uuid,uuid,uuid,text) to authenticated;
revoke all on function hotel_private.revoke_booking_claim(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.revoke_booking_claim(uuid,uuid,uuid) to authenticated;
create function public.hotel_revoke_booking_claim(c uuid,p uuid,res uuid) returns boolean language sql security invoker set search_path='' as $$ select hotel_private.revoke_booking_claim(c,p,res) $$;
revoke all on function public.hotel_revoke_booking_claim(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_revoke_booking_claim(uuid,uuid,uuid) to authenticated;
revoke all on function hotel_private.customer_bookings(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.customer_bookings(uuid,uuid) to authenticated;
create function public.hotel_customer_bookings(c uuid,p uuid) returns table(reservation_id uuid,allocation_id uuid,status text,arrival date,departure date,currency text,total_minor bigint) language sql security invoker set search_path='' as $$ select * from hotel_private.customer_bookings(c,p) $$;
revoke all on function public.hotel_customer_bookings(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_customer_bookings(uuid,uuid) to authenticated;
revoke all on function hotel_private.customer_date_quote(uuid,uuid,uuid,uuid,date,date,boolean) from public,anon,authenticated;
grant execute on function hotel_private.customer_date_quote(uuid,uuid,uuid,uuid,date,date,boolean) to authenticated;
create function public.hotel_customer_date_quote(c uuid,p uuid,res uuid,expected_allocation uuid,a date,b date,drop_offer boolean) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.customer_date_quote(c,p,res,expected_allocation,a,b,drop_offer) $$;
revoke all on function public.hotel_customer_date_quote(uuid,uuid,uuid,uuid,date,date,boolean) from public,anon,authenticated;
grant execute on function public.hotel_customer_date_quote(uuid,uuid,uuid,uuid,date,date,boolean) to authenticated;
revoke all on function hotel_private.request_customer_dates(uuid,uuid,uuid,uuid,date,date,boolean,bigint,uuid) from public,anon,authenticated;
grant execute on function hotel_private.request_customer_dates(uuid,uuid,uuid,uuid,date,date,boolean,bigint,uuid) to authenticated;
create function public.hotel_request_customer_dates(c uuid,p uuid,res uuid,expected_allocation uuid,a date,b date,drop_offer boolean,expected_total bigint,req uuid) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.request_customer_dates(c,p,res,expected_allocation,a,b,drop_offer,expected_total,req) $$;
revoke all on function public.hotel_request_customer_dates(uuid,uuid,uuid,uuid,date,date,boolean,bigint,uuid) from public,anon,authenticated;
grant execute on function public.hotel_request_customer_dates(uuid,uuid,uuid,uuid,date,date,boolean,bigint,uuid) to authenticated;
revoke all on function hotel_private.decide_customer_dates(uuid,uuid,uuid,boolean,text) from public,anon,authenticated;
grant execute on function hotel_private.decide_customer_dates(uuid,uuid,uuid,boolean,text) to authenticated;
create function public.hotel_decide_customer_dates(c uuid,p uuid,req uuid,approve boolean,why text) returns text language sql security invoker set search_path='' as $$ select hotel_private.decide_customer_dates(c,p,req,approve,why) $$;
revoke all on function public.hotel_decide_customer_dates(uuid,uuid,uuid,boolean,text) from public,anon,authenticated;
grant execute on function public.hotel_decide_customer_dates(uuid,uuid,uuid,boolean,text) to authenticated;
revoke all on function hotel_private.withdraw_customer_dates(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.withdraw_customer_dates(uuid,uuid,uuid) to authenticated;
create function public.hotel_withdraw_customer_dates(c uuid,p uuid,req uuid) returns boolean language sql security invoker set search_path='' as $$ select hotel_private.withdraw_customer_dates(c,p,req) $$;
revoke all on function public.hotel_withdraw_customer_dates(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_withdraw_customer_dates(uuid,uuid,uuid) to authenticated;
revoke all on function hotel_private.list_staff_date_requests(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.list_staff_date_requests(uuid,uuid) to authenticated;
create function public.hotel_list_staff_date_requests(c uuid,p uuid) returns table(request_id uuid,reservation_id uuid,arrival date,departure date,currency text,total_minor bigint,status text) language sql security invoker set search_path='' as $$ select * from hotel_private.list_staff_date_requests(c,p) $$;
revoke all on function public.hotel_list_staff_date_requests(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_list_staff_date_requests(uuid,uuid) to authenticated;
revoke all on function hotel_private.customer_booking_feed(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.customer_booking_feed(uuid,uuid) to authenticated;
create function public.hotel_customer_booking_feed(c uuid,p uuid) returns table(event_key text,reservation_id uuid,kind text,event_at timestamptz,arrival date,departure date,currency text,total_minor bigint,is_read boolean) language sql security invoker set search_path='' as $$ select * from hotel_private.customer_booking_feed(c,p) $$;
revoke all on function public.hotel_customer_booking_feed(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_customer_booking_feed(uuid,uuid) to authenticated;
revoke all on function hotel_private.mark_booking_event_read(uuid,uuid,text) from public,anon,authenticated;
grant execute on function hotel_private.mark_booking_event_read(uuid,uuid,text) to authenticated;
create function public.hotel_mark_booking_event_read(c uuid,p uuid,event text) returns boolean language sql security invoker set search_path='' as $$ select hotel_private.mark_booking_event_read(c,p,event) $$;
revoke all on function public.hotel_mark_booking_event_read(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.hotel_mark_booking_event_read(uuid,uuid,text) to authenticated;
commit;

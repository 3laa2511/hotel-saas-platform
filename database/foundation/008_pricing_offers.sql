-- B1.3c: server-calculated pricing and property-scoped in-app special offers.
begin;
create table hotel_private.rate_plans (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null, property_id uuid not null, room_type_id uuid not null,
 name text not null check(length(btrim(name)) between 1 and 160),
 currency text not null check(currency in ('SAR','EGP','USD','EUR','GBP','AED','JPY','KWD','BHD')),
 nightly_minor bigint not null check(nightly_minor between 1 and 1000000000),
 tax_bps integer not null check(tax_bps between 0 and 10000),
 valid_from date not null, valid_to date not null,
 min_nights integer not null check(min_nights between 1 and 14),
 max_nights integer not null check(max_nights between 1 and 14),
 active boolean not null default true,
 created_by uuid not null, approved_by uuid not null,
 unique(company_id,property_id,id),
 foreign key(company_id,property_id,room_type_id) references hotel_private.room_types(company_id,property_id,id),
 check(created_by<>approved_by),
 check(isfinite(valid_from) and isfinite(valid_to) and valid_from<=valid_to and min_nights<=max_nights)
);
create table hotel_private.special_offers (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null, property_id uuid not null, rate_plan_id uuid not null,
 title text not null check(length(btrim(title)) between 1 and 120),
 description text not null check(length(btrim(description)) between 1 and 1000),
 discount_bps integer not null check(discount_bps between 1 and 9000),
 published_by uuid not null, published_at timestamptz not null default clock_timestamp(),
 ends_at timestamptz not null, withdrawn_at timestamptz,
 unique(company_id,property_id,id),
 foreign key(company_id,property_id,rate_plan_id) references hotel_private.rate_plans(company_id,property_id,id),
 check(isfinite(ends_at) and ends_at>published_at)
);
create table hotel_private.offer_subscriptions (
 company_id uuid not null, property_id uuid not null, user_id uuid not null references auth.users(id) on delete cascade,
 subscribed_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,user_id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
create table hotel_private.offer_reads (
 company_id uuid not null, property_id uuid not null, offer_id uuid not null,
 user_id uuid not null references auth.users(id) on delete cascade, read_at timestamptz not null default clock_timestamp(),
 primary key(offer_id,user_id),
 foreign key(company_id,property_id,offer_id) references hotel_private.special_offers(company_id,property_id,id)
);
create table hotel_private.reservation_prices (
 reservation_id uuid primary key, company_id uuid not null, property_id uuid not null,
 rate_plan_id uuid not null, offer_id uuid,
 currency text not null, nights integer not null check(nights between 1 and 14),
 nightly_minor bigint not null check(nightly_minor>0),
 subtotal_minor bigint not null, discount_minor bigint not null, tax_minor bigint not null,
 total_minor bigint not null, captured_at timestamptz not null default clock_timestamp(),
 foreign key(company_id,property_id,reservation_id) references hotel_private.reservations(company_id,property_id,id),
 foreign key(company_id,property_id,rate_plan_id) references hotel_private.rate_plans(company_id,property_id,id),
 foreign key(company_id,property_id,offer_id) references hotel_private.special_offers(company_id,property_id,id),
 check(subtotal_minor=nightly_minor*nights and discount_minor between 0 and subtotal_minor and tax_minor>=0 and total_minor=subtotal_minor-discount_minor+tax_minor)
);
create index hotel_offers_scope_idx on hotel_private.special_offers(company_id,property_id,published_at desc);
alter table hotel_private.rate_plans enable row level security;
alter table hotel_private.special_offers enable row level security;
alter table hotel_private.offer_subscriptions enable row level security;
alter table hotel_private.offer_reads enable row level security;
alter table hotel_private.reservation_prices enable row level security;
revoke all on hotel_private.rate_plans,hotel_private.special_offers,hotel_private.offer_subscriptions,hotel_private.offer_reads,hotel_private.reservation_prices from public,anon,authenticated;

create function hotel_private.can_publish_offer(c uuid,p uuid)
returns boolean language sql stable security invoker set search_path='' as $$
 select hotel_private.current_session_exists() and exists(
 select 1 from public.hotel_property_grants g
 join public.hotel_memberships m on m.company_id=g.company_id and m.user_id=g.user_id
 join public.hotel_properties pr on pr.company_id=g.company_id and pr.id=g.property_id
 join public.hotel_companies co on co.id=g.company_id
 where g.company_id=c and g.property_id=p and g.user_id=auth.uid()
 and g.role in ('propertyManager','revenueManager') and g.revoked_at is null and g.starts_at<=now()
 and (g.ends_at is null or g.ends_at>now()) and m.active and pr.active and co.active)
$$;
revoke all on function hotel_private.can_publish_offer(uuid,uuid) from public,anon,authenticated;
create function hotel_private.publish_offer(c uuid,p uuid,plan uuid,offer uuid,heading text,details text,bps integer,expiry timestamptz)
returns uuid language plpgsql security definer set search_path='' as $$
declare old hotel_private.special_offers%rowtype; heading_clean text:=btrim(heading); details_clean text:=btrim(details);
begin
 if not hotel_private.can_publish_offer(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if offer is null or heading_clean is null or length(heading_clean) not between 1 and 120 or details_clean is null or length(details_clean) not between 1 and 1000 or bps is null or bps not between 1 and 9000 or expiry is null or not isfinite(expiry) then raise exception 'invalid_offer' using errcode='22023'; end if;
 perform pg_advisory_xact_lock(hashtextextended('offer:'||offer::text,0));
 select * into old from hotel_private.special_offers x where x.id=offer;
 if found then
  if old.company_id<>c or old.property_id<>p or old.published_by<>auth.uid() or old.rate_plan_id is distinct from plan or old.title<>heading_clean or old.description<>details_clean or old.discount_bps<>bps or old.ends_at<>expiry then raise exception 'offer_request_conflict' using errcode='22023'; end if;
  return old.id;
 end if;
 if expiry<=clock_timestamp() or expiry>clock_timestamp()+interval '90 days' or not exists(
 select 1 from hotel_private.rate_plans rp join public.hotel_properties pr on pr.company_id=rp.company_id and pr.id=rp.property_id
 where rp.company_id=c and rp.property_id=p and rp.id=plan and rp.active and rp.currency=pr.currency and rp.valid_to>=(now() at time zone pr.time_zone)::date)
 then raise exception 'invalid_offer' using errcode='22023'; end if;
 insert into hotel_private.special_offers(id,company_id,property_id,rate_plan_id,title,description,discount_bps,published_by,ends_at) values(offer,c,p,plan,heading_clean,details_clean,bps,auth.uid(),expiry);
 return offer;
end $$;
create function hotel_private.withdraw_offer(c uuid,p uuid,offer uuid)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not hotel_private.can_publish_offer(c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 update hotel_private.special_offers x set withdrawn_at=clock_timestamp() where x.company_id=c and x.property_id=p and x.id=offer and x.withdrawn_at is null;
 return found;
end $$;
-- An explicit customer subscription is independent of employee/guest operational privileges.
create function hotel_private.set_offer_subscription(c uuid,p uuid,enabled boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if not hotel_private.current_session_exists() or enabled is null then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if not enabled then
  delete from hotel_private.offer_subscriptions s where s.company_id=c and s.property_id=p and s.user_id=actor;
  return false;
 end if;
 if not exists(select 1 from auth.users u where u.id=actor and u.email_confirmed_at is not null)
 or not exists(select 1 from public.hotel_properties pr join public.hotel_companies co on co.id=pr.company_id where pr.company_id=c and pr.id=p and pr.active and co.active)
 then raise exception 'scope_forbidden' using errcode='42501'; end if;
 insert into hotel_private.offer_subscriptions(company_id,property_id,user_id) values(c,p,actor) on conflict do nothing;
 return true;
end $$;
-- One published row serves every subscriber; no per-recipient fan-out or external delivery.
create function hotel_private.offer_feed(c uuid,p uuid)
returns table(offer_id uuid,title text,description text,discount_bps integer,published_at timestamptz,ends_at timestamptz,is_read boolean)
language plpgsql stable security definer set search_path='' as $$
begin
 if not hotel_private.current_session_exists() then raise exception 'scope_forbidden' using errcode='42501'; end if;
 return query select o.id,o.title,o.description,o.discount_bps,o.published_at,o.ends_at,(rr.offer_id is not null)
 from hotel_private.special_offers o
 join hotel_private.offer_subscriptions s on s.company_id=o.company_id and s.property_id=o.property_id and s.user_id=auth.uid()
 join hotel_private.rate_plans rp on rp.company_id=o.company_id and rp.property_id=o.property_id and rp.id=o.rate_plan_id
 join public.hotel_properties pr on pr.company_id=o.company_id and pr.id=o.property_id
 join public.hotel_companies co on co.id=pr.company_id
 left join hotel_private.offer_reads rr on rr.offer_id=o.id and rr.user_id=auth.uid()
 where o.company_id=c and o.property_id=p and pr.active and co.active and rp.active and rp.currency=pr.currency
 and rp.valid_to>=(now() at time zone pr.time_zone)::date and o.withdrawn_at is null and o.ends_at>now()
 order by o.published_at desc,o.id desc limit 100;
end $$;
create function hotel_private.mark_offer_read(c uuid,p uuid,offer uuid)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not hotel_private.current_session_exists() then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if not exists(select 1 from hotel_private.offer_feed(c,p) f where f.offer_id=offer) then return false; end if;
 insert into hotel_private.offer_reads(company_id,property_id,offer_id,user_id) values(c,p,offer,auth.uid()) on conflict do nothing;
 return true;
end $$;
-- Server-computed fixed nightly rate; explicitly selected, nonstacking promotion.
create function hotel_private.calculate_price(c uuid,p uuid,room uuid,a date,b date,ad integer,ch integer,plan uuid,offer uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare rp hotel_private.rate_plans%rowtype; promo hotel_private.special_offers%rowtype; curr text; n integer; subtotal bigint; discount bigint:=0; tax bigint;
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(auth.uid(),c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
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

-- Price and reservation committed together. The client cannot supply an authoritative total.
create function hotel_private.create_priced_reservation(c uuid,p uuid,r uuid,a date,b date,ad integer,ch integer,req uuid,guest text,email text,phone text,channel text,initial text,plan uuid,offer uuid,expected_total bigint)
returns uuid language plpgsql security definer set search_path='' as $$
declare res uuid; existing hotel_private.reservation_prices%rowtype; q jsonb; prior boolean;
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(auth.uid(),c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if req is null or plan is null or expected_total is null or expected_total<0 then raise exception 'invalid_quote' using errcode='22023'; end if;
 -- Preserve original price for an idempotent retry even after an offer ends.
 perform pg_advisory_xact_lock(hashtextextended(c::text||':'||p::text||':'||auth.uid()::text||':'||req::text,0));
 select exists(select 1 from hotel_private.room_allocations x where x.company_id=c and x.property_id=p and x.created_by=auth.uid() and x.request_id=req) into prior;
 res:=hotel_private.create_reservation(c,p,r,a,b,ad,ch,req,guest,email,phone,channel,initial);
 select * into existing from hotel_private.reservation_prices x where x.reservation_id=res;
 if found then
  if existing.rate_plan_id is distinct from plan or existing.offer_id is distinct from offer or existing.total_minor<>expected_total then raise exception 'idempotency_conflict' using errcode='22023'; end if;
  return res;
 end if;
 if prior then raise exception 'legacy_unpriced_reservation_requires_review' using errcode='22023'; end if;
 q:=hotel_private.calculate_price(c,p,r,a,b,ad,ch,plan,offer);
 if (q->>'totalMinor')::bigint<>expected_total then raise exception 'quote_changed' using errcode='22023'; end if;
 insert into hotel_private.reservation_prices(reservation_id,company_id,property_id,rate_plan_id,offer_id,currency,nights,nightly_minor,subtotal_minor,discount_minor,tax_minor,total_minor)
 values(res,c,p,plan,offer,q->>'currency',(q->>'nights')::integer,(q->>'nightlyMinor')::bigint,(q->>'subtotalMinor')::bigint,(q->>'discountMinor')::bigint,(q->>'taxMinor')::bigint,(q->>'totalMinor')::bigint);
 return res;
end $$;
-- No bypass to new unpriced bookings.
revoke execute on function public.hotel_create_reservation(uuid,uuid,uuid,date,date,integer,integer,uuid,text,text,text,text,text),hotel_private.create_reservation(uuid,uuid,uuid,date,date,integer,integer,uuid,text,text,text,text,text) from public,anon,authenticated;
revoke all on function hotel_private.publish_offer(uuid,uuid,uuid,uuid,text,text,integer,timestamptz) from public,anon,authenticated;
grant execute on function hotel_private.publish_offer(uuid,uuid,uuid,uuid,text,text,integer,timestamptz) to authenticated;
create function public.hotel_publish_offer(c uuid,p uuid,plan uuid,offer uuid,heading text,details text,bps integer,expiry timestamptz) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.publish_offer(c,p,plan,offer,heading,details,bps,expiry) $$;
revoke all on function public.hotel_publish_offer(uuid,uuid,uuid,uuid,text,text,integer,timestamptz) from public,anon,authenticated;
grant execute on function public.hotel_publish_offer(uuid,uuid,uuid,uuid,text,text,integer,timestamptz) to authenticated;
revoke all on function hotel_private.withdraw_offer(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.withdraw_offer(uuid,uuid,uuid) to authenticated;
create function public.hotel_withdraw_offer(c uuid,p uuid,offer uuid) returns boolean language sql security invoker set search_path='' as $$ select hotel_private.withdraw_offer(c,p,offer) $$;
revoke all on function public.hotel_withdraw_offer(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_withdraw_offer(uuid,uuid,uuid) to authenticated;
revoke all on function hotel_private.set_offer_subscription(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function hotel_private.set_offer_subscription(uuid,uuid,boolean) to authenticated;
create function public.hotel_set_offer_subscription(c uuid,p uuid,enabled boolean) returns boolean language sql security invoker set search_path='' as $$ select hotel_private.set_offer_subscription(c,p,enabled) $$;
revoke all on function public.hotel_set_offer_subscription(uuid,uuid,boolean) from public,anon,authenticated;
grant execute on function public.hotel_set_offer_subscription(uuid,uuid,boolean) to authenticated;
revoke all on function hotel_private.offer_feed(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.offer_feed(uuid,uuid) to authenticated;
create function public.hotel_offer_feed(c uuid,p uuid) returns table(offer_id uuid,title text,description text,discount_bps integer,published_at timestamptz,ends_at timestamptz,is_read boolean) language sql security invoker set search_path='' as $$ select * from hotel_private.offer_feed(c,p) $$;
revoke all on function public.hotel_offer_feed(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_offer_feed(uuid,uuid) to authenticated;
revoke all on function hotel_private.mark_offer_read(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.mark_offer_read(uuid,uuid,uuid) to authenticated;
create function public.hotel_mark_offer_read(c uuid,p uuid,offer uuid) returns boolean language sql security invoker set search_path='' as $$ select hotel_private.mark_offer_read(c,p,offer) $$;
revoke all on function public.hotel_mark_offer_read(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_mark_offer_read(uuid,uuid,uuid) to authenticated;
revoke all on function hotel_private.calculate_price(uuid,uuid,uuid,date,date,integer,integer,uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.calculate_price(uuid,uuid,uuid,date,date,integer,integer,uuid,uuid) to authenticated;
create function public.hotel_calculate_price(c uuid,p uuid,room uuid,a date,b date,ad integer,ch integer,plan uuid,offer uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.calculate_price(c,p,room,a,b,ad,ch,plan,offer) $$;
revoke all on function public.hotel_calculate_price(uuid,uuid,uuid,date,date,integer,integer,uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_calculate_price(uuid,uuid,uuid,date,date,integer,integer,uuid,uuid) to authenticated;
revoke all on function hotel_private.create_priced_reservation(uuid,uuid,uuid,date,date,integer,integer,uuid,text,text,text,text,text,uuid,uuid,bigint) from public,anon,authenticated;
grant execute on function hotel_private.create_priced_reservation(uuid,uuid,uuid,date,date,integer,integer,uuid,text,text,text,text,text,uuid,uuid,bigint) to authenticated;
create function public.hotel_create_priced_reservation(c uuid,p uuid,r uuid,a date,b date,ad integer,ch integer,req uuid,guest text,email text,phone text,channel text,initial text,plan uuid,offer uuid,expected_total bigint) returns uuid language sql security invoker set search_path='' as $$ select hotel_private.create_priced_reservation(c,p,r,a,b,ad,ch,req,guest,email,phone,channel,initial,plan,offer,expected_total) $$;
revoke all on function public.hotel_create_priced_reservation(uuid,uuid,uuid,date,date,integer,integer,uuid,text,text,text,text,text,uuid,uuid,bigint) from public,anon,authenticated;
grant execute on function public.hotel_create_priced_reservation(uuid,uuid,uuid,date,date,integer,integer,uuid,text,text,text,text,text,uuid,uuid,bigint) to authenticated;
create function hotel_private.read_priced_reservation(c uuid,p uuid,res uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare booking jsonb; price jsonb;
begin
 booking:=hotel_private.read_reservation(c,p,res);
 if booking is null then return null; end if;
 select jsonb_build_object('ratePlanId',x.rate_plan_id,'offerId',x.offer_id,'currency',x.currency,'nights',x.nights,'nightlyMinor',x.nightly_minor,'subtotalMinor',x.subtotal_minor,'discountMinor',x.discount_minor,'taxMinor',x.tax_minor,'totalMinor',x.total_minor,'capturedAt',x.captured_at)
 into price from hotel_private.reservation_prices x where x.company_id=c and x.property_id=p and x.reservation_id=res;
 return booking||jsonb_build_object('price',price);
end $$;
revoke all on function hotel_private.read_priced_reservation(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.read_priced_reservation(uuid,uuid,uuid) to authenticated;
create function public.hotel_read_priced_reservation(c uuid,p uuid,res uuid)
returns jsonb language sql stable security invoker set search_path='' as $$ select hotel_private.read_priced_reservation(c,p,res) $$;
revoke all on function public.hotel_read_priced_reservation(uuid,uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_read_priced_reservation(uuid,uuid,uuid) to authenticated;
commit;

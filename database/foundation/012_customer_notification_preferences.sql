-- B1.3g: request history, opt-in email preferences and a durable delivery preparation queue.
-- No external delivery takes place in this migration.
begin;
create table hotel_private.customer_notification_preferences (
 company_id uuid not null, property_id uuid not null, user_id uuid not null references auth.users(id) on delete cascade,
 booking_email_since timestamptz, offer_email_since timestamptz,
 updated_at timestamptz not null default clock_timestamp(),
 primary key(company_id,property_id,user_id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
create table hotel_private.customer_email_outbox (
 id uuid primary key default gen_random_uuid(),
 company_id uuid not null, property_id uuid not null, user_id uuid not null references auth.users(id) on delete cascade,
 event_key text not null, category text not null check(category in ('booking','offer')),
 queued_at timestamptz not null default clock_timestamp(),
 status text not null default 'pending' check(status in ('pending','suppressed')),
 unique(company_id,property_id,user_id,event_key),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
alter table hotel_private.customer_notification_preferences enable row level security;
alter table hotel_private.customer_email_outbox enable row level security;
revoke all on hotel_private.customer_notification_preferences,hotel_private.customer_email_outbox from public,anon,authenticated;
create function hotel_private.customer_date_request_history(c uuid,p uuid)
returns table(request_id uuid,reservation_id uuid,arrival date,departure date,currency text,total_minor bigint,status text,created_at timestamptz,decided_at timestamptz)
language plpgsql stable security definer set search_path='' as $$
begin
 if not hotel_private.current_session_exists() then raise exception 'scope_forbidden' using errcode='42501'; end if;
 return query select x.id,x.reservation_id,x.arrival,x.departure,x.currency,x.total_minor,x.status,x.created_at,x.decided_at
 from hotel_private.customer_date_requests x where x.company_id=c and x.property_id=p and x.user_id=auth.uid()
 and hotel_private.owns_booking(c,p,x.reservation_id)
 order by (x.status='pending') desc,x.created_at desc,x.id limit 100;
end $$;
create function hotel_private.customer_email_preferences(c uuid,p uuid)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare x hotel_private.customer_notification_preferences%rowtype;
begin
 if not hotel_private.current_session_exists() then raise exception 'scope_forbidden' using errcode='42501'; end if;
 select * into x from hotel_private.customer_notification_preferences v where v.company_id=c and v.property_id=p and v.user_id=auth.uid();
 return jsonb_build_object('bookingEmail',x.booking_email_since is not null,'offerEmail',x.offer_email_since is not null);
end $$;
create function hotel_private.set_customer_email_preferences(c uuid,p uuid,booking_email boolean,offer_email boolean)
returns jsonb language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid(); stamp timestamptz:=clock_timestamp();
begin
 if not hotel_private.current_session_exists() or booking_email is null or offer_email is null
 or not exists(select 1 from auth.users u where u.id=actor and u.email_confirmed_at is not null)
 or not exists(select 1 from public.hotel_properties pr join public.hotel_companies co on co.id=pr.company_id where pr.company_id=c and pr.id=p and pr.active and co.active)
 then raise exception 'scope_forbidden' using errcode='42501'; end if;
 insert into hotel_private.customer_notification_preferences as prefs(company_id,property_id,user_id,booking_email_since,offer_email_since,updated_at)
 values(c,p,actor,case when booking_email then stamp end,case when offer_email then stamp end,stamp)
 on conflict(company_id,property_id,user_id) do update set
 booking_email_since=case when booking_email then coalesce(prefs.booking_email_since,stamp) end,
 offer_email_since=case when offer_email then coalesce(prefs.offer_email_since,stamp) end,updated_at=stamp;
 update hotel_private.customer_email_outbox x set status='suppressed' where x.company_id=c and x.property_id=p and x.user_id=actor and x.status='pending'
 and ((x.category='booking' and not booking_email) or (x.category='offer' and not offer_email));
 return jsonb_build_object('bookingEmail',booking_email,'offerEmail',offer_email);
end $$;
-- Worker-only preparation. No client execution or recipient emails in queue rows.
-- Recheck eligibility at eventual delivery time; this procedure is NOT a sending worker.
create function hotel_private.prepare_customer_email_outbox(batch_size integer default 100)
returns integer language plpgsql security invoker set search_path='' as $$
declare inserted integer;
begin
 if batch_size is null or batch_size not between 1 and 500 then raise exception 'invalid_batch' using errcode='22023'; end if;
 -- Serialize preparation and suppress jobs whose permission, scope or offer is no longer valid.
 perform pg_advisory_xact_lock(hashtextextended('hotel-email-outbox',0));
 update hotel_private.customer_email_outbox q set status='suppressed'
 where q.status='pending' and not exists(
 select 1 from hotel_private.customer_notification_preferences pref
 join auth.users u on u.id=pref.user_id and u.email_confirmed_at is not null and u.email is not null
 join public.hotel_properties pr on pr.company_id=pref.company_id and pr.id=pref.property_id and pr.active
 join public.hotel_companies co on co.id=pr.company_id and co.active
 where pref.company_id=q.company_id and pref.property_id=q.property_id and pref.user_id=q.user_id
 and ((q.category='booking' and exists(select 1 from hotel_private.customer_booking_events e join hotel_private.customer_reservation_links l on l.reservation_id=e.reservation_id and l.company_id=e.company_id and l.property_id=e.property_id
 where e.company_id=q.company_id and e.property_id=q.property_id and e.event_key=q.event_key and l.user_id=q.user_id and l.revoked_at is null and e.event_at>=greatest(pref.booking_email_since,l.linked_at) and pref.booking_email_since is not null))
 or (q.category='offer' and exists(select 1 from hotel_private.special_offers o join hotel_private.offer_subscriptions s on s.company_id=o.company_id and s.property_id=o.property_id and s.user_id=q.user_id
 join hotel_private.rate_plans rp on rp.company_id=o.company_id and rp.property_id=o.property_id and rp.id=o.rate_plan_id
 where o.company_id=q.company_id and o.property_id=q.property_id and 'offer:'||o.id::text=q.event_key and o.withdrawn_at is null and o.ends_at>clock_timestamp() and rp.active and rp.currency=pr.currency and rp.valid_to>=(now() at time zone pr.time_zone)::date and pref.offer_email_since is not null and o.published_at>=greatest(pref.offer_email_since,s.subscribed_at)))));
 with candidates as (
 select e.company_id,e.property_id,l.user_id,e.event_key,'booking'::text as category,e.event_at
 from hotel_private.customer_booking_events e
 join hotel_private.customer_reservation_links l on l.company_id=e.company_id and l.property_id=e.property_id and l.reservation_id=e.reservation_id and l.revoked_at is null
 join hotel_private.customer_notification_preferences pref on pref.company_id=e.company_id and pref.property_id=e.property_id and pref.user_id=l.user_id
 where pref.booking_email_since is not null and e.event_at>=greatest(pref.booking_email_since,l.linked_at)
 and e.kind in ('confirmed','cancelled','expired','room_changed','dates_changed','date_request_approved','date_request_rejected')
 union all
 select o.company_id,o.property_id,s.user_id,'offer:'||o.id::text,'offer',o.published_at
 from hotel_private.special_offers o
 join hotel_private.offer_subscriptions s on s.company_id=o.company_id and s.property_id=o.property_id
 join hotel_private.customer_notification_preferences pref on pref.company_id=s.company_id and pref.property_id=s.property_id and pref.user_id=s.user_id
 join hotel_private.rate_plans rp on rp.company_id=o.company_id and rp.property_id=o.property_id and rp.id=o.rate_plan_id
 join public.hotel_properties pr on pr.company_id=o.company_id and pr.id=o.property_id
 where pref.offer_email_since is not null and o.published_at>=greatest(pref.offer_email_since,s.subscribed_at)
 and o.withdrawn_at is null and o.ends_at>clock_timestamp() and rp.active and rp.currency=pr.currency and rp.valid_to>=(now() at time zone pr.time_zone)::date
 )
 insert into hotel_private.customer_email_outbox(company_id,property_id,user_id,event_key,category)
 select x.company_id,x.property_id,x.user_id,x.event_key,x.category from candidates x
 join auth.users u on u.id=x.user_id and u.email_confirmed_at is not null and u.email is not null
 join public.hotel_properties pr on pr.company_id=x.company_id and pr.id=x.property_id and pr.active
 join public.hotel_companies co on co.id=pr.company_id and co.active
 where not exists(select 1 from hotel_private.customer_email_outbox q where q.company_id=x.company_id and q.property_id=x.property_id and q.user_id=x.user_id and q.event_key=x.event_key)
 order by x.event_at,x.event_key,x.user_id limit batch_size on conflict do nothing;
 get diagnostics inserted=row_count;
 return inserted;
end $$;
revoke all on function hotel_private.prepare_customer_email_outbox(integer) from public,anon,authenticated;
revoke all on function hotel_private.customer_date_request_history(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.customer_date_request_history(uuid,uuid) to authenticated;
create function public.hotel_customer_date_request_history(c uuid,p uuid) returns table(request_id uuid,reservation_id uuid,arrival date,departure date,currency text,total_minor bigint,status text,created_at timestamptz,decided_at timestamptz) language sql security invoker set search_path='' as $$ select * from hotel_private.customer_date_request_history(c,p) $$;
revoke all on function public.hotel_customer_date_request_history(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_customer_date_request_history(uuid,uuid) to authenticated;
revoke all on function hotel_private.customer_email_preferences(uuid,uuid) from public,anon,authenticated;
grant execute on function hotel_private.customer_email_preferences(uuid,uuid) to authenticated;
create function public.hotel_customer_email_preferences(c uuid,p uuid) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.customer_email_preferences(c,p) $$;
revoke all on function public.hotel_customer_email_preferences(uuid,uuid) from public,anon,authenticated;
grant execute on function public.hotel_customer_email_preferences(uuid,uuid) to authenticated;
revoke all on function hotel_private.set_customer_email_preferences(uuid,uuid,boolean,boolean) from public,anon,authenticated;
grant execute on function hotel_private.set_customer_email_preferences(uuid,uuid,boolean,boolean) to authenticated;
create function public.hotel_set_customer_email_preferences(c uuid,p uuid,booking_email boolean,offer_email boolean) returns jsonb language sql security invoker set search_path='' as $$ select hotel_private.set_customer_email_preferences(c,p,booking_email,offer_email) $$;
revoke all on function public.hotel_set_customer_email_preferences(uuid,uuid,boolean,boolean) from public,anon,authenticated;
grant execute on function public.hotel_set_customer_email_preferences(uuid,uuid,boolean,boolean) to authenticated;
commit;

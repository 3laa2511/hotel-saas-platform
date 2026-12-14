-- B1.3j: opt-in, payload-free browser push; worker-only dispatch, no automatic sending.
begin;
create table hotel_private.push_devices(
 id uuid primary key default gen_random_uuid(), company_id uuid not null, property_id uuid not null,
 user_id uuid not null references auth.users(id) on delete cascade,
 endpoint text not null unique check(length(endpoint) between 20 and 1800),
 booking_enabled boolean not null, offer_enabled boolean not null,
 registered_at timestamptz not null default clock_timestamp(), expires_at timestamptz not null,
 active boolean not null default true,
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id)
);
create table hotel_private.push_attempts(
 device_id uuid not null references hotel_private.push_devices(id) on delete cascade,
 event_key text not null, attempt_id uuid not null unique default gen_random_uuid(),
 status text not null default 'attempted' check(status in ('attempted','accepted','failed','uncertain','expired')),
 attempted_at timestamptz not null default clock_timestamp(), finished_at timestamptz,
 primary key(device_id,event_key)
);
alter table hotel_private.push_devices enable row level security;
alter table hotel_private.push_attempts enable row level security;
revoke all on hotel_private.push_devices,hotel_private.push_attempts from public,anon,authenticated;
create function hotel_private.valid_push_endpoint(ep text)
returns boolean language sql immutable security invoker set search_path='' as $$
 select coalesce(length(ep)<=1800 and ep ~ '^https://(fcm[.]googleapis[.]com/fcm/send/[A-Za-z0-9_:-]+|updates[.]push[.]services[.]mozilla[.]com/wpush/v2/[A-Za-z0-9_-]+|web[.]push[.]apple[.]com/[A-Za-z0-9_-]+)$',false)
$$;
revoke all on function hotel_private.valid_push_endpoint(text) from public,anon,authenticated;
create function hotel_private.register_push_device(c uuid,p uuid,ep text,booking boolean,offers boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if not hotel_private.current_session_exists() or booking is null or offers is null or not (booking or offers) or not hotel_private.valid_push_endpoint(ep)
 or not exists(select 1 from auth.users u where u.id=actor and u.email_confirmed_at is not null)
 or not exists(select 1 from public.hotel_properties pr join public.hotel_companies co on co.id=pr.company_id where pr.company_id=c and pr.id=p and pr.active and co.active)
 then raise exception 'push_unavailable' using errcode='42501'; end if;
 -- Existing endpoints cannot be reassigned to a different user or hotel.
 insert into hotel_private.push_devices as d(company_id,property_id,user_id,endpoint,booking_enabled,offer_enabled,expires_at)
 values(c,p,actor,ep,booking,offers,clock_timestamp()+interval '30 days')
 on conflict(endpoint) do update set booking_enabled=excluded.booking_enabled,offer_enabled=excluded.offer_enabled,active=true,registered_at=clock_timestamp(),expires_at=excluded.expires_at
 where d.user_id=actor and d.company_id=c and d.property_id=p;
 return found;
end $$;
create function hotel_private.disable_push_device(c uuid,p uuid,ep text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not hotel_private.current_session_exists() then raise exception 'scope_forbidden' using errcode='42501'; end if;
 update hotel_private.push_devices d set active=false where d.company_id=c and d.property_id=p and d.user_id=auth.uid() and d.endpoint=ep;
 return true;
end $$;
revoke all on function hotel_private.register_push_device(uuid,uuid,text,boolean,boolean),hotel_private.disable_push_device(uuid,uuid,text) from public,anon,authenticated;
grant execute on function hotel_private.register_push_device(uuid,uuid,text,boolean,boolean),hotel_private.disable_push_device(uuid,uuid,text) to authenticated;
create function public.hotel_register_push_device(c uuid,p uuid,ep text,booking boolean,offers boolean) returns boolean language sql security invoker set search_path='' as $$ select hotel_private.register_push_device(c,p,ep,booking,offers) $$;
create function public.hotel_disable_push_device(c uuid,p uuid,ep text) returns boolean language sql security invoker set search_path='' as $$ select hotel_private.disable_push_device(c,p,ep) $$;
revoke all on function public.hotel_register_push_device(uuid,uuid,text,boolean,boolean),public.hotel_disable_push_device(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.hotel_register_push_device(uuid,uuid,text,boolean,boolean),public.hotel_disable_push_device(uuid,uuid,text) to authenticated;
create role hotel_push_worker nologin nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
create schema hotel_push_delivery;
revoke all on schema hotel_push_delivery from public,anon,authenticated;
grant usage on schema hotel_push_delivery to hotel_push_worker;
-- Atomic claim: a single attempt per device/event, at-most-once rather than blind retries.
create function hotel_push_delivery.take_one()
returns table(attempt_id uuid,endpoint text) language plpgsql security definer set search_path='' as $$
begin
 update hotel_private.push_attempts a set status='uncertain',finished_at=clock_timestamp() where a.status='attempted' and a.attempted_at<clock_timestamp()-interval '2 minutes';
 return query with candidates as (
 select d.id as device_id,e.event_key,e.event_at
 from hotel_private.push_devices d
 join hotel_private.customer_reservation_links l on l.company_id=d.company_id and l.property_id=d.property_id and l.user_id=d.user_id and l.revoked_at is null
 join hotel_private.customer_booking_events e on e.company_id=l.company_id and e.property_id=l.property_id and e.reservation_id=l.reservation_id
 where d.booking_enabled and e.event_at>=greatest(d.registered_at,l.linked_at) and e.event_at>=clock_timestamp()-interval '1 day'
 and e.kind in ('confirmed','cancelled','expired','room_changed','dates_changed','date_request_approved','date_request_rejected')
 union all
 select d.id,'offer:'||o.id::text,o.published_at
 from hotel_private.push_devices d join hotel_private.offer_subscriptions s on s.company_id=d.company_id and s.property_id=d.property_id and s.user_id=d.user_id
 join hotel_private.special_offers o on o.company_id=d.company_id and o.property_id=d.property_id
 join hotel_private.rate_plans rp on rp.company_id=o.company_id and rp.property_id=o.property_id and rp.id=o.rate_plan_id
 join public.hotel_properties pr on pr.company_id=d.company_id and pr.id=d.property_id
 where d.offer_enabled and o.published_at>=greatest(d.registered_at,s.subscribed_at) and o.published_at>=clock_timestamp()-interval '1 day'
 and o.withdrawn_at is null and o.ends_at>clock_timestamp() and rp.active and rp.currency=pr.currency and rp.valid_to>=(now() at time zone pr.time_zone)::date
 ), picked as (
 select x.device_id,x.event_key from candidates x join hotel_private.push_devices d on d.id=x.device_id
 join auth.users u on u.id=d.user_id and u.email_confirmed_at is not null
 join public.hotel_properties pr on pr.company_id=d.company_id and pr.id=d.property_id and pr.active
 join public.hotel_companies co on co.id=d.company_id and co.active
 where d.active and d.expires_at>clock_timestamp() and hotel_private.valid_push_endpoint(d.endpoint)
 and not exists(select 1 from hotel_private.push_attempts a where a.device_id=x.device_id and a.event_key=x.event_key)
 order by x.event_at,x.event_key,x.device_id limit 1 for update of d skip locked
 ), inserted as (
 insert into hotel_private.push_attempts(device_id,event_key) select x.device_id,x.event_key from picked x on conflict do nothing returning push_attempts.attempt_id,push_attempts.device_id
 )
 select i.attempt_id,d.endpoint from inserted i join hotel_private.push_devices d on d.id=i.device_id;
end $$;
create function hotel_push_delivery.finish(job uuid,outcome text)
returns boolean language plpgsql security definer set search_path='' as $$
declare device uuid;
begin
 if outcome is null or outcome not in ('accepted','failed','uncertain','expired') then raise exception 'invalid_outcome' using errcode='22023'; end if;
 update hotel_private.push_attempts a set status=outcome,finished_at=clock_timestamp() where a.attempt_id=job and a.status='attempted' returning a.device_id into device;
 if not found then return false; end if;
 if outcome='expired' then update hotel_private.push_devices d set active=false where d.id=device; end if;
 return true;
end $$;
revoke all on function hotel_push_delivery.take_one(),hotel_push_delivery.finish(uuid,text) from public,anon,authenticated;
grant execute on function hotel_push_delivery.take_one(),hotel_push_delivery.finish(uuid,text) to hotel_push_worker;
commit;
,false)
$$;
revoke all on function hotel_private.valid_push_endpoint(text) from public,anon,authenticated;
create function hotel_private.register_push_device(c uuid,p uuid,ep text,booking boolean,offers boolean)
returns boolean language plpgsql security definer set search_path='' as $$
declare actor uuid:=auth.uid();
begin
 if not hotel_private.current_session_exists() or booking is null or offers is null or not (booking or offers) or not hotel_private.valid_push_endpoint(ep)
 or not exists(select 1 from auth.users u where u.id=actor and u.email_confirmed_at is not null)
 or not exists(select 1 from public.hotel_properties pr join public.hotel_companies co on co.id=pr.company_id where pr.company_id=c and pr.id=p and pr.active and co.active)
 then raise exception 'push_unavailable' using errcode='42501'; end if;
 -- Existing endpoints cannot be reassigned to a different user or hotel.
 insert into hotel_private.push_devices as d(company_id,property_id,user_id,endpoint,booking_enabled,offer_enabled,expires_at)
 values(c,p,actor,ep,booking,offers,clock_timestamp()+interval '30 days')
 on conflict(endpoint) do update set booking_enabled=excluded.booking_enabled,offer_enabled=excluded.offer_enabled,active=true,registered_at=clock_timestamp(),expires_at=excluded.expires_at
 where d.user_id=actor and d.company_id=c and d.property_id=p;
 return found;
end $$;
create function hotel_private.disable_push_device(c uuid,p uuid,ep text)
returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not hotel_private.current_session_exists() then raise exception 'scope_forbidden' using errcode='42501'; end if;
 update hotel_private.push_devices d set active=false where d.company_id=c and d.property_id=p and d.user_id=auth.uid() and d.endpoint=ep;
 return true;
end $$;
revoke all on function hotel_private.register_push_device(uuid,uuid,text,boolean,boolean),hotel_private.disable_push_device(uuid,uuid,text) from public,anon,authenticated;
grant execute on function hotel_private.register_push_device(uuid,uuid,text,boolean,boolean),hotel_private.disable_push_device(uuid,uuid,text) to authenticated;
create function public.hotel_register_push_device(c uuid,p uuid,ep text,booking boolean,offers boolean) returns boolean language sql security invoker set search_path='' as $$ select hotel_private.register_push_device(c,p,ep,booking,offers) $$;
create function public.hotel_disable_push_device(c uuid,p uuid,ep text) returns boolean language sql security invoker set search_path='' as $$ select hotel_private.disable_push_device(c,p,ep) $$;
revoke all on function public.hotel_register_push_device(uuid,uuid,text,boolean,boolean),public.hotel_disable_push_device(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.hotel_register_push_device(uuid,uuid,text,boolean,boolean),public.hotel_disable_push_device(uuid,uuid,text) to authenticated;
create role hotel_push_worker nologin nosuperuser nocreatedb nocreaterole noreplication nobypassrls;
create schema hotel_push_delivery;
revoke all on schema hotel_push_delivery from public,anon,authenticated;
grant usage on schema hotel_push_delivery to hotel_push_worker;
-- Atomic claim: a single attempt per device/event, at-most-once rather than blind retries.
create function hotel_push_delivery.take_one()
returns table(attempt_id uuid,endpoint text) language plpgsql security definer set search_path='' as $$
begin
 update hotel_private.push_attempts a set status='uncertain',finished_at=clock_timestamp() where a.status='attempted' and a.attempted_at<clock_timestamp()-interval '2 minutes';
 return query with candidates as (
 select d.id as device_id,e.event_key,e.event_at
 from hotel_private.push_devices d
 join hotel_private.customer_reservation_links l on l.company_id=d.company_id and l.property_id=d.property_id and l.user_id=d.user_id and l.revoked_at is null
 join hotel_private.customer_booking_events e on e.company_id=l.company_id and e.property_id=l.property_id and e.reservation_id=l.reservation_id
 where d.booking_enabled and e.event_at>=greatest(d.registered_at,l.linked_at) and e.event_at>=clock_timestamp()-interval '1 day'
 and e.kind in ('confirmed','cancelled','expired','room_changed','dates_changed','date_request_approved','date_request_rejected')
 union all
 select d.id,'offer:'||o.id::text,o.published_at
 from hotel_private.push_devices d join hotel_private.offer_subscriptions s on s.company_id=d.company_id and s.property_id=d.property_id and s.user_id=d.user_id
 join hotel_private.special_offers o on o.company_id=d.company_id and o.property_id=d.property_id
 join hotel_private.rate_plans rp on rp.company_id=o.company_id and rp.property_id=o.property_id and rp.id=o.rate_plan_id
 join public.hotel_properties pr on pr.company_id=d.company_id and pr.id=d.property_id
 where d.offer_enabled and o.published_at>=greatest(d.registered_at,s.subscribed_at) and o.published_at>=clock_timestamp()-interval '1 day'
 and o.withdrawn_at is null and o.ends_at>clock_timestamp() and rp.active and rp.currency=pr.currency and rp.valid_to>=(now() at time zone pr.time_zone)::date
 ), picked as (
 select x.device_id,x.event_key from candidates x join hotel_private.push_devices d on d.id=x.device_id
 join auth.users u on u.id=d.user_id and u.email_confirmed_at is not null
 join public.hotel_properties pr on pr.company_id=d.company_id and pr.id=d.property_id and pr.active
 join public.hotel_companies co on co.id=d.company_id and co.active
 where d.active and d.expires_at>clock_timestamp() and hotel_private.valid_push_endpoint(d.endpoint)
 and not exists(select 1 from hotel_private.push_attempts a where a.device_id=x.device_id and a.event_key=x.event_key)
 order by x.event_at,x.event_key,x.device_id limit 1 for update of d skip locked
 ), inserted as (
 insert into hotel_private.push_attempts(device_id,event_key) select x.device_id,x.event_key from picked x on conflict do nothing returning push_attempts.attempt_id,push_attempts.device_id
 )
 select i.attempt_id,d.endpoint from inserted i join hotel_private.push_devices d on d.id=i.device_id;
end $$;
create function hotel_push_delivery.finish(job uuid,outcome text)
returns boolean language plpgsql security definer set search_path='' as $$
declare device uuid;
begin
 if outcome is null or outcome not in ('accepted','failed','uncertain','expired') then raise exception 'invalid_outcome' using errcode='22023'; end if;
 update hotel_private.push_attempts a set status=outcome,finished_at=clock_timestamp() where a.attempt_id=job and a.status='attempted' returning a.device_id into device;
 if not found then return false; end if;
 if outcome='expired' then update hotel_private.push_devices d set active=false where d.id=device; end if;
 return true;
end $$;
revoke all on function hotel_push_delivery.take_one(),hotel_push_delivery.finish(uuid,text) from public,anon,authenticated;
grant execute on function hotel_push_delivery.take_one(),hotel_push_delivery.finish(uuid,text) to hotel_push_worker;
commit;

begin;
create table hotel_private.hotel_showcase(property_id uuid primary key references public.hotel_properties(id),description text not null check(length(description)<=800),facilities text not null check(length(facilities)<=400));
create table hotel_private.hotel_images(id uuid primary key default gen_random_uuid(),property_id uuid not null references public.hotel_properties(id),caption text not null check(length(caption) between 1 and 100),picture text not null check(length(picture)<=240000 and picture ~ '^data:image/webp;base64,UklGR[A-Za-z0-9+/=]+$'),created_at timestamptz default now());
create index hotel_images_property on hotel_private.hotel_images(property_id,created_at);
create table hotel_private.favorite_hotels(user_id uuid references auth.users(id) on delete cascade,property_id uuid references public.hotel_properties(id),primary key(user_id,property_id));
create table hotel_private.offer_visits(offer_id uuid references hotel_private.special_offers(id),user_id uuid references auth.users(id) on delete cascade,primary key(offer_id,user_id));
create table hotel_private.offer_campaigns(offer_id uuid primary key references hotel_private.special_offers(id),send_at timestamptz not null,favorites_only boolean not null,actor uuid not null,cancelled boolean not null default false);
create table hotel_private.campaign_ticks(digest bytea primary key,expires timestamptz not null);
do $$ declare t text;begin foreach t in array array['hotel_showcase','hotel_images','favorite_hotels','offer_visits','offer_campaigns','campaign_ticks'] loop
 execute format('alter table hotel_private.%I enable row level security',t);
 execute format('revoke all on hotel_private.%I from public,anon,authenticated,service_role',t);
end loop;end $$;
alter function public.hotel_market() rename to hotel_market_148;
revoke all on function public.hotel_market_148() from public,anon,authenticated,service_role;
create function public.hotel_market() returns jsonb language sql stable security definer set search_path='' as $$
 select coalesce(jsonb_agg(h||jsonb_build_object('description',s.description,'facilities',s.facilities,'images',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'caption',i.caption) order by i.created_at,i.id) from hotel_private.hotel_images i where i.property_id=(h->>'propertyId')::uuid),'[]')) order by ord),'[]')
 from jsonb_array_elements(public.hotel_market_148()) with ordinality a(h,ord) left join hotel_private.hotel_showcase s on s.property_id=(h->>'propertyId')::uuid
$$;
create function public.hotel_market_image(photo uuid) returns text language sql stable security definer set search_path='' as $$
 select picture from hotel_private.hotel_images i join public.hotel_properties h on h.id=i.property_id and h.active join public.hotel_companies co on co.id=h.company_id and co.active left join hotel_private.property_experience e on e.property_id=h.id and e.company_id=h.company_id where i.id=photo and coalesce(e.online_booking,true)
$$;
revoke all on function public.hotel_market(),public.hotel_market_image(uuid) from public;
grant execute on function public.hotel_market(),public.hotel_market_image(uuid) to anon,authenticated;
create function public.hotel_market_guest(d jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); p uuid:=(d->>'propertyId')::uuid;
begin
 if hotel_private.portal_session(null) is distinct from 'guest' then raise insufficient_privilege;end if;
 if d->>'op'='favorite' then
 if (d->>'enabled')::boolean then
 if not exists(select from jsonb_array_elements(public.hotel_market()) x where x->>'propertyId'=p::text) then raise invalid_parameter_value;end if;
 insert into hotel_private.favorite_hotels values(u,p) on conflict do nothing;
 else delete from hotel_private.favorite_hotels where user_id=u and property_id=p;end if;
 elsif d->>'op'='visit' then
 insert into hotel_private.offer_visits select (o->>'id')::uuid,u from jsonb_array_elements(public.hotel_market()) h cross join lateral jsonb_array_elements(h->'deals') o where h->>'propertyId'=p::text on conflict do nothing;
 elsif d->>'op'='key' then
 return jsonb_build_object('key',(select public_key from hotel_private.room_push_settings where enabled));
 elsif d->>'op' is distinct from 'read' then raise invalid_parameter_value;end if;
 return jsonb_build_object('favorites',coalesce((select jsonb_agg(property_id) from hotel_private.favorite_hotels where user_id=u),'[]'));
end $$;
create function public.hotel_market_manage(c uuid,p uuid,d jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare op text:=d->>'op';oid uuid:=(d->>'offerId')::uuid;stamp timestamptz:=(d->>'sendAt')::timestamptz;
begin
 if not coalesce(hotel_private.portal_session(null) in ('platform','management') and hotel_private.branch_session(c,p,null) and hotel_private.can_publish_offer(c,p),false) then raise insufficient_privilege;end if;
 perform pg_advisory_xact_lock(hashtextextended('showcase:'||p::text,0));
 if op='save' then insert into hotel_private.hotel_showcase values(p,btrim(d->>'description'),btrim(d->>'facilities')) on conflict(property_id) do update set description=excluded.description,facilities=excluded.facilities;
 elsif op='photo' then
 if (select count(*) from hotel_private.hotel_images where property_id=p)>=10 then raise invalid_parameter_value;end if;
 insert into hotel_private.hotel_images(property_id,caption,picture) values(p,btrim(d->>'caption'),d->>'picture');
 elsif op='remove' then delete from hotel_private.hotel_images where property_id=p and id=(d->>'photo')::uuid;
 elsif op in ('schedule','cancel') then
 if not exists(select from hotel_private.special_offers o where o.company_id=c and o.property_id=p and o.id=oid and o.withdrawn_at is null and o.ends_at>now() and (op='cancel' or (stamp>=now() and stamp+interval '15 minutes'<o.ends_at))) then raise invalid_parameter_value;end if;
 if op='cancel' then update hotel_private.offer_campaigns set cancelled=true where offer_id=oid;
 else insert into hotel_private.offer_campaigns values(oid,stamp,(d->>'favoritesOnly')::boolean,auth.uid(),false)
 on conflict(offer_id) do update set send_at=excluded.send_at,favorites_only=excluded.favorites_only,actor=excluded.actor,cancelled=false where offer_campaigns.send_at>now();
 if not found then raise invalid_parameter_value;end if;end if;
 elsif op is distinct from 'read' then raise invalid_parameter_value;end if;
 return jsonb_build_object('description',(select description from hotel_private.hotel_showcase where property_id=p),'facilities',(select facilities from hotel_private.hotel_showcase where property_id=p),
 'photos',coalesce((select jsonb_agg(jsonb_build_object('id',i.id,'caption',i.caption) order by i.created_at) from hotel_private.hotel_images i where property_id=p),'[]'),
 'stats',coalesce((select jsonb_agg(x order by x.published desc) from (
 select o.id,o.title,o.published_at published,o.ends_at ends,o.withdrawn_at withdrawn,r.currency,k.send_at scheduled,k.cancelled,k.favorites_only favorites,
 (select count(*) from hotel_private.offer_visits where offer_id=o.id) visitors,
 (select count(*) from hotel_private.web_requests w where w.promotion=o.id and w.company_id=c and w.property_id=p and w.decision='confirmed') bookings,
 (select count(*) from hotel_private.push_attempts a where a.event_key='campaign:'||o.id::text and a.status='accepted') accepted,
 (select coalesce(sum(case when e.kind='receipt' then e.amount_minor else -e.amount_minor end),0) from hotel_private.web_requests w join hotel_private.reservation_settlement_entries e on e.reservation_id=w.reservation and e.company_id=c and e.property_id=p and e.currency=r.currency where w.promotion=o.id and w.company_id=c and w.property_id=p and e.reversal_of is null and not exists(select from hotel_private.reservation_settlement_entries v where v.reversal_of=e.id)) net
 from hotel_private.special_offers o join hotel_private.rate_plans r on r.id=o.rate_plan_id left join hotel_private.offer_campaigns k on k.offer_id=o.id where o.company_id=c and o.property_id=p order by o.published_at desc limit 100) x),'[]'));
end $$;
revoke all on function public.hotel_market_guest(jsonb),public.hotel_market_manage(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.hotel_market_guest(jsonb),public.hotel_market_manage(uuid,uuid,jsonb) to authenticated;
-- Single-use scheduler ticket. Neither the Vault key nor a service token is sent by cron.
create function public.hotel_campaign_claim(ticket text) returns jsonb language plpgsql security definer set search_path='' as $$
declare cfg hotel_private.room_push_settings; material text; batch jsonb;
begin
 delete from hotel_private.campaign_ticks where digest=sha256(convert_to(ticket,'UTF8')) and expires>clock_timestamp();
 if not found then raise insufficient_privilege;end if;
 select * into cfg from hotel_private.room_push_settings where enabled;
 if not found then return '{"attempts":[]}'::jsonb;end if;
 with eligible as (
 select d.id device_id,k.offer_id from hotel_private.push_devices d
 join auth.users u on u.id=d.user_id and u.email_confirmed_at is not null and u.deleted_at is null and not u.is_anonymous and (u.banned_until is null or u.banned_until<=now())
 join hotel_private.market_consent m on m.user_id=d.user_id and m.enabled
 cross join lateral (
 select a.offer_id from hotel_private.offer_campaigns a join hotel_private.special_offers o on o.id=a.offer_id
 join public.hotel_properties h on h.id=o.property_id and h.company_id=o.company_id and h.active
 join public.hotel_companies co on co.id=h.company_id and co.active
 join hotel_private.rate_plans r on r.id=o.rate_plan_id and r.active and r.currency=h.currency and r.valid_to>=(now() at time zone h.time_zone)::date
 where not a.cancelled and a.send_at between greatest(now()-interval '24 hours',d.registered_at,m.changed_at) and now()
 and o.withdrawn_at is null and o.ends_at>now() and not exists(select from hotel_private.property_experience e where e.property_id=h.id and not e.online_booking)
 and (not a.favorites_only or exists(select from hotel_private.favorite_hotels f where f.property_id=h.id and f.user_id=u.id))
 and not exists(select from hotel_private.push_attempts pa where pa.device_id=d.id and pa.event_key='campaign:'||a.offer_id::text)
 order by a.send_at,a.offer_id limit 1) k
 where d.active and d.offer_enabled and not d.hr_enabled and d.expires_at>now() and hotel_private.valid_push_endpoint(d.endpoint)
 and not exists(select from hotel_private.push_attempts pa where pa.device_id=d.id and pa.event_key like 'campaign:%' and pa.attempted_at>now()-interval '24 hours')
 order by d.id limit 40 for update of d skip locked
 ), claimed as (
 insert into hotel_private.push_attempts(device_id,event_key) select device_id,'campaign:'||offer_id::text from eligible on conflict do nothing returning attempt_id,device_id)
 select jsonb_agg(jsonb_build_object('id',a.attempt_id,'endpoint',d.endpoint)) into batch from claimed a join hotel_private.push_devices d on d.id=a.device_id;
 if batch is null then return '{"attempts":[]}'::jsonb;end if;
 execute 'select decrypted_secret from vault.decrypted_secrets where id=$1' into strict material using cfg.vault_secret_id;
 return jsonb_build_object('attempts',batch,'privateJwk',material::jsonb,'publicKey',cfg.public_key,'contact',cfg.contact);
end $$;
create function public.hotel_campaign_finish(attempt uuid,outcome text) returns boolean language plpgsql security definer set search_path='' as $$
begin
 if not exists(select from hotel_private.push_attempts where attempt_id=attempt and event_key like 'campaign:%') then return false;end if;
 return hotel_push_delivery.finish(attempt,outcome);
end $$;
revoke all on function public.hotel_campaign_claim(text),public.hotel_campaign_finish(uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.hotel_campaign_claim(text),public.hotel_campaign_finish(uuid,text) to service_role;
notify pgrst,'reload schema';
commit;

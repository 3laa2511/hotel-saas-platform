-- B1.3h: private email dispatch lifecycle. No provider or scheduled job is enabled.
begin;
alter table hotel_private.customer_email_outbox drop constraint customer_email_outbox_status_check;
alter table hotel_private.customer_email_outbox
 add column attempt_count integer not null default 0 check(attempt_count between 0 and 5),
 add column available_at timestamptz not null default clock_timestamp(),
 add column lease_token uuid,
 add column lease_until timestamptz,
 add column accepted_at timestamptz,
 add column provider_reference text,
 add column outcome_code text,
 add constraint customer_email_outbox_status_check check(status in ('pending','suppressed','leased','dispatching','accepted','failed','uncertain')),
 add constraint customer_email_outbox_lease_check check((status in ('leased','dispatching'))=(lease_token is not null and lease_until is not null)),
 add constraint customer_email_outbox_accept_check check((status='accepted')=(accepted_at is not null and provider_reference is not null));
create index hotel_email_pending_idx on hotel_private.customer_email_outbox(available_at,queued_at,id) where status='pending';
-- Private eligibility lookup: never expose the resolved recipient in client-facing RPCs.
create function hotel_private.resolve_email_job(job uuid)
returns jsonb language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('recipient',u.email,'hotel',pr.name,'category',q.category,'kind',coalesce(e.kind,'offer'),'offerTitle',o.title)
 from hotel_private.customer_email_outbox q
 join hotel_private.customer_notification_preferences pref on pref.company_id=q.company_id and pref.property_id=q.property_id and pref.user_id=q.user_id
 join auth.users u on u.id=q.user_id and u.email_confirmed_at is not null and u.email is not null
 join public.hotel_properties pr on pr.company_id=q.company_id and pr.id=q.property_id and pr.active
 join public.hotel_companies co on co.id=pr.company_id and co.active
 left join hotel_private.customer_booking_events e on q.category='booking' and e.company_id=q.company_id and e.property_id=q.property_id and e.event_key=q.event_key
 left join hotel_private.customer_reservation_links l on l.company_id=e.company_id and l.property_id=e.property_id and l.reservation_id=e.reservation_id and l.user_id=q.user_id and l.revoked_at is null
 left join hotel_private.reservations b on b.id=l.reservation_id and b.company_id=l.company_id and b.property_id=l.property_id
 left join hotel_private.special_offers o on q.category='offer' and o.company_id=q.company_id and o.property_id=q.property_id and 'offer:'||o.id::text=q.event_key
 left join hotel_private.offer_subscriptions s on s.company_id=o.company_id and s.property_id=o.property_id and s.user_id=q.user_id
 left join hotel_private.rate_plans rp on rp.company_id=o.company_id and rp.property_id=o.property_id and rp.id=o.rate_plan_id
 where q.id=job and (
 (q.category='booking' and pref.booking_email_since is not null and l.user_id is not null
  and lower(btrim(u.email))=b.guest_email and e.event_at>=greatest(pref.booking_email_since,l.linked_at)
  and e.kind in ('confirmed','cancelled','expired','room_changed','dates_changed','date_request_approved','date_request_rejected'))
 or (q.category='offer' and pref.offer_email_since is not null and s.user_id is not null and o.published_at>=greatest(pref.offer_email_since,s.subscribed_at)
  and o.withdrawn_at is null and o.ends_at>clock_timestamp() and rp.active and rp.currency=pr.currency and rp.valid_to>=(now() at time zone pr.time_zone)::date))
$$;
-- Worker-only; return lease references, not addresses. Recovery distinguishes unstarted from ambiguous sends.
create function hotel_private.lease_email_jobs(batch_size integer default 20,category_filter text default null)
returns table(job_id uuid,token uuid) language plpgsql security invoker set search_path='' as $$
begin
 if batch_size is null or batch_size not between 1 and 100 or (category_filter is not null and category_filter not in ('booking','offer')) then raise exception 'invalid_batch' using errcode='22023'; end if;
 update hotel_private.customer_email_outbox q set status='pending',lease_token=null,lease_until=null where q.status='leased' and q.lease_until<=clock_timestamp();
 update hotel_private.customer_email_outbox q set status='uncertain',outcome_code='dispatch_timeout',lease_token=null,lease_until=null where q.status='dispatching' and q.lease_until<=clock_timestamp();
 return query with picked as (
 select q.id from hotel_private.customer_email_outbox q where q.status='pending' and q.available_at<=clock_timestamp() and q.attempt_count<5 and (category_filter is null or q.category=category_filter)
 order by q.available_at,q.queued_at,q.id limit batch_size for update skip locked
 ) update hotel_private.customer_email_outbox q set status='leased',lease_token=gen_random_uuid(),lease_until=clock_timestamp()+interval '2 minutes'
 from picked x where q.id=x.id returning q.id,q.lease_token;
end $$;
create function hotel_private.begin_email_dispatch(job uuid,token uuid)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare q hotel_private.customer_email_outbox%rowtype; payload jsonb;
begin
 select * into q from hotel_private.customer_email_outbox x where x.id=job and x.status='leased' and x.lease_token=token and x.lease_until>clock_timestamp() for update;
 if not found then return null; end if;
 payload:=hotel_private.resolve_email_job(job);
 if payload is null then
  update hotel_private.customer_email_outbox x set status='suppressed',outcome_code='eligibility_lost',lease_token=null,lease_until=null where x.id=job;
  return null;
 end if;
 update hotel_private.customer_email_outbox x set status='dispatching',attempt_count=attempt_count+1,lease_until=clock_timestamp()+interval '2 minutes' where x.id=job;
 return payload||jsonb_build_object('idempotencyKey','hotel-email-'||job::text);
end $$;
-- Accepted means provider acknowledged acceptance, NOT inbox delivery.
-- Retry only on explicit provider rejection with no acceptance (e.g. verified throttling).
create function hotel_private.finish_email_dispatch(job uuid,token uuid,outcome text,reference text default null)
returns boolean language plpgsql security invoker set search_path='' as $$
declare q hotel_private.customer_email_outbox%rowtype;
begin
 if outcome is null or outcome not in ('accepted','retryable_rejection','permanent_rejection','ambiguous')
 or (outcome='accepted' and (reference is null or length(reference) not between 1 and 200 or reference !~ '^[A-Za-z0-9_.:-]+$'))
 or (outcome<>'accepted' and reference is not null) then raise exception 'invalid_outcome' using errcode='22023'; end if;
 select * into q from hotel_private.customer_email_outbox x where x.id=job and x.status='dispatching' and x.lease_token=token and x.lease_until>clock_timestamp() for update;
 if not found then return false; end if;
 update hotel_private.customer_email_outbox x set status=case
  when outcome='accepted' then 'accepted' when outcome='ambiguous' then 'uncertain'
  when outcome='retryable_rejection' and q.attempt_count<5 then 'pending' else 'failed' end,
 outcome_code=outcome,provider_reference=reference,accepted_at=case when outcome='accepted' then clock_timestamp() end,
 available_at=case when outcome='retryable_rejection' then clock_timestamp()+make_interval(mins=>power(2,q.attempt_count)::integer) else x.available_at end,
 lease_token=null,lease_until=null where x.id=job;
 return true;
end $$;
revoke all on function hotel_private.resolve_email_job(uuid),hotel_private.lease_email_jobs(integer,text),hotel_private.begin_email_dispatch(uuid,uuid),hotel_private.finish_email_dispatch(uuid,uuid,text,text) from public,anon,authenticated;
commit;

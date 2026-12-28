begin;
-- Explicit, per-hotel opt-in for future bookings; no backfill or phone-only ownership.
alter table hotel_private.guest_account_preferences
 add column autolink_email text,
 add column autolink_since timestamptz,
 add constraint guest_autolink_pair check((autolink_email is null)=(autolink_since is null));
create index guest_account_autolink on hotel_private.guest_account_preferences(company_id,property_id,autolink_email,phone) where autolink_email is not null;
create table hotel_private.guest_returning_link_events(
 reservation_id uuid primary key references hotel_private.customer_reservation_links(reservation_id),
 company_id uuid not null, property_id uuid not null,
 user_id uuid not null, actor_id uuid not null, consent_revision integer not null,
 linked_at timestamptz not null default clock_timestamp(),
 foreign key(company_id,property_id,reservation_id) references hotel_private.reservations(company_id,property_id,id)
);
alter table hotel_private.guest_returning_link_events enable row level security;
revoke all on hotel_private.guest_returning_link_events from public,anon,authenticated,service_role;
create or replace function hotel_private.my_guest_profile(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 actor uuid:=auth.uid(); saved hotel_private.guest_account_preferences; latest hotel_private.reservations;
 total integer; mailbox text;
begin
 if actor is null or hotel_private.portal_session(null) is distinct from 'guest'
 or not exists(select from public.hotel_properties h join public.hotel_companies co on co.id=h.company_id
 where h.company_id=c and h.id=p and h.active and co.active) then raise insufficient_privilege;end if;
 if d->>'op' is null or d->>'op' not in ('read','save') then raise invalid_parameter_value;end if;
 select r.* into latest from hotel_private.customer_reservation_links l
 join hotel_private.reservations r on r.id=l.reservation_id
 where l.user_id=actor and l.company_id=c and l.property_id=p and l.revoked_at is null
 order by l.linked_at desc,l.reservation_id limit 1 for share of l;
 if not found then
   if d->>'op'='save' then raise insufficient_privilege; end if;
   return jsonb_build_object('linked',false);
 end if;
 select lower(btrim(email)) into mailbox from auth.users where id=actor and email_confirmed_at is not null
 and deleted_at is null and not is_anonymous and (banned_until is null or banned_until<=now());
 if d->>'op'='save' then
   if (d-array['op','name','phone','language','share','autoLink','revision'])<>'{}'::jsonb
    or (d ? 'autoLink' and jsonb_typeof(d->'autoLink') is distinct from 'boolean')
    or (coalesce((d->>'autoLink')::boolean,false) and mailbox is null)
    or jsonb_typeof(d->'share') is distinct from 'boolean' or coalesce((d->>'revision')::integer,-1)<0
    then raise invalid_parameter_value;end if;
   if (d->>'revision')::integer=0 then
     insert into hotel_private.guest_account_preferences(company_id,property_id,user_id,full_name,phone,language,share_at_desk,revision,autolink_email,autolink_since)
     values(c,p,actor,btrim(d->>'name'),d->>'phone',d->>'language',(d->>'share')::boolean,1,case when (d->>'autoLink')::boolean then mailbox end,case when (d->>'autoLink')::boolean then clock_timestamp() end) on conflict do nothing;
   else
     update hotel_private.guest_account_preferences set full_name=btrim(d->>'name'),phone=d->>'phone',
       language=d->>'language',
       autolink_since=case when (d->>'autoLink')::boolean then case when autolink_email=mailbox and phone=d->>'phone' then autolink_since else clock_timestamp() end end,
       autolink_email=case when (d->>'autoLink')::boolean then mailbox end,
       share_at_desk=(d->>'share')::boolean,revision=revision+1,updated_at=clock_timestamp()
     where company_id=c and property_id=p and user_id=actor and revision=(d->>'revision')::integer;
   end if;
   if not found then raise exception 'profile_changed' using errcode='23505';end if;
 end if;
 select * into saved from hotel_private.guest_account_preferences where company_id=c and property_id=p and user_id=actor;
 select count(*) into total from hotel_private.customer_reservation_links where user_id=actor and company_id=c and property_id=p and revoked_at is null;
 return jsonb_build_object('linked',true,'name',coalesce(saved.full_name,latest.guest_name),
 'phone',coalesce(saved.phone,latest.guest_phone,''),'email',mailbox,'language',coalesce(saved.language,'ar'),
 'share',coalesce(saved.share_at_desk,false),'autoLink',coalesce(saved.autolink_email=mailbox,false),'revision',coalesce(saved.revision,0),'bookings',total);
end $$;
-- No guest lookup oracle: a non-match returns false without candidate details.
-- Existing invitations/links are never replaced. Lock the reservation and consent.
create function hotel_private.link_returning_guest(c uuid,p uuid,rid uuid,addr text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare b hotel_private.reservations; chosen hotel_private.guest_account_preferences; linked hotel_private.customer_reservation_links; tel text;
begin
 if auth.uid() is null or not coalesce(hotel_private.portal_session(null) in ('platform','management','staff'),false)
 or not coalesce(hotel_private.branch_session(c,p,null) and hotel_private.can_manage_stays(c,p),false)
 then raise insufficient_privilege;end if;
 if addr is null or length(addr)>254 or addr !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then raise invalid_parameter_value;end if;
 select * into strict b from hotel_private.reservations where company_id=c and property_id=p and id=rid for update;
 if b.status<>'confirmed' or (b.guest_email is not null and lower(b.guest_email)<>addr)
 or exists(select from hotel_private.reservation_group_members where reservation_id=rid)
 or exists(select from hotel_private.reservation_stays where reservation_id=rid and checked_out_at is not null)
 then raise invalid_parameter_value;end if;
 tel:=regexp_replace(translate(b.guest_phone,'٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹','01234567890123456789'),'[ ()-]','','g');
 if tel is null or tel !~ '^[+]?[0-9]{7,15}$' then return jsonb_build_object('linked',false);end if;
 begin
 select a.* into strict chosen from hotel_private.guest_account_preferences a
 join auth.users u on u.id=a.user_id and lower(btrim(u.email))=addr and u.email_confirmed_at is not null
 and u.deleted_at is null and not u.is_anonymous and (u.banned_until is null or u.banned_until<=now())
 where a.company_id=c and a.property_id=p and a.phone=tel and a.autolink_email=addr and a.autolink_since<=b.created_at
 and exists(select from hotel_private.customer_reservation_links x where x.company_id=c and x.property_id=p
 and x.user_id=a.user_id and x.revoked_at is null and x.reservation_id<>rid)
 for share of a,u;
 exception when no_data_found or too_many_rows then return jsonb_build_object('linked',false);end;
 select * into linked from hotel_private.customer_reservation_links where reservation_id=rid for update;
 if found then return jsonb_build_object('linked',coalesce(linked.user_id=chosen.user_id and linked.revoked_at is null,false));end if;
 insert into hotel_private.customer_reservation_links(company_id,property_id,reservation_id,token_hash,expires_at,issued_by,user_id,linked_at)
 values(c,p,rid,sha256(convert_to(gen_random_uuid()::text,'UTF8')),now(),auth.uid(),chosen.user_id,clock_timestamp())
 on conflict(reservation_id) do nothing;
 if not found then return jsonb_build_object('linked',false);end if;
 update hotel_private.reservations set guest_email=addr where id=rid and guest_email is null;
 insert into hotel_private.guest_returning_link_events(reservation_id,company_id,property_id,user_id,actor_id,consent_revision)
 values(rid,c,p,chosen.user_id,auth.uid(),chosen.revision);
 return jsonb_build_object('linked',true);
end $$;
revoke all on function hotel_private.link_returning_guest(uuid,uuid,uuid,text) from public,anon,authenticated,service_role;
create or replace function hotel_private.booking_cashier(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 a uuid:=auth.uid(); op text:=d->>'op'; rid uuid:=(d->>'reservationId')::uuid;
 req uuid:=(d->>'requestId')::uuid; b hotel_private.reservations;
 net text:=d->>'network'; payment text:=d->>'method'; addr text:=lower(btrim(d->>'email'));
 summary jsonb; entry uuid; prior uuid; sid uuid; cur text; desk boolean;
begin
 if not coalesce(hotel_private.branch_session(c,p,null),false) then raise insufficient_privilege;end if;
 desk:=coalesce(hotel_private.can_manage_stays(c,p),false);
 if op='access' then return jsonb_build_object('reception',desk);end if;
 if op='linkExisting' then return hotel_private.link_returning_guest(c,p,rid,addr);end if;
 if not desk and not coalesce(hotel_private.operational_finance_manager(c,p),false) then raise insufficient_privilege;end if;
 select currency into strict cur from public.hotel_properties where id=p and company_id=c and active;
 if op='collect' then
  if req is null or (d->>'amountMinor')::bigint<=0 or d->>'currency' is distinct from cur
    or (payment='externalCard' and coalesce(net,'') not in ('mada','visa','mastercard','other'))
    or (payment is distinct from 'externalCard' and net is not null)
  then raise invalid_parameter_value;end if;
  perform pg_advisory_xact_lock(hashtextextended('settlement:'||c::text||':'||p::text||':'||req::text,0));
  select id into prior from hotel_private.reservation_settlement_entries where company_id=c and property_id=p and request_id=req;
 end if;
 if op in ('collect','invite') then
  select * into strict b from hotel_private.reservations where company_id=c and property_id=p and id=rid for update;
 else
  select * into strict b from hotel_private.reservations where company_id=c and property_id=p and id=rid;
 end if;
 if exists(select from hotel_private.reservation_group_members where reservation_id=rid) then raise invalid_parameter_value;end if;
 if op='invite' then
  if not desk then raise insufficient_privilege;end if;
  if b.status<>'confirmed' or addr is null or length(addr)>254 or addr !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
   or (b.guest_email is not null and b.guest_email<>addr)
   or exists(select from hotel_private.reservation_stays where reservation_id=rid and checked_out_at is not null)
   then raise invalid_parameter_value;end if;
  update hotel_private.reservations set guest_email=addr where id=rid and guest_email is null;
  return jsonb_build_object('code',hotel_private.issue_booking_claim(c,p,rid));
 end if;
 select id into sid from hotel_private.cashier_shifts where company_id=c and property_id=p and actor=a and currency=cur and closed_at is null;
 summary:=hotel_private.settlement_summary_internal(c,p,rid);
 if summary is null then raise invalid_parameter_value;end if;
 if op='collect' then
  if prior is null then
   if b.status<>'confirmed' or sid is null or sid is distinct from (d->>'shiftId')::uuid or
    (summary->>'dueMinor')::bigint is distinct from (d->>'expectedDue')::bigint or summary->>'dueMinor' is null then raise invalid_parameter_value;end if;
   perform 1 from hotel_private.cashier_shifts where id=sid and closed_at is null for update;
   if not found then raise invalid_parameter_value;end if;
  elsif (select network from hotel_private.receipt_networks where entry_id=prior) is distinct from net then raise invalid_parameter_value;
  end if;
  entry:=hotel_private.record_reservation_settlement(c,p,rid,req,'receipt',(d->>'amountMinor')::bigint,cur,payment,d->>'reference');
  if prior is null and net is not null then insert into hotel_private.receipt_networks values(entry,net);end if;
  summary:=hotel_private.settlement_summary_internal(c,p,rid);
 elsif op is distinct from 'balance' then raise invalid_parameter_value;end if;
 return jsonb_build_object('id',rid,'guest',b.guest_name,'status',b.status,'shiftId',sid,'summary',summary,'entryId',entry,
 'linked',exists(select from hotel_private.customer_reservation_links where reservation_id=rid and user_id is not null and revoked_at is null),
 'receipts',coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'method',e.method,'network',n.network,
 'amount',e.amount_minor,'reference',e.external_reference,'at',e.recorded_at,'kind',e.kind) order by e.recorded_at desc)
 from hotel_private.reservation_settlement_entries e left join hotel_private.receipt_networks n on n.entry_id=e.id
 where e.company_id=c and e.property_id=p and e.reservation_id=rid and e.reversal_of is null
 and not exists(select from hotel_private.reservation_settlement_entries z where z.reversal_of=e.id)),'[]'::jsonb));
end $$;
-- Use role eligibility without requiring an interactive session in the push worker. All room-work callers retain their branch guard.
create or replace function hotel_private.room_service_eligible(c uuid,p uuid,u uuid,k text)
returns boolean language sql stable security invoker set search_path='' as $$
 select hotel_private.workforce_grant_eligible(c,p,u) and case k
 when 'cleaning' then hotel_private.eligible_cleaner(c,p,u)
 when 'repair' then exists(select from public.hotel_limited_grants g
 where g.company_id=c and g.property_id=p and g.user_id=u and g.subject_id=u and g.role='maintenance'
 and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
 when 'delivery' then hotel_private.eligible_cleaner(c,p,u) or exists(
 select from public.hotel_department_grants g join public.hotel_departments d on d.company_id=g.company_id and d.property_id=g.property_id and d.id=g.department_id
 where g.company_id=c and g.property_id=p and g.user_id=u and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) and d.active
 and d.code in ('frontOffice','guestRelations','foodBeverage') and public.hotel_department_role_matches(d.code,g.role))
 when 'other' then true else false end
$$;

create or replace function hotel_push_delivery.take_one()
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
 union all
 select d.id,'hr:shiftPublished:'||s.id::text,s.created_at from hotel_private.push_devices d join hotel_private.workforce_shifts s on s.company_id=d.company_id and s.property_id=d.property_id and s.worker_id=d.user_id
 where d.hr_enabled and s.version=1 and not s.cancelled and s.ends_at>clock_timestamp() and s.created_at>=greatest(d.registered_at,clock_timestamp()-interval '1 day') and hotel_private.workforce_eligible(d.company_id,d.property_id,d.user_id)
 union all
 select d.id,'hr:shiftChanged:'||s.id::text||':'||e.next_version::text,e.occurred_at from hotel_private.push_devices d join hotel_private.workforce_shifts s on s.company_id=d.company_id and s.property_id=d.property_id and s.worker_id=d.user_id join hotel_private.workforce_shift_changes e on e.shift_id=s.id and e.next_version=s.version
 where d.hr_enabled and e.occurred_at>=greatest(d.registered_at,clock_timestamp()-interval '1 day') and hotel_private.workforce_eligible(d.company_id,d.property_id,d.user_id)
 union all
 select d.id,'hr:timeOff:'||x.id::text||':'||x.status,coalesce(x.cancelled_at,x.decided_at) from hotel_private.push_devices d join hotel_private.workforce_time_off x on x.company_id=d.company_id and x.property_id=d.property_id and x.worker_id=d.user_id
 where d.hr_enabled and x.status in ('approved','rejected','cancelled') and coalesce(x.cancelled_at,x.decided_at)>=greatest(d.registered_at,clock_timestamp()-interval '1 day') and hotel_private.workforce_eligible(d.company_id,d.property_id,d.user_id)
 union all
 select d.id,'hr:swapPeer:'||x.id::text,x.created_at from hotel_private.push_devices d join hotel_private.workforce_swaps x on x.company_id=d.company_id and x.property_id=d.property_id and x.peer_id=d.user_id
 where d.hr_enabled and x.status='pendingPeer' and not hotel_private.workforce_swap_stale(x.id,clock_timestamp()) and x.created_at>=greatest(d.registered_at,clock_timestamp()-interval '1 day') and hotel_private.workforce_eligible(d.company_id,d.property_id,d.user_id)
 union all
 select d.id,'hr:swap:'||x.id::text||':'||x.status,coalesce(x.manager_at,x.peer_at) from hotel_private.push_devices d join hotel_private.workforce_swaps x on x.company_id=d.company_id and x.property_id=d.property_id and d.user_id in (x.requester_id,x.peer_id)
 where d.hr_enabled and x.status in ('approved','rejected') and coalesce(x.manager_at,x.peer_at)>=greatest(d.registered_at,clock_timestamp()-interval '1 day') and hotel_private.workforce_eligible(d.company_id,d.property_id,d.user_id)
 union all
 select d.id,'hr:correction:'||x.id::text||':'||x.status,x.decided_at from hotel_private.push_devices d join hotel_private.workforce_corrections x on x.company_id=d.company_id and x.property_id=d.property_id and x.worker_id=d.user_id
 where d.hr_enabled and x.status in ('approved','rejected') and x.decided_at>=greatest(d.registered_at,clock_timestamp()-interval '1 day') and hotel_private.workforce_eligible(d.company_id,d.property_id,d.user_id)
 union all
 select d.id,'room:assigned:'||j.id::text,j.assigned_at
 from hotel_private.push_devices d join hotel_private.room_service_jobs j
 on j.company_id=d.company_id and j.property_id=d.property_id and j.assignee=d.user_id
 where d.hr_enabled and j.status='assigned' and j.assigned_at>=greatest(d.registered_at,clock_timestamp()-interval '1 day')
 and hotel_private.room_service_eligible(d.company_id,d.property_id,d.user_id,j.kind)
 and (j.reservation_id is null or exists(select from hotel_private.reservation_stays s
 where s.reservation_id=j.reservation_id and s.room_id=j.room_id and s.checked_out_at is null))
 ), picked as (
 select x.device_id,x.event_key from candidates x join hotel_private.push_devices d on d.id=x.device_id
 join auth.users u on u.id=d.user_id and u.email_confirmed_at is not null and u.deleted_at is null and not u.is_anonymous and (u.banned_until is null or u.banned_until<=now())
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
notify pgrst,'reload schema';
commit;

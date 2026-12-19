begin;
alter table hotel_private.rooms add column desk_revision integer not null default 0, add column desk_paused boolean not null default false;
alter table hotel_private.room_setup_log add column details jsonb;
create table hotel_private.web_requests(
 id uuid primary key default gen_random_uuid(), company_id uuid not null,property_id uuid not null,
 customer uuid not null,guest text not null check(length(guest) between 1 and 100), email text not null,
 arrival date not null,departure date not null, adults int not null,children int not null,
 plan_id uuid not null,total bigint not null,currency text not null,
 created_at timestamptz not null default now(), decision text not null default 'pending' check(decision in ('pending','declined','confirmed')),
 reviewer uuid, reservation uuid unique references hotel_private.reservations(id),
 foreign key(company_id,property_id,plan_id) references hotel_private.rate_plans(company_id,property_id,id)
);
create index web_queue on hotel_private.web_requests(company_id,property_id,decision,created_at);
create index web_customer on hotel_private.web_requests(customer,created_at);
alter table hotel_private.web_requests enable row level security;
revoke all on hotel_private.web_requests from public,anon,authenticated;

create function hotel_private.web_booking(c uuid,p uuid,d jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); mail text; cur text; today date; a date:=(d->>'arrival')::date; b date:=(d->>'departure')::date;
 ad int:=(d->>'adults')::int; ch int:=(d->>'children')::int; offers jsonb; chosen jsonb;
begin
 if not hotel_private.branch_session(c,p,null) then raise insufficient_privilege; end if;
 select email into strict mail from auth.users where id=u and email_confirmed_at is not null and email is not null;
 select h.currency,(now() at time zone h.time_zone)::date into strict cur,today from public.hotel_properties h join public.hotel_companies co on co.id=h.company_id where h.id=p and co.id=c and co.active and h.active;
 if d->>'action' in ('webSearch','webSubmit') then
  if not coalesce(hotel_private.valid_stay(c,p,a,b,ad,ch),false) then raise invalid_parameter_value; end if;
  select jsonb_agg(jsonb_build_object('id',r.id,'name',t.name||' · '||r.name,'total',r.nightly_minor*(b-a)+round(r.nightly_minor::numeric*(b-a)*r.tax_bps/10000))) into offers
  from hotel_private.rate_plans r join hotel_private.room_types t on t.id=r.room_type_id and t.active
  join hotel_private.rate_submissions s on s.plan_id=r.id
  where r.company_id=c and r.property_id=p and r.active and r.currency=cur and r.valid_from<=a and r.valid_to>=b-1
  and b-a between r.min_nights and r.max_nights and t.max_occupancy>=ad+ch
  and exists(select from hotel_private.rooms x where x.room_type_id=t.id and x.inventory_status='active' and x.capacity>=ad+ch
    and not exists(select from hotel_private.room_nights n where n.room_id=x.id and n.night>=a and n.night<b));
  if d->>'action'='webSubmit' then
   select value into strict chosen from jsonb_array_elements(offers) where value->>'id'=d->>'planId' and value->>'total'=d->>'total' and cur=d->>'currency';
   perform pg_advisory_xact_lock(hashtextextended(u::text,0));
   if (select count(*) from hotel_private.web_requests where customer=u and created_at>now()-interval '24 hours')>=10
    or exists(select from hotel_private.web_requests where customer=u and property_id=p and decision='pending' and arrival=a and departure=b) then raise invalid_parameter_value; end if;
   insert into hotel_private.web_requests(company_id,property_id,customer,guest,email,arrival,departure,adults,children,plan_id,total,currency)
   values(c,p,u,btrim(d->>'guest'),mail,a,b,ad,ch,(chosen->>'id')::uuid,(chosen->>'total')::bigint,cur);
   offers:=null;
  end if;
 end if;
 return jsonb_build_object('currency',cur,'offers',coalesce(offers,'[]'::jsonb),'requests',coalesce((select jsonb_agg(q) from
 (select w.id,w.arrival,w.departure,w.total,w.currency,w.reservation,case when w.decision='pending' and w.arrival<today then 'expired' else coalesce(v.status,w.decision) end as status
 from hotel_private.web_requests w left join hotel_private.reservations v on v.id=w.reservation where w.customer=u and w.company_id=c and w.property_id=p order by w.created_at desc limit 50) q),'[]'::jsonb));
end $$;
create function public.hotel_web_booking(c uuid,p uuid,d jsonb) returns jsonb language sql security invoker set search_path='' as $$select hotel_private.web_booking(c,p,d)$$;

alter function hotel_private.room_desk(uuid,uuid,jsonb) rename to room_desk_v99;
revoke all on function hotel_private.room_desk_v99(uuid,uuid,jsonb) from public,anon,authenticated;
create function hotel_private.room_desk(c uuid,p uuid,d jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare op text:=d->>'op'; cat jsonb; x hotel_private.rooms; w hotel_private.web_requests; ref uuid; rid uuid; today date; prior jsonb;
begin
 if op not in ('catalog','editRoom','pauseRoom','resumeRoom','acceptWeb','declineWeb') then return hotel_private.room_desk_v99(c,p,d); end if;
 if not hotel_private.branch_session(c,p,null) or not hotel_private.can_allocate_room(auth.uid(),c,p) then raise insufficient_privilege; end if;
 select (now() at time zone time_zone)::date into strict today from public.hotel_properties where id=p and company_id=c and active;
 if op='catalog' then
  cat:=hotel_private.room_desk_v99(c,p,d);
  return cat||jsonb_build_object('rooms',coalesce((select jsonb_agg(j||jsonb_build_object('id',r.id,'revision',r.desk_revision,'paused',r.desk_paused) order by r.code)
  from jsonb_array_elements(cat->'rooms') j join hotel_private.rooms r on r.code=j->>'code' and r.property_id=p and r.company_id=c),'[]'::jsonb),
  'requests',coalesce((select jsonb_agg(q) from (select z.id,z.guest,z.arrival,z.departure,z.adults,z.children,z.total,z.currency,r.name as plan,t.name as category
  from hotel_private.web_requests z join hotel_private.rate_plans r on r.id=z.plan_id join hotel_private.room_types t on t.id=r.room_type_id
  where z.property_id=p and z.company_id=c and z.decision='pending' and z.arrival>=today order by z.created_at limit 100) q),'[]'::jsonb));
 end if;
 if op in ('acceptWeb','declineWeb') then
  select * into strict w from hotel_private.web_requests where id=(d->>'id')::uuid and company_id=c and property_id=p and decision='pending' and arrival>=today for update;
  if op='acceptWeb' then
   perform hotel_private.expire_reservation_holds(c,p);
   select a.room_id into strict rid from hotel_private.rate_plans r cross join lateral hotel_private.available_rooms(c,p,r.room_type_id,w.arrival,w.departure,w.adults,w.children) a
   where r.id=w.plan_id and r.currency=w.currency order by a.room_code limit 1;
   ref:=hotel_private.create_priced_reservation(c,p,rid,w.arrival,w.departure,w.adults,w.children,w.id,w.guest,w.email,null,'website','confirmed',w.plan_id,null,w.total);
  end if;
  update hotel_private.web_requests set decision=case when ref is null then 'declined' else 'confirmed' end,reviewer=auth.uid(),reservation=ref where id=w.id;
  return jsonb_build_object('id',coalesce(ref,w.id));
 end if;
 if op is null or not exists(select from public.hotel_property_grants g where g.user_id=auth.uid() and g.company_id=c and g.property_id=p and g.role='propertyManager'
 and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) and g.revoked_at is null) then raise insufficient_privilege; end if;
 select * into strict x from hotel_private.rooms where company_id=c and property_id=p and id=(d->>'id')::uuid and desk_revision=(d->>'revision')::int for update;
 if exists(select from hotel_private.room_nights where room_id=x.id and night>=today)
 or exists(select from hotel_private.reservation_stays where room_id=x.id and checked_out_at is null)
 or exists(select from hotel_private.maintenance_tickets where room_id=x.id and status<>'closed')
 or (op='resumeRoom' and (not x.desk_paused or x.inventory_status<>'outOfService'))
 or (op<>'resumeRoom' and (x.desk_paused or x.inventory_status<>'active')) then raise invalid_parameter_value; end if;
 prior:=to_jsonb(x);
 if op='editRoom' then
  if not exists(select from hotel_private.room_types t where t.id=x.room_type_id and t.active and t.max_occupancy>=(d->>'capacity')::int) then raise invalid_parameter_value; end if;
  update hotel_private.rooms set code=upper(btrim(d->>'code')),capacity=(d->>'capacity')::int,desk_revision=desk_revision+1 where id=x.id;
 else
  update hotel_private.rooms set desk_paused=op='pauseRoom',inventory_status=case when op='pauseRoom' then 'outOfService' else 'active' end,desk_revision=desk_revision+1 where id=x.id;
 end if;
 insert into hotel_private.room_setup_log(company_id,property_id,actor,operation,object_id,details)
 select c,p,auth.uid(),op,x.id,jsonb_build_object('before',prior,'after',to_jsonb(r)) from hotel_private.rooms r where r.id=x.id;
 return jsonb_build_object('id',x.id);
end $$;
create or replace function public.hotel_room_desk(c uuid,p uuid,d jsonb) returns jsonb language sql security invoker set search_path='' as $$select hotel_private.room_desk(c,p,d)$$;
revoke all on function hotel_private.room_desk(uuid,uuid,jsonb),hotel_private.web_booking(uuid,uuid,jsonb),public.hotel_web_booking(uuid,uuid,jsonb) from public,anon,authenticated;
grant execute on function hotel_private.room_desk(uuid,uuid,jsonb),hotel_private.web_booking(uuid,uuid,jsonb),public.hotel_web_booking(uuid,uuid,jsonb) to authenticated;
commit;

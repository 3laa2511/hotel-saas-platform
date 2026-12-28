begin;
alter table hotel_private.web_requests add column promotion uuid references hotel_private.special_offers(id), add column tender text not null default 'desk' check(tender in ('desk','transfer'));
create table hotel_private.transfer_destination(
 company_id uuid,property_id uuid,beneficiary text not null,iban text not null,actor uuid not null,updated_at timestamptz default now(),
 primary key(company_id,property_id),foreign key(company_id,property_id) references public.hotel_properties(company_id,id));
create table hotel_private.market_consent(user_id uuid primary key references auth.users(id) on delete cascade,enabled boolean not null,changed_at timestamptz not null default now());
alter table hotel_private.transfer_destination enable row level security;
alter table hotel_private.market_consent enable row level security;
revoke all on hotel_private.transfer_destination,hotel_private.market_consent from public,anon,authenticated,service_role;
create function public.hotel_platform_destination(c uuid,p uuid,d jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare account text:=upper(replace(d->>'iban',' ','')); label text:=btrim(d->>'beneficiary'); digit text; remn int:=0;
begin
 if not coalesce(hotel_private.owner_pricing(c,p),false) then raise insufficient_privilege;end if;
 if d->>'op'='save' then
 if account is null or account !~ '^[A-Z]{2}[0-9]{2}[A-Z0-9]{11,30}$' or label is null or length(label) not between 2 and 100 or label ~ '[[:cntrl:]]' then raise invalid_parameter_value;end if;
 foreach digit in array string_to_array(substr(account,5)||left(account,4),null) loop
 remn:=case when digit between '0' and '9' then (remn*10+digit::int)%97 else (remn*100+ascii(digit)-55)%97 end;
 end loop;
 if remn<>1 then raise invalid_parameter_value;end if;
 insert into hotel_private.transfer_destination values(c,p,label,account,auth.uid(),now()) on conflict(company_id,property_id) do update set beneficiary=excluded.beneficiary,iban=excluded.iban,actor=auth.uid(),updated_at=now();
 elsif d->>'op'='disable' then delete from hotel_private.transfer_destination where company_id=c and property_id=p;
 elsif d->>'op' is distinct from 'read' then raise invalid_parameter_value;end if;
 return coalesce((select jsonb_build_object('iban',iban,'beneficiary',beneficiary) from hotel_private.transfer_destination where company_id=c and property_id=p),'{}');
end $$;
revoke all on function public.hotel_platform_destination(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function public.hotel_platform_destination(uuid,uuid,jsonb) to authenticated;
create function public.hotel_market() returns jsonb language sql stable security definer set search_path='' as $$
select coalesce(jsonb_agg(x order by jsonb_array_length(x.deals) desc,x.name,x."propertyId"),'[]') from (
 select h.company_id "companyId",h.id "propertyId",coalesce(e.brand_name,h.name) name,h.currency,
 coalesce((select jsonb_agg(jsonb_build_object('title',o.title,'description',o.description,'ends',o.ends_at,'room',t.name,'start',r.valid_from,'end',r.valid_to,'min',r.min_nights,'price',z.base+round(z.base*r.tax_bps/10000),'id',o.id) order by o.discount_bps desc)
 from hotel_private.special_offers o join hotel_private.rate_plans r on r.id=o.rate_plan_id and r.active and r.company_id=h.company_id and r.property_id=h.id and r.currency=h.currency
 join hotel_private.room_types t on t.id=r.room_type_id and t.active
 cross join lateral (select r.nightly_minor-round(r.nightly_minor::numeric*o.discount_bps/10000) base) z
 where o.company_id=h.company_id and o.property_id=h.id and o.withdrawn_at is null and o.ends_at>now() and r.valid_to>=(now() at time zone h.time_zone)::date and z.base>0 and exists(select from hotel_private.rate_submissions s where s.plan_id=r.id)),'[]') deals
 from public.hotel_properties h join public.hotel_companies co on co.id=h.company_id and co.active
 left join hotel_private.property_experience e on e.company_id=h.company_id and e.property_id=h.id
 where h.active and coalesce(e.online_booking,true)
) x
$$;
revoke all on function public.hotel_market() from public;
grant execute on function public.hotel_market() to anon,authenticated;
create or replace function hotel_private.web_booking_v100(c uuid,p uuid,d jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); mail text; cur text; today date; a date:=(d->>'arrival')::date; b date:=(d->>'departure')::date;
 ad int:=(d->>'adults')::int; ch int:=(d->>'children')::int; offers jsonb; chosen jsonb;
begin
 if hotel_private.portal_session(null) is distinct from 'guest' then raise insufficient_privilege;end if;
 if d->>'action' in ('marketRead','marketConsent') then
 if d->>'action'='marketConsent' then
 insert into hotel_private.market_consent values(u,(d->>'enabled')::boolean,now()) on conflict(user_id) do update set enabled=excluded.enabled,changed_at=now();
 end if;
 return jsonb_build_object('enabled',coalesce((select enabled from hotel_private.market_consent where user_id=u),false));
 end if;
 if not hotel_private.branch_session(c,p,null) then raise insufficient_privilege; end if;
 select email into strict mail from auth.users where id=u and email_confirmed_at is not null and email is not null;
 select h.currency,(now() at time zone h.time_zone)::date into strict cur,today from public.hotel_properties h join public.hotel_companies co on co.id=h.company_id where h.id=p and co.id=c and co.active and h.active;
 if d->>'action' in ('webSearch','webSubmit') then
  if exists(select from hotel_private.property_experience where company_id=c and property_id=p and not online_booking) then raise insufficient_privilege;end if;
  if not coalesce(hotel_private.valid_stay(c,p,a,b,ad,ch),false) then raise invalid_parameter_value; end if;
  select jsonb_agg(jsonb_build_object('id',r.id,'name',t.name||' · '||r.name,'promotion',promo.id,'title',promo.title,'total',net.base+round(net.base*r.tax_bps/10000))) into offers
  from hotel_private.rate_plans r join hotel_private.room_types t on t.id=r.room_type_id and t.active
  join hotel_private.rate_submissions s on s.plan_id=r.id
  left join lateral (select o.* from hotel_private.special_offers o where o.company_id=c and o.property_id=p and o.rate_plan_id=r.id and o.withdrawn_at is null and o.ends_at>clock_timestamp() order by o.discount_bps desc,o.id limit 1) promo on true
  cross join lateral (select r.nightly_minor*(b-a)-round(r.nightly_minor::numeric*(b-a)*coalesce(promo.discount_bps,0)/10000) base) net
  where net.base>0 and r.company_id=c and r.property_id=p and r.active and r.currency=cur and r.valid_from<=a and r.valid_to>=b-1
  and b-a between r.min_nights and r.max_nights and t.max_occupancy>=ad+ch
  and exists(select from hotel_private.rooms x where x.room_type_id=t.id and x.inventory_status='active' and x.capacity>=ad+ch
    and not exists(select from hotel_private.room_nights n where n.room_id=x.id and n.night>=a and n.night<b));
  if d->>'action'='webSubmit' then
   select value into strict chosen from jsonb_array_elements(offers) where value->>'id'=d->>'planId' and value->>'total'=d->>'total' and cur=d->>'currency' and (value->>'promotion') is not distinct from (d->>'promotion');
   if d->>'tender'='transfer' and not exists(select from hotel_private.transfer_destination where company_id=c and property_id=p for share) then raise invalid_parameter_value;end if;
   perform pg_advisory_xact_lock(hashtextextended(u::text,0));
   if (select count(*) from hotel_private.web_requests where customer=u and created_at>now()-interval '24 hours')>=10
    or exists(select from hotel_private.web_requests where customer=u and property_id=p and decision='pending' and arrival=a and departure=b) then raise invalid_parameter_value; end if;
   insert into hotel_private.web_requests(company_id,property_id,customer,guest,email,arrival,departure,adults,children,plan_id,total,currency,promotion,tender)
   values(c,p,u,btrim(d->>'guest'),mail,a,b,ad,ch,(chosen->>'id')::uuid,(chosen->>'total')::bigint,cur,(chosen->>'promotion')::uuid,coalesce(d->>'tender','desk'));
   offers:=null;
  end if;
 end if;
 return jsonb_build_object('transfer',exists(select from hotel_private.transfer_destination where company_id=c and property_id=p),'currency',cur,'offers',coalesce(offers,'[]'::jsonb),'requests',coalesce((select jsonb_agg(q) from
 (select w.id,w.tender,case when w.tender='transfer' and w.decision='confirmed' and v.status='confirmed' and not exists(select from hotel_private.reservation_stays st where st.reservation_id=w.reservation and st.checked_out_at is not null) then (select jsonb_build_object('beneficiary',beneficiary,'iban',iban) from hotel_private.transfer_destination where company_id=c and property_id=p) end destination,w.arrival,w.departure,w.total,w.currency,w.reservation,case when w.decision='pending' and w.arrival<today then 'expired' else coalesce(v.status,w.decision) end as status
 from hotel_private.web_requests w left join hotel_private.reservations v on v.id=w.reservation where w.customer=u and w.company_id=c and w.property_id=p order by w.created_at desc limit 50) q),'[]'::jsonb));
end $$;
create or replace function hotel_private.room_desk_v100(c uuid,p uuid,d jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare op text:=d->>'op'; cat jsonb; x hotel_private.rooms; w hotel_private.web_requests; ref uuid; rid uuid; today date; prior jsonb;
begin
 if op not in ('catalog','editRoom','pauseRoom','resumeRoom','acceptWeb','declineWeb') then return hotel_private.room_desk_v99(c,p,d); end if;
 if not hotel_private.branch_session(c,p,null) or not hotel_private.can_allocate_room(auth.uid(),c,p) then raise insufficient_privilege; end if;
 select (now() at time zone time_zone)::date into strict today from public.hotel_properties where id=p and company_id=c and active;
 if op='catalog' then
  cat:=hotel_private.room_desk_v99(c,p,d);
  return cat||jsonb_build_object('rooms',coalesce((select jsonb_agg(j||jsonb_build_object('id',r.id,'revision',r.desk_revision,'paused',r.desk_paused) order by r.code)
  from jsonb_array_elements(cat->'rooms') j join hotel_private.rooms r on r.code=j->>'code' and r.property_id=p and r.company_id=c),'[]'::jsonb),
  'requests',coalesce((select jsonb_agg(q) from (select z.id,z.guest,z.tender,z.arrival,z.departure,z.adults,z.children,z.total,z.currency,r.name as plan,t.name as category
  from hotel_private.web_requests z join hotel_private.rate_plans r on r.id=z.plan_id join hotel_private.room_types t on t.id=r.room_type_id
  where z.property_id=p and z.company_id=c and z.decision='pending' and z.arrival>=today order by z.created_at limit 100) q),'[]'::jsonb));
 end if;
 if op in ('acceptWeb','declineWeb') then
  select * into strict w from hotel_private.web_requests where id=(d->>'id')::uuid and company_id=c and property_id=p and decision='pending' and arrival>=today for update;
  if op='acceptWeb' then
   perform hotel_private.expire_reservation_holds(c,p);
   select a.room_id into strict rid from hotel_private.rate_plans r cross join lateral hotel_private.available_rooms(c,p,r.room_type_id,w.arrival,w.departure,w.adults,w.children) a
   where r.id=w.plan_id and r.currency=w.currency order by a.room_code limit 1;
   ref:=hotel_private.create_priced_reservation(c,p,rid,w.arrival,w.departure,w.adults,w.children,w.id,w.guest,w.email,null,'website','confirmed',w.plan_id,w.promotion,w.total);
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
notify pgrst,'reload schema';
commit;

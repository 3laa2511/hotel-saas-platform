begin;
create table hotel_private.room_type_profiles (
 company_id uuid not null, property_id uuid not null, type_id uuid primary key,
 profile jsonb not null, revision integer not null default 1 check(revision>0),
 foreign key(company_id,property_id,type_id) references hotel_private.room_types(company_id,property_id,id)
);
alter table hotel_private.room_type_profiles enable row level security;
revoke all on hotel_private.room_type_profiles from public,anon,authenticated,service_role;
create function hotel_private.type_occupancy_allowed(c uuid,p uuid,t uuid,ad int,ch int) returns boolean
language sql stable security invoker set search_path='' as $$
 select not exists(select from hotel_private.room_type_profiles x where x.company_id=c and x.property_id=p and x.type_id=t
 and (ad>(x.profile->>'maxAdults')::int or ch>(x.profile->>'maxChildren')::int))
$$;
revoke all on function hotel_private.type_occupancy_allowed(uuid,uuid,uuid,int,int) from public,anon,authenticated,service_role;
create function hotel_private.guard_profile_occupancy() returns trigger language plpgsql security definer set search_path='' as $$
declare t uuid; cap int;
begin
 if tg_table_name='room_allocations' then
  select r.room_type_id into strict t from hotel_private.rooms r where r.id=new.room_id and r.company_id=new.company_id and r.property_id=new.property_id;
 else
  select r.room_type_id into strict t from hotel_private.rate_plans r where r.id=new.plan_id and r.company_id=new.company_id and r.property_id=new.property_id;
 end if;
 select max_occupancy into strict cap from hotel_private.room_types where id=t and company_id=new.company_id and property_id=new.property_id for share;
 if new.adults+new.children>cap or not hotel_private.type_occupancy_allowed(new.company_id,new.property_id,t,new.adults,new.children) then raise invalid_parameter_value;end if;
 return new;
end $$;
revoke all on function hotel_private.guard_profile_occupancy() from public,anon,authenticated,service_role;
create trigger profile_occupancy_allocation before insert or update of room_id,adults,children on hotel_private.room_allocations for each row execute function hotel_private.guard_profile_occupancy();
create trigger profile_occupancy_web before insert or update of plan_id,adults,children on hotel_private.web_requests for each row execute function hotel_private.guard_profile_occupancy();
alter function hotel_private.room_desk(uuid,uuid,jsonb) rename to room_desk_v155;
revoke all on function hotel_private.room_desk_v155(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
create function hotel_private.room_desk(c uuid,p uuid,d jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); op text:=d->>'op'; j jsonb:=d->'profile'; result jsonb; t uuid; req uuid; prior jsonb; rev int; cap int; ad int; ch int; x jsonb; key text; n int; beds int:=0; old hotel_private.room_types; today date; rate jsonb:=d->'rate';
begin
 if op='catalog' then
  result:=hotel_private.room_desk_v155(c,p,d);
  return result||jsonb_build_object('typeProfiles',true,'types',coalesce((select jsonb_agg(v||jsonb_build_object('profileRevision',coalesce(r.revision,0))||case when r.profile is null then '{}'::jsonb else jsonb_build_object('profile',r.profile) end order by v->>'code') from jsonb_array_elements(result->'types') v left join hotel_private.room_type_profiles r on r.type_id=(v->>'id')::uuid and r.company_id=c and r.property_id=p),'[]'::jsonb));
 end if;
 if op is null or op not in ('createTypeProfile','editTypeProfile') then return hotel_private.room_desk_v155(c,p,d);end if;
 if u is null or not hotel_private.branch_session(c,p,null) or not hotel_private.can_allocate_room(u,c,p) or not exists(select from public.hotel_property_grants g where g.user_id=u and g.company_id=c and g.property_id=p and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()) for share) then raise insufficient_privilege;end if;
 req:=(d->>'requestId')::uuid;
 if req is null or jsonb_typeof(j) is distinct from 'object' or length(j::text)>10000 or j-array['nameAr','nameEn','kind','view','amenities','description','bedrooms','livingRooms','bathrooms','kitchens','area','maxAdults','maxChildren','bedLayout']<>'{}'::jsonb then raise invalid_parameter_value;end if;
 cap:=(d->>'capacity')::int; ad:=(j->>'maxAdults')::int; ch:=(j->>'maxChildren')::int;
 if cap is null or ad is null or ch is null or cap not between 1 and 30 or ad not between 1 and cap or ch not between 0 and least(cap,29) or ad+ch<cap then raise invalid_parameter_value;end if;
 foreach key in array array['nameAr','nameEn','kind','view','amenities','description'] loop
  if jsonb_typeof(j->key) is distinct from 'string' then raise invalid_parameter_value;end if;
 end loop;
 if length(btrim(j->>'nameAr')) not between 1 and 100 or length(btrim(j->>'nameEn')) not between 1 and 100 or length(j->>'view')>100 or length(j->>'amenities')>500 or length(j->>'description')>1000 or j->>'kind' not in ('room','suite','apartment','chalet') then raise invalid_parameter_value;end if;
 foreach key in array array['bedrooms','livingRooms','bathrooms','kitchens','area','maxAdults','maxChildren'] loop
  if jsonb_typeof(j->key) is distinct from 'number' or (j->>key)!~'^[0-9]+$' then raise invalid_parameter_value;end if;
  n:=(j->>key)::int;
  if n<0 or n>(case when key='area' then 10000 when key in ('maxAdults','maxChildren') then 30 else 20 end) then raise invalid_parameter_value;end if;
 end loop;
 if jsonb_typeof(j->'bedLayout') is distinct from 'array' or jsonb_array_length(j->'bedLayout') not between 1 and 30 then raise invalid_parameter_value;end if;
 for x in select value from jsonb_array_elements(j->'bedLayout') loop
  if jsonb_typeof(x) is distinct from 'object' or x-array['area','index','kind','count']<>'{}'::jsonb or jsonb_typeof(x->'index') is distinct from 'number' or jsonb_typeof(x->'count') is distinct from 'number' or coalesce(x->>'area','') not in ('main','bedroom','living') or coalesce(x->>'kind','') not in ('single','double','queen','king','bunk','sofa','crib') or coalesce(x->>'index','')!~'^[0-9]+$' or coalesce(x->>'count','')!~'^[0-9]+$' then raise invalid_parameter_value;end if;
  n:=(x->>'index')::int;
  if n not between 1 and (case x->>'area' when 'bedroom' then (j->>'bedrooms')::int when 'living' then (j->>'livingRooms')::int else 1 end) or (x->>'count')::int not between 1 and 30 then raise invalid_parameter_value;end if;
  beds:=beds+(x->>'count')::int;
 end loop;
 if beds>30 then raise invalid_parameter_value;end if;
 insert into hotel_private.room_batch_requests(company_id,property_id,actor,request_id,command) values(c,p,u,req,d) on conflict do nothing;
 if not found then
  select command into strict prior from hotel_private.room_batch_requests where company_id=c and property_id=p and actor=u and request_id=req;
  if prior<>d then raise unique_violation;end if;
  if op='createTypeProfile' then select id into strict t from hotel_private.room_types where company_id=c and property_id=p and code=upper('RT-'||left(replace(req::text,'-',''),29));else t:=(d->>'typeId')::uuid;end if;
  return jsonb_build_object('id',t);
 end if;
 if op='createTypeProfile' then
  if btrim(coalesce(d->>'name','')) not in (btrim(j->>'nameAr'),btrim(j->>'nameEn')) then raise invalid_parameter_value;end if;
  t:=(hotel_private.room_desk_v155(c,p,jsonb_build_object('op','type','name',d->>'name','code','RT-'||left(replace(req::text,'-',''),29),'capacity',cap))->>'id')::uuid;
 else
  t:=(d->>'typeId')::uuid;
  select * into strict old from hotel_private.room_types where id=t and company_id=c and property_id=p and active for update;
  select coalesce((select revision from hotel_private.room_type_profiles where type_id=t),0) into rev;
  if (d->>'profileRevision')::int is distinct from rev or btrim(coalesce(d->>'name','')) not in (btrim(j->>'nameAr'),btrim(j->>'nameEn')) then raise invalid_parameter_value;end if;
  select (now() at time zone time_zone)::date into strict today from public.hotel_properties where company_id=c and id=p;
  if exists(select from hotel_private.rooms r where r.room_type_id=t and r.capacity>cap)
   or exists(select from hotel_private.room_allocations a join hotel_private.rooms r on r.id=a.room_id where r.room_type_id=t and (a.adults>ad or a.children>ch or a.adults+a.children>cap) and (exists(select from hotel_private.room_nights n where n.allocation_id=a.id and n.night>=today) or exists(select from hotel_private.reservation_stays s join hotel_private.reservations v on v.id=s.reservation_id where v.allocation_id=a.id and s.checked_out_at is null)))
   or exists(select from hotel_private.web_requests w join hotel_private.rate_plans r on r.id=w.plan_id where r.room_type_id=t and w.decision='pending' and w.departure>today and (w.adults>ad or w.children>ch or w.adults+w.children>cap)) then raise invalid_parameter_value;end if;
  update hotel_private.room_types set name=btrim(d->>'name'),max_occupancy=cap where id=t;
 end if;
 insert into hotel_private.room_type_profiles(company_id,property_id,type_id,profile) values(c,p,t,j) on conflict(type_id) do update set profile=excluded.profile,revision=room_type_profiles.revision+1;
 if rate is not null then
  if op<>'createTypeProfile' or jsonb_typeof(rate)<>'object' then raise invalid_parameter_value;end if;
  perform hotel_private.room_desk_v155(c,p,jsonb_build_object('op',case when hotel_private.owner_pricing(c,p) then 'publishRate' else 'rate' end,'name','Standard','typeId',t,'amount',rate->'amount','tax',0,'start',rate->'start','end',rate->'end'));
 end if;
 insert into hotel_private.room_setup_log(company_id,property_id,actor,operation,object_id,details) values(c,p,u,op,t,jsonb_build_object('profile',j,'capacity',cap,'previousRevision',coalesce(rev,0)));
 return jsonb_build_object('id',t);
end $$;
create or replace function public.hotel_room_desk(c uuid,p uuid,d jsonb) returns jsonb language sql security invoker set search_path='' as $$select hotel_private.room_desk(c,p,d)$$;
revoke all on function hotel_private.room_desk(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function hotel_private.room_desk(uuid,uuid,jsonb) to authenticated;
create or replace function hotel_private.available_rooms(c uuid,p uuid,t uuid,a date,b date,ad integer,ch integer)
returns table(room_id uuid,room_code text,capacity integer)
language plpgsql stable security definer set search_path='' as $$
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(auth.uid(),c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if not coalesce(hotel_private.valid_stay(c,p,a,b,ad,ch),false) then raise exception 'invalid_stay' using errcode='22023'; end if;
 return query select r.id,r.code,least(r.capacity,rt.max_occupancy)
 from hotel_private.rooms r join hotel_private.room_types rt on rt.company_id=r.company_id and rt.property_id=r.property_id and rt.id=r.room_type_id
 where r.company_id=c and r.property_id=p and r.room_type_id=t and r.inventory_status='active' and rt.active
 and ad+ch<=least(r.capacity,rt.max_occupancy) and hotel_private.type_occupancy_allowed(c,p,t,ad,ch)
 and not exists(select 1 from hotel_private.room_nights n where n.company_id=c and n.property_id=p and n.room_id=r.id and n.night>=a and n.night<b)
 order by r.code,r.id;
end $$;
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
  and b-a between r.min_nights and r.max_nights and t.max_occupancy>=ad+ch and hotel_private.type_occupancy_allowed(c,p,t.id,ad,ch)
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
create or replace function hotel_private.group_room_options(c uuid,p uuid,a date,b date,ad integer,ch integer)
returns table(room_id uuid,room_code text,capacity integer,plan_id uuid,plan_name text,currency text,total_minor bigint)
language plpgsql security definer set search_path='' as $$
declare item record; q jsonb;
begin
 if not hotel_private.current_session_exists() or not hotel_private.can_allocate_room(auth.uid(),c,p) then raise exception 'scope_forbidden' using errcode='42501'; end if;
 if not coalesce(hotel_private.valid_stay(c,p,a,b,ad,ch),false) then raise exception 'invalid_stay' using errcode='22023'; end if;
 for item in
 select r.id as rid,r.code as rcode,least(r.capacity,t.max_occupancy) as cap,rp.id as pid,rp.name as pname
 from hotel_private.rooms r join hotel_private.room_types t on t.company_id=r.company_id and t.property_id=r.property_id and t.id=r.room_type_id
 join hotel_private.rate_plans rp on rp.company_id=r.company_id and rp.property_id=r.property_id and rp.room_type_id=t.id
 join public.hotel_properties pr on pr.company_id=r.company_id and pr.id=r.property_id
 where r.company_id=c and r.property_id=p and r.inventory_status='active' and t.active and rp.active and rp.currency=pr.currency
 and ad+ch<=least(r.capacity,t.max_occupancy) and hotel_private.type_occupancy_allowed(c,p,t.id,ad,ch) and a>=rp.valid_from and b-1<=rp.valid_to and b-a between rp.min_nights and rp.max_nights
 and not exists(select 1 from hotel_private.room_nights n where n.company_id=c and n.property_id=p and n.room_id=r.id and n.night>=a and n.night<b)
 order by r.code,r.id,rp.name,rp.id limit 100
 loop
  q:=hotel_private.calculate_price_internal(c,p,item.rid,a,b,ad,ch,item.pid,null);
  room_id:=item.rid;room_code:=item.rcode;capacity:=item.cap;plan_id:=item.pid;plan_name:=item.pname;currency:=q->>'currency';total_minor:=(q->>'totalMinor')::bigint;
  return next;
 end loop;
end $$;
notify pgrst,'reload schema';
commit;

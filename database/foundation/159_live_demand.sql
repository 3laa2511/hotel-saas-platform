-- Short-lived browser estimates, never store the search string or any account identifier.
create table hotel_private.live_demand(
 browser uuid primary key, seen timestamptz not null, kind text not null, hotel uuid
);
create index live_demand_seen on hotel_private.live_demand(seen);
alter table hotel_private.live_demand enable row level security;
revoke all on hotel_private.live_demand from public,anon,authenticated;
create function public.hotel_presence_tick(b uuid,k text,h uuid) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if b is null or k is null or k not in ('pool','parking','breakfast','suite','family','home','access','work','browse','saved','offers','hotel','booking','room','amenity','deal','name','empty','search','stay','alerts','compare') then raise invalid_parameter_value;end if;
 delete from hotel_private.live_demand where browser in (select browser from hotel_private.live_demand where seen<now()-interval '90 seconds' limit 100 for update skip locked);
 insert into hotel_private.live_demand values(b,now(),k,h) on conflict(browser) do update set seen=excluded.seen,kind=k,hotel=h
 where live_demand.seen<now()-interval '10 seconds' or (live_demand.kind,live_demand.hotel) is distinct from (k,h);
 return true;
end $$;
revoke all on function public.hotel_presence_tick(uuid,text,uuid) from public;
grant execute on function public.hotel_presence_tick(uuid,text,uuid) to anon;
create function public.hotel_platform_demand() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 if hotel_private.portal_allowed('platform') is not true then raise insufficient_privilege;end if;
 return (with active as (select kind,hotel from hotel_private.live_demand where seen>=now()-interval '90 seconds'),
 market as (select v->>'name' as label,(v->>'propertyId')::uuid as id from jsonb_array_elements(public.hotel_market()) v)
 select jsonb_build_object('total',(select count(*) from active),'kinds',coalesce((select jsonb_object_agg(kind,n) from (select kind,count(*) n from active group by kind) g),'{}'),
 'hotels',coalesce((select jsonb_agg(r order by r.n desc,r.label) from (select label,count(*) n from market join active on hotel=id group by id,label) r),'[]')));
end $$;
revoke all on function public.hotel_platform_demand() from public,anon;
grant execute on function public.hotel_platform_demand() to authenticated;
do $$begin
 if exists(select from pg_extension where extname='pg_cron') then
 perform cron.schedule('hotel-live-expiry','*/5 * * * *',$job$delete from hotel_private.live_demand where seen<now()-interval '90 seconds'$job$);
 end if;
end$$;

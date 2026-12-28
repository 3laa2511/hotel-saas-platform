-- Install only after deliver-campaign is active in this Supabase project.
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;
create or replace function hotel_private.dispatch_campaign_tick() returns void
language plpgsql security definer set search_path='' as $$
declare ticket text:=replace(gen_random_uuid()::text||gen_random_uuid()::text,'-','');
begin
 delete from hotel_private.campaign_ticks where expires<=clock_timestamp();
 if not exists(select from hotel_private.offer_campaigns k join hotel_private.special_offers o on o.id=k.offer_id
   where not k.cancelled and k.send_at between now()-interval '24 hours' and now()
   and o.withdrawn_at is null and o.ends_at>now()) then return;end if;
 insert into hotel_private.campaign_ticks values(sha256(convert_to(ticket,'UTF8')),now()+interval '2 minutes');
 perform net.http_post(url:='https://dwjxcwanpayhqepuxjtw.supabase.co/functions/v1/deliver-campaign',
  headers:=jsonb_build_object('Content-Type','application/json','x-campaign-ticket',ticket),
  body:='{}'::jsonb,timeout_milliseconds:=15000);
end$$;
revoke all on function hotel_private.dispatch_campaign_tick() from public,anon,authenticated,service_role;
select cron.schedule('hotel-guest-campaigns','*/15 * * * *','select hotel_private.dispatch_campaign_tick()');

begin;
-- Private VAPID configuration; the signing material lives only in Supabase Vault.
create table hotel_private.room_push_settings(
 singleton boolean primary key default true check(singleton),
 public_key text not null check(public_key ~ '^B[A-Za-z0-9_-]{86}$'),
 vault_secret_id uuid not null,
 contact text not null check(contact ~ '^https://[A-Za-z0-9.-]+$'),
 enabled boolean not null default false
);
alter table hotel_private.room_push_settings enable row level security;
revoke all on hotel_private.room_push_settings from public,anon,authenticated,service_role;
create function hotel_private.room_push_config(c uuid,p uuid) returns text
language plpgsql security definer set search_path='' as $$
begin
 if not coalesce(hotel_private.current_session_exists() and hotel_private.branch_session(c,p,null) and hotel_private.workforce_eligible(c,p,auth.uid()),false)
 or coalesce(hotel_private.portal_session(null),'') not in ('staff','management','platform') then raise insufficient_privilege;end if;
 return (select public_key from hotel_private.room_push_settings where singleton and enabled);
end $$;
create function public.hotel_room_push_config(c uuid,p uuid) returns text language sql security invoker set search_path='' as $$select hotel_private.room_push_config(c,p)$$;
revoke all on function hotel_private.room_push_config(uuid,uuid),public.hotel_room_push_config(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function hotel_private.room_push_config(uuid,uuid),public.hotel_room_push_config(uuid,uuid) to authenticated;
-- The authenticated Edge Function is the only caller. Never disclose addresses or material to a browser.
create function public.hotel_claim_room_push(c uuid,p uuid,jid uuid,actor uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare cfg hotel_private.room_push_settings; j hotel_private.room_service_jobs; material text; attempts jsonb;
begin
 select * into cfg from hotel_private.room_push_settings where singleton and enabled;
 if not found then return jsonb_build_object('attempts','[]'::jsonb);end if;
 select * into j from hotel_private.room_service_jobs t where t.company_id=c and t.property_id=p and t.id=jid and t.assigned_by=actor and t.status='assigned'
 and t.assigned_at>=clock_timestamp()-interval '10 minutes';
 if not found or not coalesce(hotel_private.room_service_eligible(c,p,j.assignee,j.kind),false)
 or not exists(select from auth.users u where u.id=actor and u.email_confirmed_at is not null and u.deleted_at is null and not u.is_anonymous and (u.banned_until is null or u.banned_until<=now()))
 or (j.reservation_id is not null and not exists(select from hotel_private.reservation_stays s where s.reservation_id=j.reservation_id and s.room_id=j.room_id and s.checked_out_at is null))
 then return jsonb_build_object('attempts','[]'::jsonb);end if;
 -- Load key before claiming; a misconfiguration cannot burn a delivery attempt.
 execute 'select decrypted_secret from vault.decrypted_secrets where id=$1' into material using cfg.vault_secret_id;
 if material is null then raise exception 'push_configuration_unavailable';end if;
 update hotel_private.push_attempts a set status='uncertain',finished_at=clock_timestamp()
 where a.status='attempted' and a.attempted_at<clock_timestamp()-interval '2 minutes';
 with candidates as (
 select d.id from hotel_private.push_devices d join auth.users u on u.id=d.user_id
 where d.company_id=c and d.property_id=p and d.user_id=j.assignee and d.hr_enabled and d.active
 and d.expires_at>clock_timestamp() and d.registered_at<=j.assigned_at and hotel_private.valid_push_endpoint(d.endpoint)
 and u.email_confirmed_at is not null and u.deleted_at is null and not u.is_anonymous and (u.banned_until is null or u.banned_until<=now())
 and not exists(select from hotel_private.push_attempts a where a.device_id=d.id and a.event_key='room:assigned:'||jid::text)
 order by d.registered_at desc,d.id limit 4 for update of d skip locked
 ), claimed as (
 insert into hotel_private.push_attempts(device_id,event_key)
 select id,'room:assigned:'||jid::text from candidates on conflict do nothing returning attempt_id,device_id
 )
 select coalesce(jsonb_agg(jsonb_build_object('id',a.attempt_id,'endpoint',d.endpoint)),'[]'::jsonb) into attempts
 from claimed a join hotel_private.push_devices d on d.id=a.device_id;
 if jsonb_array_length(attempts)=0 then return jsonb_build_object('attempts',attempts);end if;
 return jsonb_build_object('attempts',attempts,'privateJwk',material::jsonb,'publicKey',cfg.public_key,'contact',cfg.contact);
end $$;
create function public.hotel_finish_room_push(c uuid,p uuid,jid uuid,actor uuid,attempt uuid,outcome text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
 if not exists(select from hotel_private.push_attempts a join hotel_private.push_devices d on d.id=a.device_id
 join hotel_private.room_service_jobs j on j.id=jid and j.company_id=d.company_id and j.property_id=d.property_id and j.assignee=d.user_id
 where j.company_id=c and j.property_id=p and j.assigned_by=actor and a.attempt_id=attempt and a.event_key='room:assigned:'||jid::text) then return false;end if;
 return hotel_push_delivery.finish(attempt,outcome);
end $$;
revoke all on function public.hotel_claim_room_push(uuid,uuid,uuid,uuid),public.hotel_finish_room_push(uuid,uuid,uuid,uuid,uuid,text) from public,anon,authenticated,service_role;
grant execute on function public.hotel_claim_room_push(uuid,uuid,uuid,uuid),public.hotel_finish_room_push(uuid,uuid,uuid,uuid,uuid,text) to service_role;
notify pgrst,'reload schema';
commit;

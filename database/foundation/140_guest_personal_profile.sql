begin;
-- Account preferences belong to the guest, independently of staff-maintained CRM
-- records. A phone match never grants access to a reservation or merges accounts.
create table hotel_private.guest_account_preferences (
 company_id uuid not null, property_id uuid not null,
 user_id uuid not null references auth.users(id) on delete restrict,
 primary key(company_id,property_id,user_id),
 foreign key(company_id,property_id) references public.hotel_properties(company_id,id),
 full_name text not null check(length(full_name) between 1 and 100 and full_name !~ '[[:cntrl:]]'),
 phone text not null check(phone ~ '^[+]?[0-9]{7,15}$'),
 language text not null check(language in ('ar','en','fr')),
 share_at_desk boolean not null default false,
 revision integer not null check(revision>0),
 updated_at timestamptz not null default now()
);
create index guest_account_shared_phone on hotel_private.guest_account_preferences(company_id,property_id,phone) where share_at_desk;
alter table hotel_private.guest_account_preferences enable row level security;
revoke all on hotel_private.guest_account_preferences from public,anon,authenticated,service_role;

create function hotel_private.my_guest_profile(c uuid,p uuid,d jsonb) returns jsonb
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
 if d->>'op'='save' then
   if (d-array['op','name','phone','language','share','revision'])<>'{}'::jsonb
    or jsonb_typeof(d->'share') is distinct from 'boolean' or coalesce((d->>'revision')::integer,-1)<0
    then raise invalid_parameter_value;end if;
   if (d->>'revision')::integer=0 then
     insert into hotel_private.guest_account_preferences(company_id,property_id,user_id,full_name,phone,language,share_at_desk,revision)
     values(c,p,actor,btrim(d->>'name'),d->>'phone',d->>'language',(d->>'share')::boolean,1) on conflict do nothing;
   else
     update hotel_private.guest_account_preferences set full_name=btrim(d->>'name'),phone=d->>'phone',
       language=d->>'language',share_at_desk=(d->>'share')::boolean,revision=revision+1,updated_at=clock_timestamp()
     where company_id=c and property_id=p and user_id=actor and revision=(d->>'revision')::integer;
   end if;
   if not found then raise exception 'profile_changed' using errcode='23505';end if;
 end if;
 select * into saved from hotel_private.guest_account_preferences where company_id=c and property_id=p and user_id=actor;
 select email into mailbox from auth.users where id=actor and email_confirmed_at is not null;
 select count(*) into total from hotel_private.customer_reservation_links where user_id=actor and company_id=c and property_id=p and revoked_at is null;
 return jsonb_build_object('linked',true,'name',coalesce(saved.full_name,latest.guest_name),
 'phone',coalesce(saved.phone,latest.guest_phone,''),'email',mailbox,'language',coalesce(saved.language,'ar'),
 'share',coalesce(saved.share_at_desk,false),'revision',coalesce(saved.revision,0),'bookings',total);
end $$;

create function hotel_private.returning_guests(c uuid,p uuid,d jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare tel text:=d->>'phone'; result jsonb;
begin
 if not coalesce(hotel_private.portal_session(null) in ('platform','management','staff'),false)
 or not coalesce(hotel_private.branch_session(c,p,null) and hotel_private.can_manage_stays(c,p),false)
 then raise insufficient_privilege;end if;
 if tel is null or tel !~ '^[+]?[0-9]{7,15}$' then raise invalid_parameter_value;end if;
 select coalesce(jsonb_agg(jsonb_build_object('name',x.full_name,'phone',tel,'language',x.language,'source',x.source)),'[]'::jsonb)
 into result from (
   select a.full_name,a.language,'account' as source from hotel_private.guest_account_preferences a
   where a.company_id=c and a.property_id=p and a.share_at_desk and a.phone=tel
   and exists(select from hotel_private.customer_reservation_links l where l.user_id=a.user_id and l.company_id=c and l.property_id=p and l.revoked_at is null)
   union all
   select g.display_name,g.preferred_language,'crm' from hotel_private.guest_profiles g
   where g.company_id=c and g.origin_property_id=p and g.archived_at is null and g.merged_into is null
   and hotel_private.can_manage_guest_crm(c,p) and hotel_private.guest_crm_profile_visible(c,p,g.id)
   and exists(select from hotel_private.guest_profile_contacts ct where ct.company_id=c and ct.profile_id=g.id
    and ct.kind='phone' and ct.retired_at is null and ct.normalized_value=tel)
   order by 1,3 limit 10
 ) x;
 return result;
end $$;
create function public.hotel_my_guest_profile(c uuid,p uuid,d jsonb) returns jsonb language sql security invoker set search_path=''
as $$select hotel_private.my_guest_profile(c,p,d)$$;
create function public.hotel_returning_guests(c uuid,p uuid,d jsonb) returns jsonb language sql security invoker set search_path=''
as $$select hotel_private.returning_guests(c,p,d)$$;
revoke all on function hotel_private.my_guest_profile(uuid,uuid,jsonb),hotel_private.returning_guests(uuid,uuid,jsonb),
 public.hotel_my_guest_profile(uuid,uuid,jsonb),public.hotel_returning_guests(uuid,uuid,jsonb) from public,anon,authenticated,service_role;
grant execute on function hotel_private.my_guest_profile(uuid,uuid,jsonb),hotel_private.returning_guests(uuid,uuid,jsonb),
 public.hotel_my_guest_profile(uuid,uuid,jsonb),public.hotel_returning_guests(uuid,uuid,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;

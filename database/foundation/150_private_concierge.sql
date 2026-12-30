begin;
create table hotel_private.guest_chats(
 id uuid primary key default gen_random_uuid(), guest uuid not null,
 property_id uuid references public.hotel_properties(id),
 channel text not null check(channel in ('desk','manager','owner','complaint')),
 updated timestamptz not null default now(),
 check(property_id is not null or channel in ('owner','complaint'))
);
create index guest_chats_recent on hotel_private.guest_chats(updated desc);
create index guest_chats_mine on hotel_private.guest_chats(guest,updated desc);
create table hotel_private.chat_messages(
 id bigint generated always as identity primary key,
 chat uuid not null references hotel_private.guest_chats(id),
 sender uuid not null, nonce uuid not null, unique(sender,nonce),
 from_guest boolean not null, body text not null check(length(btrim(body)) between 1 and 1500),
 sent timestamptz not null default clock_timestamp()
);
create index chat_history on hotel_private.chat_messages(chat,id desc);
alter table hotel_private.guest_chats enable row level security;
alter table hotel_private.chat_messages enable row level security;
revoke all on hotel_private.guest_chats,hotel_private.chat_messages from public,anon,authenticated,service_role;

-- The audience is derived exclusively from the current bound session.
create function hotel_private.chat_allowed(t hotel_private.guest_chats,a text)
returns boolean language sql stable security definer set search_path='' as $$
 select case
 when a='guest' then t.guest=auth.uid()
 when a='platform' then t.channel in ('owner','complaint') and public.hotel_has_platform_role()
 when a in ('management','staff') then exists(
 select from public.hotel_properties h join public.hotel_companies co on co.id=h.company_id
 join public.hotel_memberships m on m.company_id=co.id and m.active and m.user_id=auth.uid()
 where h.id=t.property_id and h.active and co.active and hotel_private.branch_session(co.id,h.id,null)
 and ((a='staff' and t.channel='desk' and hotel_private.can_manage_stays(co.id,h.id))
 or (a='management' and t.channel in ('desk','manager') and (
 exists(select from public.hotel_property_grants g where g.company_id=co.id and g.property_id=h.id and g.user_id=auth.uid() and g.role='propertyManager' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))
 or exists(select from public.hotel_company_grants g where g.company_id=co.id and g.user_id=auth.uid() and g.role='companyOwner' and g.revoked_at is null and g.starts_at<=now() and (g.ends_at is null or g.ends_at>now()))))))
 else false end
$$;
revoke all on function hotel_private.chat_allowed(hotel_private.guest_chats,text) from public,anon,authenticated,service_role;

create function public.hotel_concierge(d jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare a text:=hotel_private.portal_session(null); u uuid:=auth.uid(); op text:=d->>'op';
 tid uuid:=(d->>'thread')::uuid; p uuid:=(d->>'property')::uuid; n uuid:=(d->>'nonce')::uuid;
 msg text:=btrim(d->>'body'); prior hotel_private.chat_messages; t hotel_private.guest_chats; result jsonb;
begin
 if a is null or u is null or not coalesce(hotel_private.portal_allowed(a),false) then raise insufficient_privilege;end if;
 if op='list' then
 select coalesce(jsonb_agg(jsonb_build_object('id',q.id,'channel',q.channel,'hotel',h.name,'at',q.updated,'last',left(m.body,90),'waiting',m.from_guest<>(a='guest')) order by q.updated desc,q.id),'[]') into result
 from (select x.* from hotel_private.guest_chats x where hotel_private.chat_allowed(x,a) order by updated desc,id limit 50 offset least(100000,greatest(0,(d->>'offset')::int))) q
 left join public.hotel_properties h on h.id=q.property_id
 join lateral(select body,from_guest from hotel_private.chat_messages where chat=q.id order by id desc limit 1) m on true;
 return jsonb_build_object('threads',result);
 end if;
 if op='send' then
 if n is null or msg is null or length(msg) not between 1 and 1500 or msg !~ '[^[:space:]]' then raise invalid_parameter_value;end if;
 perform pg_advisory_xact_lock(hashtextextended(u::text,150));
 select * into prior from hotel_private.chat_messages where sender=u and nonce=n;
 if found then
 if prior.body<>msg or (tid is not null and prior.chat<>tid) then raise invalid_parameter_value;end if;
 tid:=prior.chat;
 else
 if (select count(*) from hotel_private.chat_messages where sender=u and sent>now()-interval '1 minute')>=30 then raise check_violation;end if;
 if tid is null then
 if a<>'guest' or (p is not null and not exists(select from public.hotel_properties h join public.hotel_companies co on co.id=h.company_id left join hotel_private.property_experience e on e.property_id=h.id and e.company_id=co.id where h.id=p and h.active and co.active and coalesce(e.online_booking,true))) then raise insufficient_privilege;end if;
 insert into hotel_private.guest_chats(guest,property_id,channel) values(u,p,d->>'channel') returning id into tid;
 end if;
 end if;
 elsif op is distinct from 'read' then raise invalid_parameter_value;end if;
 select * into t from hotel_private.guest_chats where id=tid;
 if not found or not coalesce(hotel_private.chat_allowed(t,a),false) then raise insufficient_privilege;end if;
 if op='send' and prior.id is null then
 update hotel_private.guest_chats set updated=clock_timestamp() where id=tid;
 insert into hotel_private.chat_messages(chat,sender,nonce,from_guest,body) values(tid,u,n,a='guest',msg);
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('id',q.id::text,'guest',q.from_guest,'text',q.body,'at',q.sent) order by q.id),'[]') into result
 from (select * from hotel_private.chat_messages where chat=tid and (d->>'before' is null or id<(d->>'before')::bigint) order by id desc limit 100) q;
 return jsonb_build_object('id',tid,'channel',t.channel,'messages',result);
end $$;
revoke all on function public.hotel_concierge(jsonb) from public,anon,service_role;
grant execute on function public.hotel_concierge(jsonb) to authenticated;
commit;

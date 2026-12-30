begin;
create table hotel_private.chat_presence (
 chat uuid references hotel_private.guest_chats(id), actor uuid not null, guest boolean not null,
 seen bigint not null default 0, typing_until timestamptz, primary key(chat,actor)
);
create table hotel_private.chat_files (
 message bigint primary key references hotel_private.chat_messages(id),
 mime text not null check(mime in ('image/webp','audio/webm','audio/mp4','audio/ogg')),
 payload bytea not null check(octet_length(payload) between 24 and 600000)
);
alter table hotel_private.chat_presence enable row level security;
alter table hotel_private.chat_files enable row level security;
revoke all on hotel_private.chat_presence,hotel_private.chat_files from public,anon,authenticated,service_role;
alter function public.hotel_concierge(jsonb) rename to hotel_concierge_150;
revoke all on function public.hotel_concierge_150(jsonb) from public,anon,authenticated,service_role;
create index chat_messages_sender_time on hotel_private.chat_messages(sender,sent desc);
create function public.hotel_concierge(d jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
declare a text:=hotel_private.portal_session(null); u uuid:=auth.uid(); g boolean:=a='guest';
 t hotel_private.guest_chats; op text:=d->>'op'; tid uuid:=(d->>'thread')::uuid;
 mid bigint:=(d->>'message')::bigint; res jsonb; filetype text:=d#>>'{file,mime}'; raw bytea;
begin
 if a is null or u is null then raise insufficient_privilege;end if;
 if op='alerts' then
 select jsonb_build_object('unread',count(*),'latest',coalesce(max(m.id),0)::text) into res
 from hotel_private.guest_chats x
 join lateral (select id from hotel_private.chat_messages where chat=x.id and from_guest<>g order by id desc limit 1) m on true
 left join hotel_private.chat_presence s on s.chat=x.id and s.actor=u
 where m.id>coalesce(s.seen,0) and hotel_private.chat_allowed(x,a);
 return res;
 end if;
 if op in ('seen','typing','file') then
 select * into t from hotel_private.guest_chats where id=tid;
 if not found or not coalesce(hotel_private.chat_allowed(t,a),false) then raise insufficient_privilege;end if;
 if op='file' then
 select jsonb_build_object('mime',f.mime,'data',replace(encode(f.payload,'base64'),E'\n','')) into strict res
 from hotel_private.chat_files f join hotel_private.chat_messages m on m.id=f.message where m.chat=tid and m.id=mid;
 return res;
 elsif op='seen' then
 if not exists(select from hotel_private.chat_messages where chat=tid and id=mid) then raise invalid_parameter_value;end if;
 insert into hotel_private.chat_presence(chat,actor,guest,seen) values(tid,u,g,mid)
 on conflict(chat,actor) do update set seen=greatest(hotel_private.chat_presence.seen,excluded.seen);
 else
 insert into hotel_private.chat_presence(chat,actor,guest,typing_until) values(tid,u,g,now()+interval '7 seconds')
 on conflict(chat,actor) do update set typing_until=excluded.typing_until;
 end if;
 return '{"ok":true}'::jsonb;
 end if;
 res:=public.hotel_concierge_150(d-'file');
 if op='list' then
 return jsonb_build_object('threads',coalesce((select jsonb_agg(x||jsonb_build_object('unread',exists(
 select from hotel_private.chat_messages m left join hotel_private.chat_presence s on s.chat=m.chat and s.actor=u
 where m.chat=(x->>'id')::uuid and m.from_guest<>g and m.id>coalesce(s.seen,0)))) from jsonb_array_elements(res->'threads') x),'[]'::jsonb));
 end if;
 tid:=(res->>'id')::uuid;
 if op='send' then
 update hotel_private.chat_presence set typing_until=null where chat=tid and actor=u;
 if d?'file' then
 if length(d#>>'{file,data}')>800000 then raise invalid_parameter_value;end if;
 raw:=decode(d#>>'{file,data}','base64');
 if not coalesce(case filetype
 when 'image/webp' then substring(raw,1,4)='RIFF'::bytea and substring(raw,9,4)='WEBP'::bytea
 when 'audio/webm' then substring(raw,1,4)=decode('1a45dfa3','hex')
 when 'audio/mp4' then substring(raw,5,4)='ftyp'::bytea
 when 'audio/ogg' then substring(raw,1,4)='OggS'::bytea
 else false end,false) then raise invalid_parameter_value;end if;
 select id into strict mid from hotel_private.chat_messages where chat=tid and sender=u and nonce=(d->>'nonce')::uuid;
 if exists(select from hotel_private.chat_files where message=mid and (mime<>filetype or payload<>raw)) then raise invalid_parameter_value;end if;
 insert into hotel_private.chat_files values(mid,filetype,raw) on conflict do nothing;
 end if;
 end if;
 return res||jsonb_build_object('typing',exists(select from hotel_private.chat_presence where chat=tid and guest<>g and typing_until>now()),
 'seen',coalesce((select max(seen) from hotel_private.chat_presence where chat=tid and guest<>g),0)::text,
 'messages',coalesce((select jsonb_agg(x||jsonb_build_object('mime',f.mime) order by ord)
 from jsonb_array_elements(res->'messages') with ordinality q(x,ord) left join hotel_private.chat_files f on f.message=(x->>'id')::bigint),'[]'::jsonb));
end $$;
revoke all on function public.hotel_concierge(jsonb) from public,anon,service_role;
grant execute on function public.hotel_concierge(jsonb) to authenticated;
notify pgrst,'reload schema';
commit;

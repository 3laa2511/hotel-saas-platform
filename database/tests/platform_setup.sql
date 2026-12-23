begin;
insert into auth.users(id,email,email_confirmed_at) values ('00000000-0000-4000-8000-000000000125','setup@example.invalid',now());
insert into auth.sessions(id,user_id) values('00000000-0000-4000-8000-000000000126','00000000-0000-4000-8000-000000000125');
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000125';
set local request.jwt.claims='{"session_id":"00000000-0000-4000-8000-000000000126","role":"authenticated","is_anonymous":false}';
set local role authenticated;
do $$begin
 begin perform public.hotel_platform_setup('{"action":"setupOptions"}'); raise exception 'unprivileged read';
 exception when insufficient_privilege then null; end;
end$$;
reset role;
insert into public.hotel_platform_grants(user_id) values('00000000-0000-4000-8000-000000000125');
set local role authenticated;
do $$
declare c uuid; p uuid; d jsonb:='{"action":"setupCompany","name":"Portfolio","code":"my-co"}';
 h jsonb:='{"action":"setupHotel","name":"Hotel","code":"my-hotel","currency":"SAR","zone":"Asia/Riyadh"}';
begin
 c:=(public.hotel_platform_setup(d)->>'companyId')::uuid;
 if public.hotel_platform_setup('{"action":"setupOptions"}')#>>'{companies,0,id}' is distinct from c::text then raise exception 'missing company';end if;
 begin perform public.hotel_platform_setup(h||jsonb_build_object('companyId',gen_random_uuid())); raise exception 'unrelated hotel';
 exception when insufficient_privilege then null; end;
 p:=(public.hotel_platform_setup(h||jsonb_build_object('companyId',c))->>'propertyId')::uuid;
 if not exists(select from jsonb_array_elements(public.hotel_workspace_directory()->'items') x where x->>'property_id'=p::text and (x->>'can_manage')::boolean) then raise exception 'missing manager access';end if;
 begin perform public.hotel_platform_setup(h||jsonb_build_object('companyId',c));raise exception 'duplicate';exception when unique_violation then null;end;
 perform public.hotel_platform_setup(h||'{"action":"setupStandalone"}');
 if (public.hotel_workspace_directory()->>'count')::int<>2 then raise exception 'standalone missing';end if;
end $$;
reset role;
do $$begin
 if (select count(*) from hotel_private.platform_events where actor=auth.uid())<>4 then raise exception 'missing audit';end if;
end $$;
rollback;

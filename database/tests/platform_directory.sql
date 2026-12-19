begin;
alter table auth.users add column if not exists deleted_at timestamptz, add column if not exists banned_until timestamptz, add column if not exists is_anonymous boolean default false;
insert into auth.users(id,email,email_confirmed_at) values
 ('00000000-0000-4000-8000-000000000001','admin@example.invalid',now()),
 ('00000000-0000-4000-8000-000000000002','owner@example.invalid',now());
insert into auth.sessions values('00000000-0000-4000-8000-000000000003','00000000-0000-4000-8000-000000000001');
set local request.jwt.claim.sub='00000000-0000-4000-8000-000000000001';
set local request.jwt.claims='{"session_id":"00000000-0000-4000-8000-000000000003","role":"authenticated","is_anonymous":false}';
set local role authenticated;
do $$begin
 begin perform public.hotel_platform_directory('{"action":"platformList"}'); raise exception 'unprivileged read';
 exception when insufficient_privilege then null; end;
end$$;
reset role;
insert into public.hotel_platform_grants(user_id) values('00000000-0000-4000-8000-000000000001');
set local role authenticated;
do $$
declare c uuid; p uuid; d jsonb:='{"action":"platformCompany","name":"Example","code":"qa-test","email":"owner@example.invalid","reason":"testing"}';
begin
 begin perform public.hotel_platform_directory(d||'{"email":"admin@example.invalid"}'); raise exception 'self assignment';
 exception when insufficient_privilege then null; end;
 perform public.hotel_platform_directory(d);
 begin perform public.hotel_platform_directory(d);raise exception 'duplicate';exception when unique_violation then null;end;
 select (x->>'id')::uuid into strict c from jsonb_array_elements(public.hotel_platform_directory('{"action":"platformList"}')->'companies') x where x->>'code'='qa-test';
 perform public.hotel_platform_directory(d||jsonb_build_object('action','platformHotel','companyId',c,'currency','SAR','zone','Asia/Riyadh'));
 select (x#>>'{hotels,0,id}')::uuid into strict p from jsonb_array_elements(public.hotel_platform_directory('{"action":"platformList"}')->'companies') x where x->>'code'='qa-test';
 perform public.hotel_platform_directory(jsonb_build_object('action','platformStatus','companyId',c,'propertyId',p,'active',false,'reason','stop'));
end$$;
reset role;
do $$begin
 if (select count(*) from hotel_private.platform_events)<>3 or exists(select from public.hotel_properties where code='qa-test' and active) then raise exception 'audit or status';end if;
end$$;
rollback;

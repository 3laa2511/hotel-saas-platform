begin;
insert into auth.users(id,email,email_confirmed_at) values('11111111-1111-4111-8111-111111111111','staff@example.invalid',now());
insert into auth.sessions(id,user_id) values('22222222-2222-4222-8222-222222222222','11111111-1111-4111-8111-111111111111');
insert into public.hotel_companies(id,name,slug) values('33333333-3333-4333-8333-333333333333','Test','test-chain');
insert into public.hotel_properties(id,company_id,name,code,currency,time_zone)
 select gen_random_uuid(),'33333333-3333-4333-8333-333333333333',k,k,'SAR','Asia/Riyadh' from unnest(array['east','west','north']) k;
insert into public.hotel_memberships(company_id,user_id) values('33333333-3333-4333-8333-333333333333','11111111-1111-4111-8111-111111111111');
insert into public.hotel_property_grants(company_id,property_id,user_id,role)
 select company_id,id,'11111111-1111-4111-8111-111111111111','propertyManager' from public.hotel_properties where company_id='33333333-3333-4333-8333-333333333333' and code<>'north';
insert into hotel_private.login_lookup_key(digest) values(sha256(convert_to(repeat('t',64),'UTF8')));
set local role anon;
do $$ begin
 begin perform public.hotel_login_alias('staff','east','bad');raise exception 'public lookup';exception when insufficient_privilege then null;end;
 if public.hotel_login_alias('Staff','east',repeat('t',64)) is distinct from 'staff@example.invalid' or public.hotel_login_alias('staff','north',repeat('t',64)) is not null then raise exception 'alias mismatch';end if;
end $$;
set local request.jwt.claim.sub='11111111-1111-4111-8111-111111111111';
set local request.jwt.claims='{"session_id":"22222222-2222-4222-8222-222222222222","role":"authenticated","is_anonymous":false}';
set local role authenticated;
do $$ begin
 if public.hotel_bind_login(null,false) or public.hotel_bind_login('north',false) or not public.hotel_bind_login('test-chain/EAST',false)
 or public.hotel_bind_login('west',false) or not public.hotel_bind_login(null,true) then raise exception 'invalid branch selection';end if;
 if public.hotel_branch_session(null,(select id from public.hotel_properties where code='west' and company_id='33333333-3333-4333-8333-333333333333'),null)
 or not public.hotel_branch_session(null,(select id from public.hotel_properties where code='east' and company_id='33333333-3333-4333-8333-333333333333'),null)
 then raise exception 'cross branch operation';end if;
 if public.hotel_workspace_directory()->>'count' is distinct from '1' or public.hotel_workforce_scopes()#>>'{items,0,property_code}' is distinct from 'east' then raise exception 'unscoped list'; end if;
end $$;
reset role;
update public.hotel_properties set active=false where code='east' and company_id='33333333-3333-4333-8333-333333333333';
set local role authenticated;
do $$ begin if public.hotel_bind_login(null,true) then raise exception 'suspended branch';end if;end $$;
rollback;

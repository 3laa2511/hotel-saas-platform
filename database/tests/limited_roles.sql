-- Disposable PostgreSQL fixture. Run after 001, 002 and 003.
begin;
insert into auth.users(id) values
('00000000-0000-0000-0000-000000000021'),('00000000-0000-0000-0000-000000000022'),('00000000-0000-0000-0000-000000000023'),('00000000-0000-0000-0000-000000000024');
insert into public.hotel_companies(id,slug,name) values
('10000000-0000-0000-0000-000000000021','alpha','Alpha'),('10000000-0000-0000-0000-000000000022','beta','Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-0000-0000-000000000021','10000000-0000-0000-0000-000000000021','A1','Alpha 1','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000022','10000000-0000-0000-0000-000000000021','A2','Alpha 2','SAR','Asia/Riyadh'),
('20000000-0000-0000-0000-000000000023','10000000-0000-0000-0000-000000000022','B1','Beta 1','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values
('10000000-0000-0000-0000-000000000021','00000000-0000-0000-0000-000000000021'),
('10000000-0000-0000-0000-000000000021','00000000-0000-0000-0000-000000000022'),
('10000000-0000-0000-0000-000000000021','00000000-0000-0000-0000-000000000023');
insert into public.hotel_limited_grants(company_id,property_id,user_id,role,subject_id,ends_at) values
('10000000-0000-0000-0000-000000000021','20000000-0000-0000-0000-000000000021','00000000-0000-0000-0000-000000000021','maintenance','00000000-0000-0000-0000-000000000021',null),
('10000000-0000-0000-0000-000000000021','20000000-0000-0000-0000-000000000021','00000000-0000-0000-0000-000000000021','employee','00000000-0000-0000-0000-000000000021',null),
('10000000-0000-0000-0000-000000000021','20000000-0000-0000-0000-000000000021','00000000-0000-0000-0000-000000000022','guest','30000000-0000-0000-0000-000000000021',now()+interval '1 day'),
('10000000-0000-0000-0000-000000000021','20000000-0000-0000-0000-000000000022','00000000-0000-0000-0000-000000000023','ownerInvestor','20000000-0000-0000-0000-000000000022',null);
insert into public.hotel_platform_grants(user_id) values('00000000-0000-0000-0000-000000000024');
do $$ begin
 begin
  insert into public.hotel_limited_grants(company_id,property_id,user_id,role,subject_id) values
  ('10000000-0000-0000-0000-000000000021','20000000-0000-0000-0000-000000000021','00000000-0000-0000-0000-000000000021','employee','00000000-0000-0000-0000-000000000022');
  raise exception 'foreign employee subject accepted';
 exception when check_violation then null; end;
 begin
  insert into public.hotel_limited_grants(company_id,property_id,user_id,role,subject_id) values
  ('10000000-0000-0000-0000-000000000021','20000000-0000-0000-0000-000000000021','00000000-0000-0000-0000-000000000022','guest','30000000-0000-0000-0000-000000000022');
  raise exception 'guest without expiry accepted';
 exception when check_violation then null; end;
 begin
  insert into public.hotel_limited_grants(company_id,property_id,user_id,role,subject_id) values
  ('10000000-0000-0000-0000-000000000021','20000000-0000-0000-0000-000000000023','00000000-0000-0000-0000-000000000023','ownerInvestor','20000000-0000-0000-0000-000000000023');
  raise exception 'cross-tenant property accepted';
 exception when foreign_key_violation then null; end;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000021',true);
do $$ begin
 if (select count(*) from public.hotel_effective_limited_roles('10000000-0000-0000-0000-000000000021','20000000-0000-0000-0000-000000000021') r where r.scope_kind='self' and r.scope_id=auth.uid())<>2 then raise exception 'self scope mismatch'; end if;
 if (select count(*) from public.hotel_properties)<>1 or (select count(*) from public.hotel_limited_grants)<>2 then raise exception 'self visibility'; end if;
 if exists(select 1 from public.hotel_effective_property_roles('10000000-0000-0000-0000-000000000021','20000000-0000-0000-0000-000000000021')) or public.hotel_has_platform_role() then raise exception 'self role escalated'; end if;
 begin
  insert into public.hotel_platform_grants(user_id) values(auth.uid());
  raise exception 'platform escalation';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000022',true);
do $$ begin
 if not exists(select 1 from public.hotel_effective_limited_roles('10000000-0000-0000-0000-000000000021','20000000-0000-0000-0000-000000000021') r where r.role='guest' and r.scope_kind='guest' and r.scope_id='30000000-0000-0000-0000-000000000021') then raise exception 'guest scope missing'; end if;
 if (select count(*) from public.hotel_properties)<>1 or (select count(*) from public.hotel_limited_grants)<>1 then raise exception 'guest visibility'; end if;
 if exists(select 1 from public.hotel_effective_property_roles('10000000-0000-0000-0000-000000000021','20000000-0000-0000-0000-000000000021')) then raise exception 'guest escalated'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000023',true);
do $$ begin
 if not exists(select 1 from public.hotel_effective_limited_roles('10000000-0000-0000-0000-000000000021','20000000-0000-0000-0000-000000000022') r where r.scope_kind='owner' and r.role='ownerInvestor') then raise exception 'owner scope'; end if;
 if (select count(*) from public.hotel_properties)<>1 or exists(select 1 from public.hotel_properties where code<>'A2') then raise exception 'owner property leak'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000024',true);
do $$ begin
 if not public.hotel_has_platform_role() then raise exception 'platform role missing'; end if;
 if exists(select 1 from public.hotel_properties) or exists(select 1 from public.hotel_companies) or exists(select 1 from public.hotel_limited_grants) then raise exception 'platform implicit tenant access'; end if;
end $$;
reset role;
update public.hotel_limited_grants set starts_at=now()-interval '2 days',ends_at=now()-interval '1 day' where role='guest';
update public.hotel_memberships set active=false where user_id='00000000-0000-0000-0000-000000000021';
update public.hotel_platform_grants set revoked_at=now();
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000022',true);
do $$ begin
 if exists(select 1 from public.hotel_properties) or exists(select 1 from public.hotel_effective_limited_roles('10000000-0000-0000-0000-000000000021','20000000-0000-0000-0000-000000000021')) then raise exception 'expired guest scope effective'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000021',true);
do $$ begin
 if exists(select 1 from public.hotel_properties) or exists(select 1 from public.hotel_effective_limited_roles('10000000-0000-0000-0000-000000000021','20000000-0000-0000-0000-000000000021')) then raise exception 'inactive membership effective'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000024',true);
do $$ begin
 if public.hotel_has_platform_role() then raise exception 'revoked platform role effective'; end if;
end $$;
reset role;
set local role anon;
do $$ begin
 begin
  perform public.hotel_has_platform_role();
  raise exception 'anonymous platform resolver allowed';
 exception when insufficient_privilege then null; end;
 begin
  perform * from public.hotel_effective_limited_roles('10000000-0000-0000-0000-000000000021','20000000-0000-0000-0000-000000000021');
  raise exception 'anonymous limited resolver allowed';
 exception when insufficient_privilege then null; end;
end $$;
reset role;
rollback;

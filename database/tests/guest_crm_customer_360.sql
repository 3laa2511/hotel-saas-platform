-- Isolated PostgreSQL only. All synthetic records are rolled back.
begin;

-- Schema and direct-access preflight, run as the disposable database owner.
do $$
declare secured_count integer;
begin
 select count(*) into secured_count
 from pg_class c join pg_namespace n on n.oid=c.relnamespace
 where n.nspname='hotel_private' and c.relname in (
  'guest_profiles','guest_profile_contacts','guest_profile_reservation_links',
  'guest_profile_consents','guest_profile_merge_events','guest_profile_audit_events','guest_crm_request_log'
 ) and c.relrowsecurity;
 if secured_count<>7 then raise exception 'guest CRM tables missing or RLS disabled: %',secured_count;end if;
 if has_table_privilege('anon','hotel_private.guest_profiles','select')
  or has_table_privilege('authenticated','hotel_private.guest_profiles','select')
  or has_table_privilege('authenticated','hotel_private.guest_profiles','insert')
  or has_table_privilege('service_role','hotel_private.guest_profiles','select') then
  raise exception 'direct guest CRM table privileges are present';
 end if;
 if has_function_privilege('anon','public.hotel_guest_crm(uuid,uuid,jsonb)','execute')
  or not has_function_privilege('authenticated','public.hotel_guest_crm(uuid,uuid,jsonb)','execute') then
  raise exception 'Guest CRM RPC grants are incorrect';
 end if;
end $$;

insert into auth.users(id,email,email_confirmed_at) values
 ('00000000-0000-0000-0000-000000000391','crm-manager@example.test',now()),
 ('00000000-0000-0000-0000-000000000392','crm-relations@example.test',now()),
 ('00000000-0000-0000-0000-000000000393','crm-frontdesk@example.test',now()),
 ('00000000-0000-0000-0000-000000000394','crm-other-tenant@example.test',now()),
 ('00000000-0000-0000-0000-000000000395','crm-other-property@example.test',now()),
 ('00000000-0000-0000-0000-000000000396','crm-no-role@example.test',now());
insert into auth.sessions(id,user_id) values
 ('30000000-0000-0000-0000-000000000391','00000000-0000-0000-0000-000000000391'),
 ('30000000-0000-0000-0000-000000000392','00000000-0000-0000-0000-000000000392'),
 ('30000000-0000-0000-0000-000000000393','00000000-0000-0000-0000-000000000393'),
 ('30000000-0000-0000-0000-000000000394','00000000-0000-0000-0000-000000000394'),
 ('30000000-0000-0000-0000-000000000395','00000000-0000-0000-0000-000000000395'),
 ('30000000-0000-0000-0000-000000000396','00000000-0000-0000-0000-000000000396');

insert into public.hotel_companies(id,slug,name) values
 ('10000000-0000-0000-0000-000000000391','crm-alpha','CRM Alpha'),
 ('10000000-0000-0000-0000-000000000392','crm-beta','CRM Beta');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
 ('20000000-0000-0000-0000-000000000391','10000000-0000-0000-0000-000000000391','A1','Alpha One','SAR','Asia/Riyadh'),
 ('20000000-0000-0000-0000-000000000395','10000000-0000-0000-0000-000000000391','A2','Alpha Two','SAR','Asia/Riyadh'),
 ('20000000-0000-0000-0000-000000000392','10000000-0000-0000-0000-000000000392','B1','Beta One','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values
 ('10000000-0000-0000-0000-000000000391','00000000-0000-0000-0000-000000000391'),
 ('10000000-0000-0000-0000-000000000391','00000000-0000-0000-0000-000000000392'),
 ('10000000-0000-0000-0000-000000000391','00000000-0000-0000-0000-000000000393'),
 ('10000000-0000-0000-0000-000000000391','00000000-0000-0000-0000-000000000395'),
 ('10000000-0000-0000-0000-000000000391','00000000-0000-0000-0000-000000000396'),
 ('10000000-0000-0000-0000-000000000392','00000000-0000-0000-0000-000000000394');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values
 ('10000000-0000-0000-0000-000000000391','20000000-0000-0000-0000-000000000391','00000000-0000-0000-0000-000000000391','propertyManager'),
 ('10000000-0000-0000-0000-000000000391','20000000-0000-0000-0000-000000000395','00000000-0000-0000-0000-000000000395','propertyManager'),
 ('10000000-0000-0000-0000-000000000392','20000000-0000-0000-0000-000000000392','00000000-0000-0000-0000-000000000394','propertyManager');

insert into public.hotel_departments(id,company_id,property_id,code,name) values
 ('40000000-0000-0000-0000-000000000391','10000000-0000-0000-0000-000000000391','20000000-0000-0000-0000-000000000391','guestRelations','Guest Relations'),
 ('40000000-0000-0000-0000-000000000393','10000000-0000-0000-0000-000000000391','20000000-0000-0000-0000-000000000391','frontOffice','Front Office');
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role) values
 ('10000000-0000-0000-0000-000000000391','20000000-0000-0000-0000-000000000391','40000000-0000-0000-0000-000000000391','00000000-0000-0000-0000-000000000392','guestRelations'),
 ('10000000-0000-0000-0000-000000000391','20000000-0000-0000-0000-000000000391','40000000-0000-0000-0000-000000000393','00000000-0000-0000-0000-000000000393','frontDesk');

insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
 ('50000000-0000-0000-0000-000000000391','10000000-0000-0000-0000-000000000391','20000000-0000-0000-0000-000000000391','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity,inventory_status) values
 ('60000000-0000-0000-0000-000000000391','10000000-0000-0000-0000-000000000391','20000000-0000-0000-0000-000000000391','50000000-0000-0000-0000-000000000391','101',2,'active');

-- Manager: bind a real scoped management session.
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000391',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000391"}',true);
do $$
begin
 if public.hotel_bind_login('A1',false) is distinct from true then raise exception 'manager branch bind failed';end if;
 if public.hotel_portal_session('management') is distinct from 'management' then raise exception 'manager portal bind failed';end if;
end $$;

-- The legacy reservation constructor is intentionally not executable by authenticated browser sessions.
-- Seed the synthetic booking under the disposable database owner while retaining the test user's JWT/session claims.
reset role;
do $$
declare c uuid:='10000000-0000-0000-0000-000000000391'; p uuid:='20000000-0000-0000-0000-000000000391';
 a date:=(now() at time zone 'Asia/Riyadh')::date+1; rid uuid;
begin
 rid:=public.hotel_create_reservation(c,p,'60000000-0000-0000-0000-000000000391',a,a+1,1,0,
   gen_random_uuid(),'Mona CRM Test','mona@example.test','+966501234567','direct','confirmed');
 perform set_config('crm.test.reservation',rid::text,true);
end $$;

set local role authenticated;
do $$
declare data jsonb;
begin
 data:=public.hotel_workspace_directory();
 if (data#>>'{items,0,can_guest_crm}') is distinct from 'true' then
  raise exception 'manager guest CRM capability missing from workspace directory: %',data;
 end if;
 if has_table_privilege('authenticated','hotel_private.guest_profiles','select')
  or has_table_privilege('authenticated','hotel_private.guest_profiles','insert')
  or has_table_privilege('anon','hotel_private.guest_profiles','select')
  or has_table_privilege('service_role','hotel_private.guest_profiles','select') then
  raise exception 'direct guest profile table privileges leaked';
 end if;
 begin perform * from hotel_private.guest_profiles; raise exception 'private guest profile table exposed';
 exception when insufficient_privilege then null;end;
end $$;

do $$
declare
 c uuid:='10000000-0000-0000-0000-000000000391';
 p uuid:='20000000-0000-0000-0000-000000000391';
 req uuid:=gen_random_uuid();
 payload jsonb;
 result jsonb;
 profile_id uuid;
 duplicate_profile_id uuid;
 detail jsonb;
 source_phone_id uuid;
 target_phone_id uuid;
 request_id uuid:=gen_random_uuid();
 reservation_id uuid:=current_setting('crm.test.reservation')::uuid;
 consent_id uuid;
 merge_result jsonb;
begin
 payload:=jsonb_build_object('op','create','requestId',req,'displayName','Mona Guest',
   'preferredLanguage','ar','email','mona@example.test','phone','+966501234567');
 result:=public.hotel_guest_crm(c,p,payload);
 if result->>'status'<>'created' then raise exception 'profile creation failed: %',result;end if;
 profile_id:=(result->>'profileId')::uuid;
 if (public.hotel_guest_crm(c,p,payload)->>'profileId') is distinct from profile_id::text then
  raise exception 'identical create retry was not idempotent';
 end if;
 perform set_config('crm.test.profile',profile_id::text,true);
 perform set_config('crm.test.create_request',req::text,true);

 result:=public.hotel_guest_crm(c,p,jsonb_build_object('op','create','requestId',gen_random_uuid(),
   'displayName','Mona Guest','preferredLanguage','ar','email','mona@example.test'));
 if result->>'status'<>'review_required' or jsonb_array_length(result->'potentialMatches')<>1 then
  raise exception 'potential duplicate was not surfaced: %',result;
 end if;

 result:=public.hotel_guest_crm(c,p,jsonb_build_object('op','create','requestId',gen_random_uuid(),
   'displayName','Mona Guest Duplicate','preferredLanguage','en','email','mona@example.test',
   'phone','+966501111222','confirmDistinct',true,'matchReviewReason','Booking identity checked by staff'));
 if result->>'status'<>'created' then raise exception 'separately confirmed profile creation failed: %',result;end if;
 duplicate_profile_id:=(result->>'profileId')::uuid;
 perform set_config('crm.test.duplicate_profile',duplicate_profile_id::text,true);

 result:=public.hotel_guest_crm(c,p,jsonb_build_object('op','update','requestId',gen_random_uuid(),
   'profileId',profile_id,'displayName','Mona Guest Updated','preferredLanguage','en'));
 if result->>'status'<>'updated' then raise exception 'profile update failed';end if;

 result:=public.hotel_guest_crm(c,p,jsonb_build_object('op','contact_add','requestId',gen_random_uuid(),
   'profileId',profile_id,'kind','email','value','mona.alt@example.test'));
 if result->>'status'<>'saved' then raise exception 'additional contact was not saved';end if;

 result:=public.hotel_guest_crm(c,p,jsonb_build_object('op','link_reservation','requestId',gen_random_uuid(),
   'profileId',profile_id,'reservationId',reservation_id,'relationshipRole','leadGuest'));
 if result->>'status'<>'linked' then raise exception 'lead guest reservation link failed';end if;

 result:=public.hotel_guest_crm(c,p,jsonb_build_object('op','link_reservation','requestId',gen_random_uuid(),
   'profileId',duplicate_profile_id,'reservationId',reservation_id,'relationshipRole','occupant'));
 if result->>'status'<>'linked' then raise exception 'occupant reservation link failed';end if;

 detail:=public.hotel_guest_crm(c,p,jsonb_build_object('op','get','profileId',duplicate_profile_id));
 select (x->>'id')::uuid into source_phone_id
 from jsonb_array_elements(detail->'contacts') x where x->>'kind'='phone';
 result:=public.hotel_guest_crm(c,p,jsonb_build_object('op','consent','requestId',gen_random_uuid(),
   'profileId',duplicate_profile_id,'contactId',source_phone_id,'channel','sms',
   'granted',false,'source','Front desk opt-out','sourceReference','CRM-QA-01'));
 if result->>'status'<>'recorded' or result->>'granted'<>'false' then raise exception 'consent opt-out not recorded';end if;
 consent_id:=(result->>'consentId')::uuid;
 perform set_config('crm.test.consent_id',consent_id::text,true);
 perform set_config('crm.test.consent_source_profile',duplicate_profile_id::text,true);
 perform set_config('crm.test.consent_source_contact',source_phone_id::text,true);

 detail:=public.hotel_guest_crm(c,p,jsonb_build_object('op','get','profileId',duplicate_profile_id));
 result:=public.hotel_guest_crm(c,p,jsonb_build_object('op','merge','requestId',gen_random_uuid(),
   'sourceProfileId',duplicate_profile_id,'targetProfileId',profile_id,
   'reason','Staff verified both records belong to the same person'));
 if result->>'status'<>'merged' or (result->>'sourceProfileId')::uuid<>duplicate_profile_id
   or (result->>'targetProfileId')::uuid<>profile_id then raise exception 'profile merge failed: %',result;end if;
 if (result->>'movedContacts')::integer<>1
   or (result->>'duplicateContactsRetired')::integer<>1
   or (result->>'movedReservationLinks')::integer<>1 then
  raise exception 'merge reconciliation counts wrong: %',result;
 end if;
 perform set_config('crm.test.merge_result',result::text,true);

 detail:=public.hotel_guest_crm(c,p,jsonb_build_object('op','get','profileId',profile_id));
 if jsonb_array_length(detail->'contacts')<>4 then raise exception 'merged contact set incomplete: %',detail->'contacts';end if;
 if jsonb_array_length(detail->'reservations')<>2 then raise exception 'reservation roles were not retained: %',detail->'reservations';end if;
 if not exists(select 1 from jsonb_array_elements(detail->'consents') x where x->>'id'=consent_id::text and x->>'granted'='false') then
  raise exception 'consent decision was not preserved on merge';
 end if;
 perform set_config('crm.test.target_profile',profile_id::text,true);

 begin
  perform public.hotel_guest_crm(c,p,jsonb_build_object('op','update','requestId',req,
    'profileId',profile_id,'displayName','Different Payload','preferredLanguage','en'));
  raise exception 'changed idempotent replay accepted';
 exception when unique_violation then null;end;

 result:=public.hotel_guest_crm(c,p,jsonb_build_object('op','search','query','Mona','limit',50,'offset',0));
 if (result->>'total')::integer<>1 or jsonb_array_length(result->'items')<>1
   or (result->'items'->0->>'id')::uuid<>profile_id then
  raise exception 'merged source still appears as an active profile: %',result;
 end if;
 perform set_config('crm.test.target_profile',profile_id::text,true);
end $$;

-- The append-only consent trigger permits only the profile reassociation performed by an audited merge.
reset role;
do $$
declare
 cid uuid:=current_setting('crm.test.consent_id')::uuid;
 source_id uuid:=current_setting('crm.test.duplicate_profile')::uuid;
 target_id uuid:=current_setting('crm.test.target_profile')::uuid;
 c uuid:='10000000-0000-0000-0000-000000000391';
begin
 if (select count(*) from hotel_private.guest_profiles gp
     where gp.company_id=c and gp.id=source_id and gp.merged_into=target_id and gp.archived_at is not null)<>1 then
  raise exception 'source profile was not retained as a soft-merged record';
 end if;
 if (select count(*) from hotel_private.guest_profile_contacts ct
     where ct.company_id=c and ct.profile_id=source_id and ct.retired_at is null)<>0 then
  raise exception 'active contacts remained on merged profile';
 end if;
 if (select count(*) from hotel_private.guest_profile_consents co
     where co.company_id=c and co.id=cid and co.profile_id=target_id and co.granted=false
       and co.source='Front desk opt-out' and co.source_reference='CRM-QA-01'
       and co.recorded_by='00000000-0000-0000-0000-000000000391'
       and co.contact_id=current_setting('crm.test.consent_source_contact')::uuid)<>1 then
  raise exception 'consent record fields did not survive profile reassociation';
 end if;
 if (select count(*) from hotel_private.guest_profile_merge_events me
     where me.company_id=c and me.source_profile_id=source_id and me.target_profile_id=target_id)<>1 then
  raise exception 'merge event was not persisted';
 end if;
 if not exists(select 1 from hotel_private.guest_profile_audit_events ae
     where ae.company_id=c and ae.profile_id=target_id and ae.event_kind='profile_merged') then
  raise exception 'profile merge audit event missing';
 end if;

 begin update hotel_private.guest_profile_consents set granted=true where id=cid;
  raise exception 'consent decision mutation was allowed';
 exception when sqlstate '55000' then null;end;
 begin delete from hotel_private.guest_profile_consents where id=cid;
  raise exception 'consent history deletion was allowed';
 exception when sqlstate '55000' then null;end;
 begin update hotel_private.guest_profile_merge_events set reason='mutated' where source_profile_id=current_setting('crm.test.duplicate_profile')::uuid;
  raise exception 'merge history mutation was allowed';
 exception when sqlstate '55000' then null;end;
end $$;

-- Guest relations department staff can use this workspace without receiving property-wide manager powers.
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000392',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000392"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000391';p uuid:='20000000-0000-0000-0000-000000000391';
begin
 if public.hotel_bind_login('A1',false) is distinct from true then raise exception 'guestRelations branch bind failed';end if;
 if public.hotel_portal_session('staff') is distinct from 'staff' then raise exception 'guestRelations staff portal bind failed';end if;
 if public.hotel_workspace_directory()#>>'{items,0,can_guest_crm}' is distinct from 'true' then
  raise exception 'guestRelations directory capability not exposed';
 end if;
 if (public.hotel_guest_crm(c,p,jsonb_build_object('op','search','query','Mona'))->>'total')::integer<>1 then
  raise exception 'guestRelations role could not access CRM';
 end if;
end $$;

-- Front desk staff are scoped to the same property and only receive the CRM capability.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000393',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000393"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000391';p uuid:='20000000-0000-0000-0000-000000000391';
begin
 if public.hotel_bind_login('A1',false) is distinct from true then raise exception 'front desk branch bind failed';end if;
 if public.hotel_portal_session('staff') is distinct from 'staff' then raise exception 'front desk portal bind failed';end if;
 if (public.hotel_guest_crm(c,p,jsonb_build_object('op','search','query','Mona'))->>'total')::integer<>1 then
  raise exception 'frontDesk role could not access CRM';
 end if;
end $$;

-- Same-company staff at another property cannot see a profile merely because it belongs to their company.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000395',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000395"}',true);
do $$
declare c uuid:='10000000-0000-0000-0000-000000000391';p uuid:='20000000-0000-0000-0000-000000000395';
begin
 if public.hotel_bind_login('A2',false) is distinct from true then raise exception 'second property bind failed';end if;
 if public.hotel_portal_session('management') is distinct from 'management' then raise exception 'second property manager portal bind failed';end if;
 if (public.hotel_guest_crm(c,p,jsonb_build_object('op','search','query','Mona'))->>'total')::integer<>0 then
  raise exception 'sibling property saw unlinked guest profile';
 end if;
 begin perform public.hotel_guest_crm(c,p,jsonb_build_object('op','get','profileId',current_setting('crm.test.target_profile')::uuid));
  raise exception 'sibling property could read a profile from another property';
 exception when no_data_found then null; end;
end $$;

-- A different tenant cannot use this RPC against the Alpha hotel.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000394',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000394"}',true);
do $$
begin
 if public.hotel_bind_login('B1',false) is distinct from true then raise exception 'other tenant branch bind failed';end if;
 if public.hotel_portal_session('management') is distinct from 'management' then raise exception 'other tenant manager portal bind failed';end if;
 begin
  perform public.hotel_guest_crm('10000000-0000-0000-0000-000000000391','20000000-0000-0000-0000-000000000391',
   jsonb_build_object('op','search','query','Mona'));
  raise exception 'cross-tenant guest CRM read allowed';
 exception when insufficient_privilege then null;end;
end $$;

-- A member with no matching role is denied despite belonging to the correct company.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000396',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000396"}',true);
do $$
begin
 if public.hotel_bind_login('A1',false) then raise exception 'unauthorized user bound to property';end if;
 begin
  perform public.hotel_guest_crm('10000000-0000-0000-0000-000000000391','20000000-0000-0000-0000-000000000391',
   jsonb_build_object('op','search','query','Mona'));
  raise exception 'unprivileged employee accessed guest CRM';
 exception when insufficient_privilege then null;end;
end $$;

reset role;
do $$
begin
 if (select count(*) from hotel_private.guest_profiles where company_id='10000000-0000-0000-0000-000000000391' and archived_at is null and merged_into is null)<>1 then
  raise exception 'unexpected active profile fixture count';
 end if;
 if (select count(*) from hotel_private.guest_profile_merge_events where source_profile_id=current_setting('crm.test.duplicate_profile')::uuid)<>1 then
  raise exception 'merge audit event missing';
 end if;
 if not exists(select 1 from hotel_private.guest_profile_audit_events where profile_id=current_setting('crm.test.target_profile')::uuid and event_kind='profile_merged') then
  raise exception 'profile audit event missing';
 end if;
end $$;

rollback;

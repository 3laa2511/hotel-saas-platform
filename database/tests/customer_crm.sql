-- PI-08 CRM acceptance. Disposable fixtures only; everything rolls back.
begin;
insert into auth.users(id,email,email_confirmed_at) values
 ('00000000-0000-4000-8000-000000000201','crm-manager@example.invalid',now()),
 ('00000000-0000-4000-8000-000000000202','crm-auditor@example.invalid',now());
insert into auth.sessions(id,user_id) values
 ('30000000-0000-4000-8000-000000000201','00000000-0000-4000-8000-000000000201'),
 ('30000000-0000-4000-8000-000000000202','00000000-0000-4000-8000-000000000202');

insert into public.hotel_companies(id,slug,name) values
 ('10000000-0000-4000-8000-000000000201','crm-tenant','CRM tenant'),
 ('10000000-0000-4000-8000-000000000202','crm-other','Other tenant');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
 ('20000000-0000-4000-8000-000000000201','10000000-0000-4000-8000-000000000201','CRM1','CRM Hotel','SAR','Asia/Riyadh'),
 ('20000000-0000-4000-8000-000000000202','10000000-0000-4000-8000-000000000202','OTH1','Other Hotel','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values
 ('10000000-0000-4000-8000-000000000201','00000000-0000-4000-8000-000000000201'),
 ('10000000-0000-4000-8000-000000000201','00000000-0000-4000-8000-000000000202');
insert into public.hotel_company_grants(company_id,user_id,role) values
 ('10000000-0000-4000-8000-000000000201','00000000-0000-4000-8000-000000000201','companyOwner'),
 ('10000000-0000-4000-8000-000000000201','00000000-0000-4000-8000-000000000201','financeDirector'),
 ('10000000-0000-4000-8000-000000000201','00000000-0000-4000-8000-000000000202','internalAuditor');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values
 ('10000000-0000-4000-8000-000000000201','20000000-0000-4000-8000-000000000201','00000000-0000-4000-8000-000000000201','propertyManager');
insert into hotel_private.room_types(id,company_id,property_id,code,name,max_occupancy) values
 ('40000000-0000-4000-8000-000000000201','10000000-0000-4000-8000-000000000201','20000000-0000-4000-8000-000000000201','STD','Standard',2);
insert into hotel_private.rooms(id,company_id,property_id,room_type_id,code,capacity) values
 ('50000000-0000-4000-8000-000000000201','10000000-0000-4000-8000-000000000201','20000000-0000-4000-8000-000000000201','40000000-0000-4000-8000-000000000201','101',2);
insert into hotel_private.rate_plans(id,company_id,property_id,room_type_id,name,currency,nightly_minor,tax_bps,valid_from,valid_to,min_nights,max_nights,created_by,approved_by) values
 ('60000000-0000-4000-8000-000000000201','10000000-0000-4000-8000-000000000201','20000000-0000-4000-8000-000000000201','40000000-0000-4000-8000-000000000201','Standard','SAR',10000,1500,current_date-2,current_date+100,1,14,'00000000-0000-4000-8000-000000000201','00000000-0000-4000-8000-000000000202');

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000201',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000000201"}',true);

do $$
declare
 c uuid:='10000000-0000-4000-8000-000000000201';
 p uuid:='20000000-0000-4000-8000-000000000201';
 target_id uuid;
 source_id uuid;
 booking_id uuid;
 request_id uuid:='70000000-0000-4000-8000-000000000201';
 duplicate_id uuid:='70000000-0000-4000-8000-000000000202';
 merge_id uuid:='70000000-0000-4000-8000-000000000203';
 out jsonb;
 summary jsonb;
 a date:=(now() at time zone 'Asia/Riyadh')::date+3;
begin
 -- Durable customer record and request replay.
 out:=public.hotel_customer_crm(c,p,jsonb_build_object(
  'action','create','requestId',request_id,'fullName','John Doe',
  'email','JOHN@example.test','phone','+966 50 123 4567','preferredLanguage','en'));
 if out->>'created' is distinct from 'true' then raise exception 'customer creation failed: %',out;end if;
 target_id:=(out->>'customerId')::uuid;
 out:=public.hotel_customer_crm(c,p,jsonb_build_object(
  'action','create','requestId',request_id,'fullName','John Doe',
  'email','john@example.test','phone','+966501234567','preferredLanguage','en'));
 if out->>'replayed' is distinct from 'true' or (out->>'customerId')::uuid<>target_id then raise exception 'customer create replay failed';end if;

 -- A repeated name/contact match is returned for review, never silently merged.
 out:=public.hotel_customer_crm(c,p,jsonb_build_object(
  'action','create','requestId',duplicate_id,'fullName',' john   doe ',
  'email','john@example.test','phone','+966501234567','preferredLanguage','en'));
 if out->>'created' is distinct from 'false' or jsonb_array_length(out->'matches')<>1 then raise exception 'duplicate was not flagged: %',out;end if;

 -- Explicit confirmation is required to create a separate record for a genuine namesake.
 out:=public.hotel_customer_crm(c,p,jsonb_build_object(
  'action','create','requestId',duplicate_id,'fullName','John Doe',
  'email','john@example.test','phone','+966501234567','preferredLanguage','en','forceNew',true));
 if out->>'created' is distinct from 'true' then raise exception 'explicit separate profile failed: %',out;end if;
 source_id:=(out->>'customerId')::uuid;
 if source_id=target_id then raise exception 'duplicate profile IDs unexpectedly equal';end if;

 -- Profile search must not return all rows just because a phone query normalized to empty.
 out:=public.hotel_customer_crm(c,p,jsonb_build_object('action','search','term','John','limit',50));
 if jsonb_array_length(out->'items')<>2 then raise exception 'CRM search returned an unexpected set: %',out;end if;

 -- Internal notes and consent events are auditable and do not create a financial ledger.
 out:=public.hotel_customer_crm(c,p,jsonb_build_object('action','addNote','customerId',source_id,'note','Late arrival preference'));
 if out->>'noteId' is null then raise exception 'internal note not recorded';end if;
 out:=public.hotel_customer_crm(c,p,jsonb_build_object('action','setMarketingConsent','customerId',source_id,'granted',true,'source','signed_form'));
 if out->>'marketingConsent' is distinct from 'true' then raise exception 'marketing consent not recorded';end if;
 out:=public.hotel_customer_crm(c,p,jsonb_build_object('action','setMarketingConsent','customerId',source_id,'granted',false,'source','guest_portal'));
 if out->>'marketingConsent' is distinct from 'false' then raise exception 'marketing opt-out not recorded';end if;

 -- A priced booking, actual receipt, and immutable reservation subledger stay linked to the CRM identity.
 booking_id:=public.hotel_create_priced_reservation(
  c,p,'50000000-0000-4000-8000-000000000201',a,a+2,1,0,
  '70000000-0000-4000-8000-000000000204','John Doe','john@example.test','+966501234567',
  'direct','confirmed','60000000-0000-4000-8000-000000000201',null,23000);
 out:=public.hotel_customer_crm(c,p,jsonb_build_object(
  'action','linkReservation','customerId',source_id,'reservationId',booking_id));
 if out->>'linked' is distinct from 'true' then raise exception 'reservation link failed';end if;
 perform public.hotel_record_reservation_settlement(c,p,booking_id,
  '70000000-0000-4000-8000-000000000205','receipt',5000,'SAR','cash','CRM-RECEIPT-1');
 out:=public.hotel_customer_crm(c,p,jsonb_build_object('action','read','customerId',source_id));
 summary:=out->'summary';
 if (summary->>'reservationCount')::int<>1 or (summary->>'actualNetPaidMinor')::bigint<>5000
   or (summary->>'outstandingMinor')::bigint<>18000 then raise exception '360 finance values are not sourced from actual ledgers: %',summary;end if;

 -- Company-level authorized merge preserves reservation, settlement and subledger rows.
 out:=public.hotel_customer_crm(c,p,jsonb_build_object(
  'action','merge','sourceCustomerId',source_id,'targetCustomerId',target_id,
  'requestId',merge_id,'reason','Verified same person from original booking evidence'));
 if out->>'merged' is distinct from 'true' or out->>'replayed' is distinct from 'false' then raise exception 'merge failed: %',out;end if;
 out:=public.hotel_customer_crm(c,p,jsonb_build_object('action','read','customerId',target_id));
 summary:=out->'summary';
 if (summary->>'reservationCount')::int<>1 or (summary->>'actualNetPaidMinor')::bigint<>5000
   or (summary->>'outstandingMinor')::bigint<>18000 then raise exception 'merge changed reservation finance values: %',summary;end if;
 if jsonb_array_length(out->'notes')<>1 then raise exception 'internal note did not follow merge';end if;
 if (select count(*) from hotel_private.customer_contacts where company_id=c and customer_id=target_id and revoked_at is null)<>2 then
  raise exception 'duplicate contact history was not consolidated safely';end if;
 if (select count(*) from hotel_private.reservation_settlement_entries where company_id=c and property_id=p and reservation_id=booking_id)<>1
  or (select count(*) from hotel_private.reservation_subledger where company_id=c and property_id=p and reservation_id=booking_id)<>2
  or (select total_minor from hotel_private.reservation_prices where reservation_id=booking_id)<>23000 then
  raise exception 'financial source records changed during CRM merge';end if;
 out:=public.hotel_customer_crm(c,p,jsonb_build_object(
  'action','merge','sourceCustomerId',source_id,'targetCustomerId',target_id,
  'requestId',merge_id,'reason','Verified same person from original booking evidence'));
 if out->>'replayed' is distinct from 'true' then raise exception 'merge replay failed';end if;
 if (select count(*) from hotel_private.customer_merge_history where company_id=c and request_id=merge_id)<>1 then raise exception 'merge audit event missing';end if;
 if (select count(*) from hotel_private.customer_activity where company_id=c and customer_id=target_id and event_type='profile_merged')<>1 then raise exception 'merge activity missing';end if;
end $$;

-- Cross-company and unprivileged role checks use separate authenticated sessions.
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000202',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000000202"}',true);
do $$
begin
 begin
  perform public.hotel_customer_crm('10000000-0000-4000-8000-000000000201','20000000-0000-4000-8000-000000000201','{"action":"search","term":"John"}'::jsonb);
  raise exception 'internal auditor accessed customer PII without branch CRM authority';
 exception when insufficient_privilege then null;end;
 begin
  perform public.hotel_customer_crm('10000000-0000-4000-8000-000000000202','20000000-0000-4000-8000-000000000202','{"action":"search","term":"John"}'::jsonb);
  raise exception 'cross-company customer CRM access succeeded';
 exception when insufficient_privilege then null;end;
end $$;
reset role;
rollback;

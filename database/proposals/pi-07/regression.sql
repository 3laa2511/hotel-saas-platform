-- Disposable DB only: bootstrap_ci.sql, 001_tenant_identity.sql, then create hotel_private schema
-- if not already present, then ledger.sql and workflow.sql, then this file.
-- All adapters below are synthetic and rolled back. Never deploy them.
begin;
insert into auth.users(id) values ('71000000-0000-0000-0000-000000000001'),('71000000-0000-0000-0000-000000000002');
insert into public.hotel_companies(id,slug,name) values ('72000000-0000-0000-0000-000000000001','pi07-alpha','PI07 Alpha'),('72000000-0000-0000-0000-000000000002','pi07-beta','PI07 Beta');
insert into public.hotel_memberships(company_id,user_id) values
 ('72000000-0000-0000-0000-000000000001','71000000-0000-0000-0000-000000000001'),
 ('72000000-0000-0000-0000-000000000001','71000000-0000-0000-0000-000000000002');
create function hotel_private.pi07_master_allows(c uuid,l uuid,i uuid,b text) returns boolean language sql as $$
 select c='72000000-0000-0000-0000-000000000001' and l in ('73000000-0000-0000-0000-000000000001','73000000-0000-0000-0000-000000000002')
 and i='74000000-0000-0000-0000-000000000001' and b in ('','expired')
$$;
create function hotel_private.pi07_authorized(c uuid,a uuid,l uuid,d uuid,op text) returns boolean language sql as $$
 select c='72000000-0000-0000-0000-000000000001' and a in ('71000000-0000-0000-0000-000000000001','71000000-0000-0000-0000-000000000002')
 and (l='73000000-0000-0000-0000-000000000001' or (l='73000000-0000-0000-0000-000000000002' and a='71000000-0000-0000-0000-000000000002'))
$$;
create function hotel_private.pi07_issuable(c uuid,i uuid,b text) returns boolean language sql as $$ select b<>'expired' $$;
do $$
declare
 c uuid:='72000000-0000-0000-0000-000000000001'; a uuid:='71000000-0000-0000-0000-000000000001';
 b uuid:='71000000-0000-0000-0000-000000000002'; l uuid:='73000000-0000-0000-0000-000000000001';
 d uuid:='73000000-0000-0000-0000-000000000002'; i uuid:='74000000-0000-0000-0000-000000000001';
 k uuid:=gen_random_uuid(); e uuid; r uuid; t uuid; action_key uuid:=gen_random_uuid(); n bigint;
begin
 if has_function_privilege('authenticated','hotel_private.pi07_post(uuid,text,uuid,uuid,text,jsonb,uuid)','EXECUTE')
 or has_function_privilege('anon','hotel_private.pi07_transition(uuid,uuid,uuid,uuid,text,text)','EXECUTE')
 or has_table_privilege('authenticated','hotel_private.pi07_legs','SELECT,INSERT,UPDATE,DELETE') then
  raise exception 'direct_access'; end if;
 e:=hotel_private.pi07_post(c,'receipt',k,a,'receipt',jsonb_build_array(hotel_private.pi07_leg(l,i,'',10,0,0)));
 if e<>hotel_private.pi07_post(c,'receipt',k,a,'receipt',jsonb_build_array(hotel_private.pi07_leg(l,i,'',10,0,0))) then
 raise exception 'receipt replay mismatch'; end if;
 begin
 perform hotel_private.pi07_post(c,'receipt',k,a,'receipt',jsonb_build_array(hotel_private.pi07_leg(l,i,'',11,0,0)));
 raise exception 'changed retry accepted'; exception when unique_violation then null; end;
 begin
 perform hotel_private.pi07_post(c,'issue',gen_random_uuid(),a,'negative',jsonb_build_array(hotel_private.pi07_leg(l,i,'',-11,0,0)));
 raise exception 'negative allowed'; exception when check_violation then null; end;
 begin
 perform hotel_private.pi07_post(c,'receipt',gen_random_uuid(),a,'bad destination',jsonb_build_array(hotel_private.pi07_leg(l,i,'',-1,0,0),hotel_private.pi07_leg(gen_random_uuid(),i,'',1,0,0)));
 raise exception 'invalid destination accepted'; exception when insufficient_privilege then null; end;
 if (select on_hand from hotel_private.pi07_balances where company_id=c and location_id=l and item_id=i and lot_key='')<>10 then raise exception 'atomic rollback failed'; end if;
 begin
 perform hotel_private.pi07_submit(c,a,gen_random_uuid(),'transfer',l,d,i,'',null,2,'scope');
 raise exception 'foreign property accepted'; exception when insufficient_privilege then null; end;
 begin
 perform hotel_private.pi07_submit('72000000-0000-0000-0000-000000000002',a,gen_random_uuid(),'reserve',l,null,i,'',null,2,'scope');
 raise exception 'foreign company accepted'; exception when insufficient_privilege then null; end;
 r:=hotel_private.pi07_submit(c,a,gen_random_uuid(),'reserve',l,null,i,'',null,6,'reserve');
 begin
 perform hotel_private.pi07_transition(c,a,r,gen_random_uuid(),'approve','self');
 raise exception 'self approved'; exception when insufficient_privilege then null; end;
 perform hotel_private.pi07_transition(c,b,r,gen_random_uuid(),'approve','approved');
 perform hotel_private.pi07_transition(c,b,r,gen_random_uuid(),'post','reserved');
 begin
 perform hotel_private.pi07_post(c,'issue',gen_random_uuid(),a,'reserved stock',jsonb_build_array(hotel_private.pi07_leg(l,i,'',-5,0,0)));
 raise exception 'reserved stock issued'; exception when check_violation then null; end;
 perform hotel_private.pi07_transition(c,b,r,gen_random_uuid(),'release','cancel');
 t:=hotel_private.pi07_submit(c,b,gen_random_uuid(),'transfer',l,d,i,'',null,4,'transfer');
 -- synthetic adapter permits the source-only actor to approve transfers only after explicit scope is added.
 -- use a third distinct actor in the actual integration; here replace test adapter temporarily outside this block.
 if (select available from hotel_private.pi07_balances where company_id=c and location_id=l and item_id=i and lot_key='')<>10 then raise exception 'reservation release failed'; end if;
 begin
 update hotel_private.pi07_events set reason='rewrite' where id=e;
 raise exception 'ledger mutable'; exception when object_not_in_prerequisite_state then null; end;
 select count(*) into n from hotel_private.pi07_events where company_id=c;
 if n<>3 then raise exception 'unexpected posting count: %',n; end if;
end $$;
-- grant second hotel scope to both synthetic actors for transfer lifecycle tests only.
create or replace function hotel_private.pi07_authorized(c uuid,a uuid,l uuid,d uuid,op text) returns boolean language sql as $$
 select c='72000000-0000-0000-0000-000000000001' and a in ('71000000-0000-0000-0000-000000000001','71000000-0000-0000-0000-000000000002')
 and l in ('73000000-0000-0000-0000-000000000001','73000000-0000-0000-0000-000000000002')
$$;
do $$
declare
 c uuid:='72000000-0000-0000-0000-000000000001'; a uuid:='71000000-0000-0000-0000-000000000001';
 b uuid:='71000000-0000-0000-0000-000000000002'; l uuid:='73000000-0000-0000-0000-000000000001';
 d uuid:='73000000-0000-0000-0000-000000000002'; i uuid:='74000000-0000-0000-0000-000000000001';
 r uuid; k uuid:=gen_random_uuid(); count_req uuid;
begin
 select id into r from hotel_private.pi07_requests where company_id=c and kind='transfer';
 perform hotel_private.pi07_transition(c,a,r,gen_random_uuid(),'approve','approved');
 perform hotel_private.pi07_transition(c,b,r,k,'dispatch','sent');
 perform hotel_private.pi07_transition(c,b,r,k,'dispatch','sent');
 if not exists(select 1 from hotel_private.pi07_balances where company_id=c and location_id=l and item_id=i and lot_key='' and on_hand=6 and in_transit=4) then raise exception 'dispatch balance wrong'; end if;
 k:=gen_random_uuid();
 perform hotel_private.pi07_transition(c,a,r,k,'receive','received');
 perform hotel_private.pi07_transition(c,a,r,k,'receive','received');
 if not exists(select 1 from hotel_private.pi07_balances where company_id=c and location_id=d and item_id=i and lot_key='' and on_hand=4)
 or not exists(select 1 from hotel_private.pi07_balances where company_id=c and location_id=l and item_id=i and lot_key='' and on_hand=6 and in_transit=0)
 then raise exception 'receive balance wrong'; end if;
 count_req:=hotel_private.pi07_submit(c,a,gen_random_uuid(),'count',l,null,i,'',null,5,'count');
 perform hotel_private.pi07_transition(c,b,count_req,gen_random_uuid(),'approve','approved');
 perform hotel_private.pi07_post(c,'receipt',gen_random_uuid(),a,'new stock',jsonb_build_array(hotel_private.pi07_leg(l,i,'',1,0,0)));
 begin
 perform hotel_private.pi07_transition(c,b,count_req,gen_random_uuid(),'post','stale');
 raise exception 'stale count posted'; exception when check_violation then null; end;
 r:=hotel_private.pi07_submit(c,a,gen_random_uuid(),'reserve',l,null,i,'expired',null,1,'expired');
 perform hotel_private.pi07_transition(c,b,r,gen_random_uuid(),'approve','approved');
 begin
 perform hotel_private.pi07_transition(c,b,r,gen_random_uuid(),'post','expired');
 raise exception 'expired lot reserved'; exception when check_violation then null; end;
end $$;
rollback;

-- Disposable DB only after PI-05 migration and PI-07 ledger/workflow.
-- Fixtures below intentionally mock permission checks to test ledger invariants; no signed-session acceptance.
-- Requires service_role and actual PI-05 canonical tables. Run after master-adapter.sql; mock functions roll back.
begin;
insert into auth.users(id) values ('71000000-0000-0000-0000-000000000001'),('71000000-0000-0000-0000-000000000002');
insert into public.hotel_companies(id,slug,name) values ('72000000-0000-0000-0000-000000000001','pi07-alpha','PI07 Alpha'),('72000000-0000-0000-0000-000000000002','pi07-beta','PI07 Beta');
insert into public.hotel_memberships(company_id,user_id) values
 ('72000000-0000-0000-0000-000000000001','71000000-0000-0000-0000-000000000001'),
 ('72000000-0000-0000-0000-000000000001','71000000-0000-0000-0000-000000000002');
insert into hotel_private.stock_categories(company_id,id,code,name_ar,name_en) values
 ('72000000-0000-0000-0000-000000000001','75000000-0000-0000-0000-000000000001','QA','QA','QA');
insert into hotel_private.stock_units(company_id,id,code,name_ar,name_en,dimension) values
 ('72000000-0000-0000-0000-000000000001','76000000-0000-0000-0000-000000000001','EA','EA','EA','count');
insert into hotel_private.stock_items(company_id,id,sku,name_ar,name_en,category_id,base_unit_id,dimension,tracking) values
 ('72000000-0000-0000-0000-000000000001','74000000-0000-0000-0000-000000000001','QA','QA','QA','75000000-0000-0000-0000-000000000001','76000000-0000-0000-0000-000000000001','count','none');
insert into hotel_private.stock_item_units values
 ('72000000-0000-0000-0000-000000000001','74000000-0000-0000-0000-000000000001','76000000-0000-0000-0000-000000000001','count',1);
insert into hotel_private.stock_warehouses(company_id,id,code,name_ar,name_en,kind) values
 ('72000000-0000-0000-0000-000000000001','77000000-0000-0000-0000-000000000001','QA','QA','QA','central');
insert into hotel_private.stock_locations(company_id,id,warehouse_id,code,name_ar,name_en) values
 ('72000000-0000-0000-0000-000000000001','73000000-0000-0000-0000-000000000001','77000000-0000-0000-0000-000000000001','A','A','A'),
 ('72000000-0000-0000-0000-000000000001','73000000-0000-0000-0000-000000000002','77000000-0000-0000-0000-000000000001','B','B','B');
create or replace function hotel_private.pi07_master_allows(c uuid,loc uuid,it uuid,lot_key text) returns boolean language sql as $$
 select c='72000000-0000-0000-0000-000000000001' and loc in ('73000000-0000-0000-0000-000000000001','73000000-0000-0000-0000-000000000002')
 and it='74000000-0000-0000-0000-000000000001' and lot_key in ('','expired')
$$;
create or replace function hotel_private.pi07_can_act(c uuid,a uuid,l uuid,d uuid,op text) returns boolean language sql as $$
 select c='72000000-0000-0000-0000-000000000001' and a in ('71000000-0000-0000-0000-000000000001','71000000-0000-0000-0000-000000000002')
 and (l='73000000-0000-0000-0000-000000000001' or (l='73000000-0000-0000-0000-000000000002' and a='71000000-0000-0000-0000-000000000002'))
$$;
create or replace function hotel_private.pi07_issuable(c uuid,it uuid,lot_key text) returns boolean language sql as $$ select lot_key<>'expired' $$;
do $$
declare
 c uuid:='72000000-0000-0000-0000-000000000001'; a uuid:='71000000-0000-0000-0000-000000000001';
 b uuid:='71000000-0000-0000-0000-000000000002'; l uuid:='73000000-0000-0000-0000-000000000001';
 d uuid:='73000000-0000-0000-0000-000000000002'; i uuid:='74000000-0000-0000-0000-000000000001';
 k uuid:=gen_random_uuid(); e uuid; r uuid; t uuid; action_key uuid:=gen_random_uuid(); n bigint;
begin
 if has_function_privilege('authenticated','hotel_private.pi07_post(uuid,text,uuid,uuid,text,jsonb,uuid,uuid,uuid,numeric)','EXECUTE')
 or has_function_privilege('anon','hotel_private.pi07_transition(uuid,uuid,uuid,uuid,text,text,numeric)','EXECUTE')
 or has_table_privilege('authenticated','hotel_private.pi07_legs','SELECT,INSERT,UPDATE,DELETE') then
  raise exception 'direct_access'; end if;
 e:=hotel_private.pi07_post(c,'receipt',k,a,'receipt',jsonb_build_array(hotel_private.pi07_leg(l,i,'',10,0,0)),b);
 if e<>hotel_private.pi07_post(c,'receipt',k,a,'receipt',jsonb_build_array(hotel_private.pi07_leg(l,i,'',10,0,0)),b) then
 raise exception 'receipt replay mismatch'; end if;
 begin
 perform hotel_private.pi07_post(c,'receipt',k,a,'receipt',jsonb_build_array(hotel_private.pi07_leg(l,i,'',11,0,0)),b);
 raise exception 'changed retry accepted'; exception when unique_violation then null; end;
 begin
 perform hotel_private.pi07_post(c,'issue',gen_random_uuid(),a,'negative',jsonb_build_array(hotel_private.pi07_leg(l,i,'',-11,0,0)),b);
 raise exception 'negative allowed'; exception when check_violation then null; end;
 begin
 perform hotel_private.pi07_post(c,'receipt',gen_random_uuid(),a,'bad destination',jsonb_build_array(hotel_private.pi07_leg(l,i,'',-1,0,0),hotel_private.pi07_leg(gen_random_uuid(),i,'',1,0,0)),b);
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
 perform hotel_private.pi07_post(c,'issue',gen_random_uuid(),a,'reserved stock',jsonb_build_array(hotel_private.pi07_leg(l,i,'',-5,0,0)),b);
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
create or replace function hotel_private.pi07_can_act(c uuid,a uuid,l uuid,d uuid,op text) returns boolean language sql as $$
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
 perform hotel_private.pi07_transition(c,a,r,k,'receive','partial',2);
 perform hotel_private.pi07_transition(c,a,r,k,'receive','partial',2);
 if not exists(select 1 from hotel_private.pi07_balances where company_id=c and location_id=l and item_id=i and lot_key='' and in_transit=2)
 then raise exception 'partial receipt mismatch';end if;
 begin perform hotel_private.pi07_transition(c,a,r,gen_random_uuid(),'receive','excess',3);
 raise exception 'excess transit received';exception when check_violation then null;end;
 k:=gen_random_uuid();
 perform hotel_private.pi07_transition(c,a,r,k,'receive','received');
 perform hotel_private.pi07_transition(c,a,r,k,'receive','received');
 if not exists(select 1 from hotel_private.pi07_balances where company_id=c and location_id=d and item_id=i and lot_key='' and on_hand=4)
 or not exists(select 1 from hotel_private.pi07_balances where company_id=c and location_id=l and item_id=i and lot_key='' and on_hand=6 and in_transit=0)
 then raise exception 'receive balance wrong'; end if;
 count_req:=hotel_private.pi07_submit(c,a,gen_random_uuid(),'count',l,null,i,'',null,5,'count');
 perform hotel_private.pi07_transition(c,b,count_req,gen_random_uuid(),'approve','approved');
 perform hotel_private.pi07_post(c,'receipt',gen_random_uuid(),a,'new stock',jsonb_build_array(hotel_private.pi07_leg(l,i,'',1,0,0)),b);
 begin
 perform hotel_private.pi07_transition(c,b,count_req,gen_random_uuid(),'post','stale');
 raise exception 'stale count posted'; exception when check_violation then null; end;
 r:=hotel_private.pi07_submit(c,a,gen_random_uuid(),'reserve',l,null,i,'expired',null,1,'expired');
 perform hotel_private.pi07_transition(c,b,r,gen_random_uuid(),'approve','approved');
 begin
 perform hotel_private.pi07_transition(c,b,r,gen_random_uuid(),'post','expired');
 raise exception 'expired lot reserved'; exception when check_violation then null; end;
end $$;

do $$
declare c uuid:='72000000-0000-0000-0000-000000000001'; a uuid:='71000000-0000-0000-0000-000000000001';
 b uuid:='71000000-0000-0000-0000-000000000002'; l uuid:='73000000-0000-0000-0000-000000000001';
 i uuid:='74000000-0000-0000-0000-000000000001'; req uuid; evt uuid; rev uuid; k uuid:=gen_random_uuid(); before_qty numeric;
begin
 select available into before_qty from hotel_private.pi07_balances where company_id=c and location_id=l and item_id=i and lot_key='';
 req:=hotel_private.pi07_submit(c,a,gen_random_uuid(),'waste',l,null,i,'',null,1,'discard');
 perform hotel_private.pi07_transition(c,b,req,gen_random_uuid(),'approve','approved');
 perform hotel_private.pi07_transition(c,a,req,gen_random_uuid(),'post','discarded');
 select event_id into evt from hotel_private.pi07_actions where company_id=c and request_id=req and action='post';
 rev:=hotel_private.pi07_request_reversal(c,a,k,evt,'mistaken disposal');
 if rev<>hotel_private.pi07_request_reversal(c,a,k,evt,'mistaken disposal') then raise exception 'reversal retry mismatch';end if;
 perform hotel_private.pi07_transition(c,b,rev,gen_random_uuid(),'approve','approved');
 perform hotel_private.pi07_transition(c,a,rev,gen_random_uuid(),'post','reversed');
 if not exists(select 1 from hotel_private.pi07_balances where company_id=c and location_id=l and item_id=i and available=before_qty)
 then raise exception 'reversal did not restore stock';end if;
 if (select count(*) from hotel_private.pi07_events where company_id=c and reverses=evt)<>1 then raise exception 'reversal link missing';end if;
 req:=hotel_private.pi07_submit(c,a,gen_random_uuid(),'count',l,null,i,'',null,before_qty,'surprise','surprise');
 if not exists(select 1 from hotel_private.pi07_requests where id=req and count_mode='surprise') then raise exception 'count mode missing';end if;
end $$;

rollback;

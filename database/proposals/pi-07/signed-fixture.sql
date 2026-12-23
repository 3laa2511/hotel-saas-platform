-- Disposable database only; real PI-05 master and real PI-07 scope adapter.
insert into auth.users(id) values
 ('81000000-0000-4000-8000-000000000001'),('81000000-0000-4000-8000-000000000002');
insert into auth.sessions(id,user_id) values
 ('81000000-0000-4000-8000-000000000011','81000000-0000-4000-8000-000000000001');
insert into public.hotel_companies(id,slug,name) values
 ('82000000-0000-4000-8000-000000000001','pi07-race','Race'),
 ('82000000-0000-4000-8000-000000000002','pi07-other','Other');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
 ('83000000-0000-4000-8000-000000000001','82000000-0000-4000-8000-000000000001','H1','Hotel 1','SAR','Asia/Riyadh'),
 ('83000000-0000-4000-8000-000000000002','82000000-0000-4000-8000-000000000001','H2','Hotel 2','SAR','Asia/Riyadh'),
 ('83000000-0000-4000-8000-000000000003','82000000-0000-4000-8000-000000000002','H3','Hotel 3','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values
 ('82000000-0000-4000-8000-000000000001','81000000-0000-4000-8000-000000000001'),
 ('82000000-0000-4000-8000-000000000001','81000000-0000-4000-8000-000000000002');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values
 ('82000000-0000-4000-8000-000000000001','83000000-0000-4000-8000-000000000001','81000000-0000-4000-8000-000000000001','inventoryManager'),
 ('82000000-0000-4000-8000-000000000001','83000000-0000-4000-8000-000000000001','81000000-0000-4000-8000-000000000002','propertyManager');
insert into hotel_private.stock_categories(company_id,id,code,name_ar,name_en) values
 ('82000000-0000-4000-8000-000000000001','84000000-0000-4000-8000-000000000001','QA','QA','QA');
insert into hotel_private.stock_units(company_id,id,code,name_ar,name_en,dimension) values
 ('82000000-0000-4000-8000-000000000001','85000000-0000-4000-8000-000000000001','EA','EA','EA','count');
insert into hotel_private.stock_items(company_id,id,sku,name_ar,name_en,category_id,base_unit_id,dimension,tracking) values
 ('82000000-0000-4000-8000-000000000001','86000000-0000-4000-8000-000000000001','QA','QA','QA','84000000-0000-4000-8000-000000000001','85000000-0000-4000-8000-000000000001','count','none');
insert into hotel_private.stock_item_units values
 ('82000000-0000-4000-8000-000000000001','86000000-0000-4000-8000-000000000001','85000000-0000-4000-8000-000000000001','count',1);
insert into hotel_private.stock_warehouses(company_id,id,property_id,code,name_ar,name_en,kind) values
 ('82000000-0000-4000-8000-000000000001','87000000-0000-4000-8000-000000000001','83000000-0000-4000-8000-000000000001','H1','H1','H1','property'),
 ('82000000-0000-4000-8000-000000000001','87000000-0000-4000-8000-000000000002','83000000-0000-4000-8000-000000000002','H2','H2','H2','property');
insert into hotel_private.stock_locations(company_id,id,warehouse_id,code,name_ar,name_en) values
 ('82000000-0000-4000-8000-000000000001','88000000-0000-4000-8000-000000000001','87000000-0000-4000-8000-000000000001','A','A','A'),
 ('82000000-0000-4000-8000-000000000001','88000000-0000-4000-8000-000000000002','87000000-0000-4000-8000-000000000002','B','B','B');
select hotel_private.pi07_post('82000000-0000-4000-8000-000000000001','receipt','89000000-0000-4000-8000-000000000001',
 '81000000-0000-4000-8000-000000000001','seed',jsonb_build_array(hotel_private.pi07_leg('88000000-0000-4000-8000-000000000001','86000000-0000-4000-8000-000000000001','',10,0,0)),
 '81000000-0000-4000-8000-000000000002');
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','81000000-0000-4000-8000-000000000001',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"81000000-0000-4000-8000-000000000011"}',true);
do $$
declare c uuid:='82000000-0000-4000-8000-000000000001'; p uuid:='83000000-0000-4000-8000-000000000001'; d jsonb;
begin
 d:=public.hotel_pi07_read(c,p,'balances','',0);
 if jsonb_array_length(d->'items')<>1 or d#>>'{items,0,available}' is null then raise exception 'signed report wrong';end if;
 if jsonb_array_length(public.hotel_pi07_read(c,p,'locations','',0)->'items')<>1 then raise exception 'sibling location leaked';end if;
 begin perform public.hotel_pi07_read(c,'83000000-0000-4000-8000-000000000002','balances','',0);
 raise exception 'sibling scope granted'; exception when insufficient_privilege then null;end;
 begin perform public.hotel_pi07_read('82000000-0000-4000-8000-000000000002','83000000-0000-4000-8000-000000000003','balances','',0);
 raise exception 'cross company granted'; exception when insufficient_privilege then null;end;
end $$;
rollback;

-- PI-05 isolated test. Never run against hosted data.
begin;
insert into auth.users(id,email,email_confirmed_at) values
('f0500000-0000-0000-0000-000000000051','pi05-owner@example.test',now()),
('f0500000-0000-0000-0000-000000000052','pi05-operator@example.test',now());
insert into auth.sessions(id,user_id) values
('f0530000-0000-0000-0000-000000000051','f0500000-0000-0000-0000-000000000051'),
('f0530000-0000-0000-0000-000000000052','f0500000-0000-0000-0000-000000000052');
insert into public.hotel_companies(id,slug,name) values
('f0510000-0000-0000-0000-000000000051','pi-stock-a','A'),('f0510000-0000-0000-0000-000000000052','pi-stock-b','B');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('f0520000-0000-0000-0000-000000000051','f0510000-0000-0000-0000-000000000051','A1','A1','SAR','Asia/Riyadh'),
('f0520000-0000-0000-0000-000000000052','f0510000-0000-0000-0000-000000000051','A2','A2','SAR','Asia/Riyadh'),
('f0520000-0000-0000-0000-000000000053','f0510000-0000-0000-0000-000000000052','B1','B1','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id) values
('f0510000-0000-0000-0000-000000000051','f0500000-0000-0000-0000-000000000051'),
('f0510000-0000-0000-0000-000000000051','f0500000-0000-0000-0000-000000000052');
insert into public.hotel_company_grants(company_id,user_id,role) values
('f0510000-0000-0000-0000-000000000051','f0500000-0000-0000-0000-000000000051','companyOwner');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values
('f0510000-0000-0000-0000-000000000051','f0520000-0000-0000-0000-000000000051','f0500000-0000-0000-0000-000000000052','inventoryManager');
set local role authenticated;
select set_config('request.jwt.claim.sub','f0500000-0000-0000-0000-000000000051',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"f0530000-0000-0000-0000-000000000051"}',true);
do $$
declare c uuid:='f0510000-0000-0000-0000-000000000051';p uuid:='f0520000-0000-0000-0000-000000000051';cat uuid:=gen_random_uuid();u uuid:=gen_random_uuid();i uuid:=gen_random_uuid();w uuid:=gen_random_uuid();l uuid:=gen_random_uuid();d jsonb:='{"code":"linen","name_ar":"مفروشات","name_en":"Linen"}';
begin
 if has_table_privilege('authenticated','hotel_private.stock_items','insert') or has_table_privilege('authenticated','hotel_private.stock_items','update') or has_function_privilege('anon','public.hotel_stock_master_read(uuid,uuid,text,text,int)','execute') then raise exception 'unexpected grant';end if;
 if public.hotel_stock_master_write(c,p,'category',cat,d)<>cat or public.hotel_stock_master_write(c,p,'category',cat,d)<>cat then raise exception 'retry';end if;
 begin perform public.hotel_stock_master_write(c,p,'category',cat,d||'{"name_en":"Changed"}');raise exception 'replay';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_stock_master_write(c,p,'category',gen_random_uuid(),d||'{"code":"LINEN"}');raise exception 'duplicate';exception when unique_violation then null;end;
 perform public.hotel_stock_master_write(c,p,'unit',u,'{"code":"PIECE","name_ar":"قطعة","name_en":"Piece","dimension":"count"}');
 perform public.hotel_stock_master_write(c,p,'item',i,jsonb_build_object('sku','L-1','barcode','1234','name_ar','ملاءة','name_en','Sheet','category_id',cat,'base_unit_id',u,'tracking','none'));
 perform public.hotel_stock_master_write(c,p,'warehouse',w,'{"code":"CENTRAL","name_ar":"مركزي","name_en":"Central","kind":"central"}');
 perform public.hotel_stock_master_write(c,p,'location',l,jsonb_build_object('code','SHELF','name_ar','رف','name_en','Shelf','warehouse_id',w));
 perform public.hotel_stock_master_write(c,p,'policy',gen_random_uuid(),jsonb_build_object('item_id',i,'location_id',l,'minimum','2','reorder_point','4','maximum','10','version',0));
 begin perform public.hotel_stock_master_read(c,p,'reorder','',0);raise exception 'fabricated reorder';exception when feature_not_supported then null;end;
 begin perform public.hotel_stock_master_read(c,p,'balance','',0);raise exception 'fabricated balance';exception when feature_not_supported then null;end;
 begin perform public.hotel_stock_master_write(c,p,'balance',gen_random_uuid(),'{"available":100}');raise exception 'balance write';exception when invalid_parameter_value then null;end;
 begin perform public.hotel_stock_master_write(c,p,'lot',gen_random_uuid(),jsonb_build_object('item_id',i,'code','LOT'));raise exception 'untracked lot';exception when invalid_parameter_value then null;end;
end $$;
select set_config('request.jwt.claim.sub','f0500000-0000-0000-0000-000000000052',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"f0530000-0000-0000-0000-000000000052"}',true);
do $$ declare c uuid:='f0510000-0000-0000-0000-000000000051';p uuid:='f0520000-0000-0000-0000-000000000051';
begin
 if jsonb_array_length(public.hotel_stock_master_read(c,p,'warehouse','',0)->'items')<>0 then raise exception 'central leak';end if;
 if jsonb_array_length(public.hotel_stock_master_read(c,p,'item','',0)->'items')<>1 then raise exception 'catalogue inaccessible';end if;
 begin perform public.hotel_stock_master_read(c,'f0520000-0000-0000-0000-000000000052','item','',0);raise exception 'sibling scope';exception when insufficient_privilege then null;end;
 begin perform public.hotel_stock_master_read('f0510000-0000-0000-0000-000000000052','f0520000-0000-0000-0000-000000000053','item','',0);raise exception 'tenant scope';exception when insufficient_privilege then null;end;
 begin perform public.hotel_stock_master_write(c,p,'category',gen_random_uuid(),'{"code":"X","name_ar":"س","name_en":"X"}');raise exception 'operator changed catalogue';exception when insufficient_privilege then null;end;
end $$;
reset role;
do $$
declare c uuid:='f0510000-0000-0000-0000-000000000051';p uuid:='f0520000-0000-0000-0000-000000000051';
 i uuid; l uuid; u uuid; a uuid:='f0500000-0000-0000-0000-000000000052';
begin
 select id,base_unit_id into strict i,u from hotel_private.stock_items where company_id=c and sku='L-1';
 select id into strict l from hotel_private.stock_locations where company_id=c and code='SHELF';
 if hotel_private.stock_resolve_unit(c,i,u) is distinct from 1::numeric then raise exception 'base conversion';end if;
 if hotel_private.pi07_master_allows(c,l,i,'') is distinct from true
 or hotel_private.pi07_master_allows(c,l,i,'UNREGISTERED') is distinct from false
 or hotel_private.pi07_issuable(c,i,'') is distinct from true then raise exception 'master adapter';end if;
 if hotel_private.pi07_authorized(c,a,l,null,'submit') is distinct from false then raise exception 'central access';end if;
 if has_function_privilege('authenticated','hotel_private.pi07_authorized(uuid,uuid,uuid,uuid,text)','execute') then raise exception 'private adapter grant';end if;
 begin perform hotel_private.pi06_validate_destination(c,p,i,l,null,null);raise exception 'central receipt';exception when insufficient_privilege then null;end;
end $$;
rollback;

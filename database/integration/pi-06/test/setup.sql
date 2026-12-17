\set ON_ERROR_STOP on
-- Run only on a NEW disposable database named pi06_ci; never on hotel staging.
do $$begin
 if current_database()<>'pi06_ci' or to_regnamespace('hotel_private') is not null then
  raise exception 'disposable database required';
 end if;
end$$;
create role anon nologin;
create role authenticated nologin;
create schema auth;
create schema hotel_private;
create schema pi06_test;
create function pi06_test.id(n integer) returns uuid language sql immutable as $$
 select ('10000000-0000-4000-8000-'||lpad(n::text,12,'0'))::uuid
$$;
create function auth.uid() returns uuid language sql stable as $$
 select nullif(current_setting('pi06.actor',true),'')::uuid
$$;
create table public.hotel_properties(company_id uuid,id uuid,primary key(company_id,id));
create table public.hotel_memberships(company_id uuid,user_id uuid,primary key(company_id,user_id));
insert into public.hotel_properties values (pi06_test.id(1),pi06_test.id(2)),(pi06_test.id(1),pi06_test.id(3)),(pi06_test.id(4),pi06_test.id(5));
insert into public.hotel_memberships values (pi06_test.id(1),pi06_test.id(6)),(pi06_test.id(1),pi06_test.id(7)),(pi06_test.id(4),pi06_test.id(8));
create table pi06_test.grants(company_id uuid,property_id uuid,actor uuid,active boolean default true,primary key(company_id,property_id,actor));
insert into pi06_test.grants values(pi06_test.id(1),pi06_test.id(2),pi06_test.id(6),true),
 (pi06_test.id(1),pi06_test.id(2),pi06_test.id(7),true),(pi06_test.id(4),pi06_test.id(5),pi06_test.id(8),true);
create function hotel_private.current_session_exists() returns boolean language sql stable as $$
 select auth.uid() is not null and coalesce(current_setting('pi06.session',true),'yes')='yes'
$$;
create function hotel_private.supplier_operator(c uuid,p uuid) returns boolean language sql stable as $$
 select exists(select 1 from pi06_test.grants where company_id=c and property_id=p and actor=auth.uid() and active)
$$;
create table pi06_test.orders(c uuid,p uuid,po uuid,receivable boolean,primary key(c,p,po));
create table pi06_test.lines(c uuid,p uuid,po uuid,line uuid,item uuid,unit_id uuid,ordered numeric(18,3),primary key(c,p,po,line),
 foreign key(c,p,po) references pi06_test.orders);
insert into pi06_test.orders values(pi06_test.id(1),pi06_test.id(2),pi06_test.id(10),true);
insert into pi06_test.lines
 select pi06_test.id(1),pi06_test.id(2),pi06_test.id(10),pi06_test.id(n),pi06_test.id(30+n),pi06_test.id(90),10
 from generate_series(11,15) n;
create function hotel_private.pi06_lock_order_line(c uuid,p uuid,po uuid,line uuid) returns jsonb
language plpgsql set search_path='' as $$
declare allowed boolean; result jsonb;
begin
 select o.receivable into allowed from pi06_test.orders o where (o.c,o.p,o.po)=($1,$2,$3) for update;
 if not found then return null;end if;
 select jsonb_build_object('itemId',l.item,'unitId',l.unit_id,'authorized',l.ordered::text,'receivable',allowed)
 into result from pi06_test.lines l where (l.c,l.p,l.po,l.line)=($1,$2,$3,$4) for update;
 return result;
end$$;
create function hotel_private.pi06_validate_destination(c uuid,p uuid,item uuid,location uuid,batch text,expiry date) returns void
language plpgsql set search_path='' as $$
begin
 if (c,p)<>(pi06_test.id(1),pi06_test.id(2)) or location not in(pi06_test.id(50),pi06_test.id(99))
 then raise exception 'wrong destination' using errcode='42501';end if;
end$$;
create table pi06_test.movements(event uuid primary key,item uuid not null,location uuid not null,delta numeric not null);
create table pi06_test.balances(item uuid,location uuid,qty numeric not null check(qty>=0),primary key(item,location));
create function hotel_private.pi06_post_stock(c uuid,p uuid,event uuid,item uuid,unit_id uuid,location uuid,delta numeric,batch text,expiry date) returns void
language plpgsql set search_path='' as $$
begin
 if location=pi06_test.id(99) then raise exception 'injected ledger failure' using errcode='23514';end if;
 insert into pi06_test.movements values(event,item,location,delta);
 insert into pi06_test.balances values(item,location,greatest(0,delta))
 on conflict on constraint balances_pkey do update set qty=pi06_test.balances.qty+delta;
 if delta<0 and not exists(select 1 from pi06_test.movements m where m.item=$4 and m.location=$6 and m.delta>0)
 then raise exception 'negative stock' using errcode='23514';end if;
end$$;
revoke all on schema hotel_private from public;
grant usage on schema hotel_private to authenticated;
revoke all on all functions in schema hotel_private from public,anon,authenticated;
grant usage on schema pi06_test to authenticated;
\ir ../receipt.sql
create function pi06_test.line(n integer,a text,r text,loc integer default 50) returns jsonb
language sql immutable as $$
 select jsonb_build_object('lineId',pi06_test.id(n),'locationId',pi06_test.id(loc),'accepted',a,'rejected',r,'reason','inspection','batch',null,'expiry',null)
$$;
create function pi06_test.receive(req integer,lines jsonb) returns jsonb language sql as $$
 select public.hotel_pi06_write(pi06_test.id(1),pi06_test.id(2),pi06_test.id(req),
 jsonb_build_object('action','receive','orderId',pi06_test.id(10),'lines',lines))
$$;
create function pi06_test.report(n integer) returns jsonb language sql as $$
 select public.hotel_pi06_report(pi06_test.id(1),pi06_test.id(2),pi06_test.id(10),pi06_test.id(n),0)
$$;
create function pi06_test.return_goods(req integer,n integer,source uuid,kind text,qty text) returns jsonb language sql as $$
 select public.hotel_pi06_write(pi06_test.id(1),pi06_test.id(2),pi06_test.id(req),
 jsonb_build_object('action','return','orderId',pi06_test.id(10),'lineId',pi06_test.id(n),'sourceId',source,'kind',kind,'quantity',qty,'reason','return inspection'))
$$;

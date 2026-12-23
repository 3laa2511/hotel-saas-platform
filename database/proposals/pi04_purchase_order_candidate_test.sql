-- Run only after candidate installation in disposable PostgreSQL. Not executed yet.
begin;
do $$
declare x record;
begin
  select * into x from hotel_private.pi04_line_price(2500000,101,1000,1500);
  if x.gross_minor<>253 or x.discount_minor<>25 or x.net_minor<>228
    or x.tax_minor<>34 or x.total_minor<>262 then
    raise exception 'fractional quantity pricing mismatch'; end if;
  select * into x from hotel_private.pi04_line_price(1000000,9007199254740993,0,0);
  if x.total_minor<>9007199254740993 then raise exception 'precision loss'; end if;
  begin
    perform hotel_private.pi04_line_price(2000000,9223372036854775807,0,0);
    raise exception 'overflow accepted';
  exception when numeric_value_out_of_range then null;
  end;
  if has_table_privilege('authenticated','hotel_private.pi04_orders','INSERT')
    or has_table_privilege('anon','hotel_private.pi04_orders','SELECT')
    or has_function_privilege('authenticated','hotel_private.pi04_line_price(bigint,bigint,integer,integer)','EXECUTE')
  then raise exception 'unexpected private object grant'; end if;
end $$;
rollback;

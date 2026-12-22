-- Live account registry, append-only movements and internal transfer invariants.
begin;
insert into auth.users(id) values ('00000000-0000-0000-0000-000000000981');
update auth.users set email_confirmed_at=clock_timestamp() where id='00000000-0000-0000-0000-000000000981';
insert into auth.sessions(id,user_id) values ('30000000-0000-0000-0000-000000000981','00000000-0000-0000-0000-000000000981');
insert into public.hotel_companies(id,slug,name)
values ('10000000-0000-0000-0000-000000000981','finance-ledger-test','Finance Ledger Test');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone)
values
 ('20000000-0000-0000-0000-000000000981','10000000-0000-0000-0000-000000000981','FIN1','Finance Hotel','SAR','Asia/Riyadh'),
 ('20000000-0000-0000-0000-000000000982','10000000-0000-0000-0000-000000000981','FIN2','Restricted Hotel','SAR','Asia/Riyadh');
insert into hotel_private.login_branches(sid,actor,company_id,property_id)
values ('30000000-0000-0000-0000-000000000981','00000000-0000-0000-0000-000000000981','10000000-0000-0000-0000-000000000981','20000000-0000-0000-0000-000000000981');
insert into public.hotel_memberships(company_id,user_id)
values ('10000000-0000-0000-0000-000000000981','00000000-0000-0000-0000-000000000981');
insert into public.hotel_property_grants(company_id,property_id,user_id,role)
values ('10000000-0000-0000-0000-000000000981','20000000-0000-0000-0000-000000000981','00000000-0000-0000-0000-000000000981','propertyManager');

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000981',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000981"}',true);

do $$
declare
 c uuid:='10000000-0000-0000-0000-000000000981';
 p uuid:='20000000-0000-0000-0000-000000000981';
 p_other uuid:='20000000-0000-0000-0000-000000000982';
 cash_id uuid:='40000000-0000-0000-0000-000000000981';
 bank_id uuid:='40000000-0000-0000-0000-000000000982';
 petty_id uuid:='40000000-0000-0000-0000-000000000983';
 cmd jsonb;
 snapshot jsonb;
 report jsonb;
 cash_balance bigint;
 bank_balance bigint;
 petty_balance bigint;
begin
 perform public.hotel_finance_control(c,p,jsonb_build_object(
  'op','createAccount','requestId',cash_id,'code','CASH-SAFE','name','Main Cash Safe',
  'accountType','cash_safe','openingMinor',100000));
 perform public.hotel_finance_control(c,p,jsonb_build_object(
  'op','createAccount','requestId',bank_id,'code','BANK-01','name','Operating Bank',
  'accountType','bank','openingMinor',0));
 perform public.hotel_finance_control(c,p,jsonb_build_object(
  'op','createAccount','requestId',petty_id,'code','PETTY-01','name','Maintenance Petty Cash',
  'accountType','petty_cash','openingMinor',0));

 perform public.hotel_finance_control(c,p,jsonb_build_object(
  'op','setRoute','requestId','41000000-0000-0000-0000-000000000981',
  'method','cash','accountId',cash_id));
 perform public.hotel_finance_control(c,p,jsonb_build_object(
  'op','setRoute','requestId','41000000-0000-0000-0000-000000000982',
  'method','bankTransfer','accountId',bank_id));

 cmd:=jsonb_build_object('op','transfer','requestId','42000000-0000-0000-0000-000000000981',
  'fromAccountId',cash_id,'toAccountId',bank_id,'amountMinor',20000,'feeMinor',0,'reference','TR-001');
 perform public.hotel_finance_control(c,p,cmd);
 -- Exact replay is idempotent and must not create another pair of movements.
 perform public.hotel_finance_control(c,p,cmd);

 perform public.hotel_finance_control(c,p,jsonb_build_object(
  'op','transfer','requestId','42000000-0000-0000-0000-000000000982',
  'fromAccountId',cash_id,'toAccountId',petty_id,'amountMinor',10000,'feeMinor',0,'reference','TR-002'));

 perform public.hotel_finance_control(c,p,jsonb_build_object(
  'op','transfer','requestId','42000000-0000-0000-0000-000000000983',
  'fromAccountId',bank_id,'toAccountId',cash_id,'amountMinor',5000,'feeMinor',100,'reference','TR-003'));

 begin
  perform public.hotel_finance_control(c,p,jsonb_build_object(
   'op','transfer','requestId','42000000-0000-0000-0000-000000000984',
   'fromAccountId',cash_id,'toAccountId',bank_id,'amountMinor',80000,'feeMinor',0,'reference','TR-004'));
  raise exception 'overdraft transfer unexpectedly succeeded';
 exception when invalid_parameter_value then null;
 end;

 snapshot:=public.hotel_finance_control(c,p,jsonb_build_object('op','accountsRead'));
 select (a->>'balanceMinor')::bigint into cash_balance
 from jsonb_array_elements(snapshot->'accounts') a where a->>'id'=cash_id::text;
 select (a->>'balanceMinor')::bigint into bank_balance
 from jsonb_array_elements(snapshot->'accounts') a where a->>'id'=bank_id::text;
 select (a->>'balanceMinor')::bigint into petty_balance
 from jsonb_array_elements(snapshot->'accounts') a where a->>'id'=petty_id::text;
 if cash_balance<>75000 or bank_balance<>14900 or petty_balance<>10000 then
  raise exception 'incorrect account balances: cash %, bank %, petty %',cash_balance,bank_balance,petty_balance;
 end if;
 if jsonb_array_length(snapshot->'transfers')<>3 then raise exception 'transfer replay duplicated a transfer'; end if;

 cmd:=jsonb_build_object('op','fundExpense','requestId','45000000-0000-0000-0000-000000000981',
  'accountId',petty_id,'category','maintenance','description','Emergency repair supplies',
  'payee','Maintenance supplier','amountMinor',2000,'reference','PC-001');
 perform public.hotel_finance_control(c,p,cmd);
 -- Replaying the same voucher is safe and does not spend twice.
 perform public.hotel_finance_control(c,p,cmd);
 begin
  perform public.hotel_finance_control(c,p,jsonb_build_object(
   'op','fundExpense','requestId','45000000-0000-0000-0000-000000000982',
   'accountId',petty_id,'category','maintenance','description','Over-limit expense',
   'payee','Supplier','amountMinor',9000,'reference','PC-002'));
  raise exception 'petty cash overdraft unexpectedly succeeded';
 exception when invalid_parameter_value then null;
 end;
 snapshot:=public.hotel_finance_control(c,p,jsonb_build_object('op','accountsRead'));
 select (a->>'balanceMinor')::bigint into petty_balance
 from jsonb_array_elements(snapshot->'accounts') a where a->>'id'=petty_id::text;
 if petty_balance<>8000 or jsonb_array_length(snapshot->'fundExpenses')<>1 then
  raise exception 'petty cash expense or idempotent replay failed: balance %, vouchers %',petty_balance,jsonb_array_length(snapshot->'fundExpenses');
 end if;
 perform public.hotel_finance_control(c,p,jsonb_build_object(
  'op','voidFundExpense','requestId','45000000-0000-0000-0000-000000000983',
  'expenseId','45000000-0000-0000-0000-000000000981','reason','Recorded against wrong fund'));
 snapshot:=public.hotel_finance_control(c,p,jsonb_build_object('op','accountsRead'));
 select (a->>'balanceMinor')::bigint into petty_balance
 from jsonb_array_elements(snapshot->'accounts') a where a->>'id'=petty_id::text;
 if petty_balance<>10000 or snapshot->'fundExpenses'->0->>'voidReason' is null then
  raise exception 'petty cash reversal did not restore the fund balance';
 end if;

 begin
  perform public.hotel_finance_control(c,p_other,jsonb_build_object('op','accountsRead'));
  raise exception 'cross-property finance read unexpectedly succeeded';
 exception when insufficient_privilege then null;
 end;
end $$;

-- A future paid expense uses the configured bank route automatically.
reset role;
insert into hotel_private.operating_expenses(id,company_id,property_id,actor,category,description,payee,amount_minor,currency,method,reference)
values('43000000-0000-0000-0000-000000000981','10000000-0000-0000-0000-000000000981',
 '20000000-0000-0000-0000-000000000981','00000000-0000-0000-0000-000000000981',
 'electricity','Electricity bill','Utility company',500,'SAR','bankTransfer','EXP-001');

do $$ begin
 begin
  insert into hotel_private.operating_expenses(id,company_id,property_id,actor,category,description,payee,amount_minor,currency,method,reference)
  values('43000000-0000-0000-0000-000000000982','10000000-0000-0000-0000-000000000981',
   '20000000-0000-0000-0000-000000000981','00000000-0000-0000-0000-000000000981',
   'electricity','Expense above available bank funds','Utility company',20000,'SAR','bankTransfer','EXP-OVER');
  raise exception 'overdrawn operating expense unexpectedly succeeded';
 exception when invalid_parameter_value then null;
 end;
end $$;

-- A void appends the exact opposite movement and preserves the expense source.
insert into hotel_private.operating_expense_voids(id,expense_id,actor,reason)
values('44000000-0000-0000-0000-000000000981','43000000-0000-0000-0000-000000000981',
 '00000000-0000-0000-0000-000000000981','Duplicate fixture entry');

set local role authenticated;
do $$
declare
 c uuid:='10000000-0000-0000-0000-000000000981';
 p uuid:='20000000-0000-0000-0000-000000000981';
 bank_id uuid:='40000000-0000-0000-0000-000000000982';
 snapshot jsonb;
 report jsonb;
 bank_balance bigint;
begin
 snapshot:=public.hotel_finance_control(c,p,jsonb_build_object('op','accountsRead'));
 select (a->>'balanceMinor')::bigint into bank_balance
 from jsonb_array_elements(snapshot->'accounts') a where a->>'id'=bank_id::text;
 if bank_balance<>14900 then raise exception 'voided expense was not reversed in account ledger: %',bank_balance; end if;

 report:=public.hotel_operational_finance_report(c,p,jsonb_build_object(
  'op','report','fromDate',(now() at time zone 'Asia/Riyadh')::date::text,
  'toDate',(now() at time zone 'Asia/Riyadh')::date::text));
 if (report->'totals'->>'expensesMinor')::bigint<>100
    or (report->'totals'->>'receiptsMinor')::bigint<>0 then
  raise exception 'transfer principal/fee was misclassified in P&L: %',report->'totals';
 end if;
end $$;

reset role;
do $$
begin
 if (select count(*) from hotel_private.finance_account_movements
      where company_id='10000000-0000-0000-0000-000000000981'
        and source_kind='transfer' and movement_kind in ('transfer_in','transfer_out'))<>6 then
  raise exception 'transfer movement pairs missing or duplicated';
 end if;
 if (select count(*) from hotel_private.finance_account_movements
      where company_id='10000000-0000-0000-0000-000000000981'
        and movement_kind='transfer_fee')<>1 then
  raise exception 'bank transfer fee entry missing or duplicated';
 end if;
 if (select count(*) from hotel_private.operating_expenses
      where id='43000000-0000-0000-0000-000000000981')<>1 then
  raise exception 'source expense should remain immutable';
 end if;
end $$;
rollback;

begin;
insert into auth.users(id) values
 ('00000000-0000-0000-0000-000000000991'),
 ('00000000-0000-0000-0000-000000000992'),
 ('00000000-0000-0000-0000-000000000993');
update auth.users set email_confirmed_at=clock_timestamp() where id in (
 '00000000-0000-0000-0000-000000000991','00000000-0000-0000-0000-000000000992','00000000-0000-0000-0000-000000000993');
insert into auth.sessions(id,user_id) values
 ('30000000-0000-0000-0000-000000000991','00000000-0000-0000-0000-000000000991'),
 ('30000000-0000-0000-0000-000000000992','00000000-0000-0000-0000-000000000992');
insert into public.hotel_companies(id,slug,name)
values ('10000000-0000-0000-0000-000000000991','payroll-test','Payroll Test Company');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone)
values ('20000000-0000-0000-0000-000000000991','10000000-0000-0000-0000-000000000991','PAY1','Payroll Test Hotel','SAR','Asia/Riyadh');
insert into hotel_private.login_branches(sid,actor,company_id,property_id) values
 ('30000000-0000-0000-0000-000000000991','00000000-0000-0000-0000-000000000991','10000000-0000-0000-0000-000000000991','20000000-0000-0000-0000-000000000991'),
 ('30000000-0000-0000-0000-000000000992','00000000-0000-0000-0000-000000000992','10000000-0000-0000-0000-000000000991','20000000-0000-0000-0000-000000000991');
insert into public.hotel_memberships(company_id,user_id) values
 ('10000000-0000-0000-0000-000000000991','00000000-0000-0000-0000-000000000991'),
 ('10000000-0000-0000-0000-000000000991','00000000-0000-0000-0000-000000000992'),
 ('10000000-0000-0000-0000-000000000991','00000000-0000-0000-0000-000000000993');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values
 ('10000000-0000-0000-0000-000000000991','20000000-0000-0000-0000-000000000991','00000000-0000-0000-0000-000000000991','propertyManager'),
 ('10000000-0000-0000-0000-000000000991','20000000-0000-0000-0000-000000000991','00000000-0000-0000-0000-000000000992','propertyManager'),
 ('10000000-0000-0000-0000-000000000991','20000000-0000-0000-0000-000000000991','00000000-0000-0000-0000-000000000993','propertyManager');
insert into public.hotel_company_grants(company_id,user_id,role)
values ('10000000-0000-0000-0000-000000000991','00000000-0000-0000-0000-000000000992','financeDirector');

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000992',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000992"}',true);

do $$
declare
 c uuid:='10000000-0000-0000-0000-000000000991';
 p uuid:='20000000-0000-0000-0000-000000000991';
 bank_id uuid:='40000000-0000-0000-0000-000000000991';
 petty_id uuid:='40000000-0000-0000-0000-000000000992';
 result jsonb;
begin
 result:=public.hotel_finance_control(c,p,jsonb_build_object(
  'op','createAccount','requestId',bank_id,'code','PAYROLL-BANK',
  'name','Payroll Bank','accountType','bank','openingMinor',20000));
 if result->>'ok'<>'true' then raise exception 'payroll test bank account creation failed'; end if;
 result:=public.hotel_finance_control(c,p,jsonb_build_object(
  'op','createAccount','requestId',petty_id,'code','PAYROLL-PETTY',
  'name','Payroll Petty Cash','accountType','petty_cash','openingMinor',1000));
 if result->>'ok'<>'true' then raise exception 'payroll test petty cash account creation failed'; end if;
end $$;

-- Run is created by the property manager and may not be approved by the same user.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000991',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000991"}',true);

do $$
declare
 c uuid:='10000000-0000-0000-0000-000000000991';
 p uuid:='20000000-0000-0000-0000-000000000991';
 run_id uuid:='41000000-0000-0000-0000-000000000991';
 employee uuid:='00000000-0000-0000-0000-000000000993';
 cmd jsonb;
 period_start date:=date_trunc('month',now() at time zone 'Asia/Riyadh')::date;
 period_end date:=(date_trunc('month',now() at time zone 'Asia/Riyadh')+interval '1 month -1 day')::date;
 result jsonb;
begin
 cmd:=jsonb_build_object('op','createPayrollRun','requestId',run_id,'periodStart',period_start,'periodEnd',period_end);
 perform public.hotel_payroll_control(c,p,cmd);
 perform public.hotel_payroll_control(c,p,cmd);

 cmd:=jsonb_build_object('op','setPayrollLine','requestId','42000000-0000-0000-0000-000000000991',
  'runId',run_id,'employeeId',employee,'baseMinor',10000,'allowancesMinor',1000,
  'overtimeMinor',500,'incentivesMinor',0,'deductionsMinor',200,
  'advanceRecoveryMinor',300,'employerContributionsMinor',500);
 perform public.hotel_payroll_control(c,p,cmd);
 perform public.hotel_payroll_control(c,p,cmd);

 result:=public.hotel_payroll_control(c,p,jsonb_build_object('op','payrollRead','runId',run_id));
 if jsonb_array_length(result->'lines')<>1 then raise exception 'idempotent payroll line duplicated'; end if;

 begin
  perform public.hotel_payroll_control(c,p,jsonb_build_object(
   'op','approvePayrollRun','requestId','43000000-0000-0000-0000-000000000991',
   'runId',run_id,'reason','Self approval should be blocked'));
  raise exception 'payroll creator approved their own run';
 exception when insufficient_privilege then null;
 end;
end $$;

-- Independent finance director approves and pays the run.
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000992',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000992"}',true);

do $$
declare
 c uuid:='10000000-0000-0000-0000-000000000991';
 p uuid:='20000000-0000-0000-0000-000000000991';
 run_id uuid:='41000000-0000-0000-0000-000000000991';
 bank_id uuid:='40000000-0000-0000-0000-000000000991';
 cmd jsonb;
 result jsonb;
begin
 perform public.hotel_payroll_control(c,p,jsonb_build_object(
  'op','approvePayrollRun','requestId','43000000-0000-0000-0000-000000000992',
  'runId',run_id,'reason','Independent finance approval'));

 result:=public.hotel_payroll_control(c,p,jsonb_build_object('op','payrollRead','runId',run_id));
 if (result->'runs'->0->>'grossMinor')::bigint<>11500
  or (result->'runs'->0->>'netMinor')::bigint<>11000
  or (result->'runs'->0->>'costMinor')::bigint<>12000
  or result->'runs'->0->>'status'<>'accrued' then
  raise exception 'payroll accrual totals or status mismatch: %',result->'runs'->0;
 end if;

 cmd:=jsonb_build_object('op','payrollPayment','requestId','44000000-0000-0000-0000-000000000991',
  'runId',run_id,'accountId',bank_id,'amountMinor',8000,'reference','PAY-001');
 perform public.hotel_payroll_control(c,p,cmd);
 perform public.hotel_payroll_control(c,p,cmd);
 perform public.hotel_payroll_control(c,p,jsonb_build_object(
  'op','payrollPayment','requestId','44000000-0000-0000-0000-000000000992',
  'runId',run_id,'accountId',bank_id,'amountMinor',3000,'reference','PAY-002'));

 result:=public.hotel_payroll_control(c,p,jsonb_build_object('op','payrollRead','runId',run_id));
 if result->'runs'->0->>'status'<>'paid'
  or (result->'runs'->0->>'paidMinor')::bigint<>11000
  or jsonb_array_length(result->'runs')<>1 then
  raise exception 'partial/full payroll payments or idempotency failed: %',result->'runs';
 end if;

 result:=public.hotel_finance_control(c,p,jsonb_build_object('op','accountsRead'));
 if (select (a->>'balanceMinor')::bigint from jsonb_array_elements(result->'accounts') a where a->>'id'=bank_id::text)<>9000 then
  raise exception 'payroll payments did not reduce the bank account exactly once';
 end if;

 result:=public.hotel_operational_finance_report(c,p,jsonb_build_object(
  'op','report','fromDate',(now() at time zone 'Asia/Riyadh')::date::text,
  'toDate',(now() at time zone 'Asia/Riyadh')::date::text));
 if (result->'totals'->>'expensesMinor')::bigint<>12000
  or (result->'totals'->>'paidExpensesMinor')::bigint<>0
  or (result->'totals'->>'payrollAccruedMinor')::bigint<>12000
  or (result->'totals'->>'payrollPaymentsMinor')::bigint<>11000
  or (result->'totals'->>'netMovementMinor')::bigint<>-11000 then
  raise exception 'recognized payroll cost and cash settlement must remain separate: %',result->'totals';
 end if;
 if not exists(select 1 from jsonb_array_elements(result->'expenseCategories') x
  where x->>'category'='salary' and (x->>'amountMinor')::bigint=12000) then
  raise exception 'salary expense category was not included in financial report';
 end if;
end $$;

reset role;
do $$
begin
 begin
  insert into hotel_private.operating_expenses(
   id,company_id,property_id,actor,category,description,payee,amount_minor,currency,method,reference
  ) values(
   '45000000-0000-0000-0000-000000000991',
   '10000000-0000-0000-0000-000000000991',
   '20000000-0000-0000-0000-000000000991',
   '00000000-0000-0000-0000-000000000992',
   'salary','Generic salary voucher','Employee',1000,'SAR','bankTransfer','GEN-SAL-001'
  );
  raise exception 'generic salary expense was not blocked';
 exception when invalid_parameter_value then null;
 end;
 begin
  insert into hotel_private.finance_fund_expenses(
   id,company_id,property_id,account_id,category,description,payee,amount_minor,currency,reference,recorded_by
  ) values(
   '45000000-0000-0000-0000-000000000992',
   '10000000-0000-0000-0000-000000000991',
   '20000000-0000-0000-0000-000000000991',
   '40000000-0000-0000-0000-000000000992',
   'salary','Generic petty salary voucher','Employee',1000,'SAR','GEN-SAL-002',
   '00000000-0000-0000-0000-000000000992'
  );
  raise exception 'generic petty-cash salary expense was not blocked';
 exception when invalid_parameter_value then null;
 end;
end $$;
rollback;

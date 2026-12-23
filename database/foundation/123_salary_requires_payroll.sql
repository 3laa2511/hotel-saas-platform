begin;

-- Salary is recorded through payroll accrual, not generic paid-expense vouchers.
-- Preserve historical rows; block only new or reclassified generic salary expenses.
create function hotel_private.reject_generic_salary_expense()
returns trigger
language plpgsql
security definer
set search_path=''
as $$
begin
 if new.category='salary' then
  raise exception 'salary_requires_payroll_run' using errcode='22023';
 end if;
 return new;
end $$;

create trigger operational_salary_requires_payroll
before insert or update of category on hotel_private.operating_expenses
for each row execute function hotel_private.reject_generic_salary_expense();

create trigger petty_cash_salary_requires_payroll
before insert or update of category on hotel_private.finance_fund_expenses
for each row execute function hotel_private.reject_generic_salary_expense();

revoke all on function hotel_private.reject_generic_salary_expense()
from public,anon,authenticated,service_role;

commit;

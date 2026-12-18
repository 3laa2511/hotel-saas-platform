#!/usr/bin/env bash
# Disposable CI database. Inputs pinned to the exact reviewed proposals, never to a moving branch.
set -euo pipefail
container="${1:?pass the disposable PostgreSQL service container id}"
dir=database/integration/pi-09
temp="$(mktemp -d)"
trap 'rm -rf "$temp"' EXIT
pi02=5da59504d369d47fc08861bc69607d87a2b7abbf
pi04=123952d79c31395364f2dd6cf26257046318184a
pi05=21d292ff3da053515fa25bf57069894fed01bcdc
pi06=a62cc2b592bd160960ba2ea4ba8840f5b5c22d53
pi07=decefae029fff2842cadebae1a89844f3c2b48a1
for rev in "$pi02" "$pi04" "$pi05" "$pi06" "$pi07";do
  git cat-file -e "$rev^{commit}" 2>/dev/null || git fetch --no-tags --depth=1 origin "$rev"
done
sql_ci() { docker exec -i "$container" psql -X -qAt -U postgres -d hotel_ci -v ON_ERROR_STOP=1; }
proposal() { git show "$1:database/$2" | sql_ci; }
sql_ci <database/tests/bootstrap_ci.sql
echo 'create role service_role nologin;' | sql_ci
for file in database/foundation/0[0-8][0-9]_*.sql;do
  [[ "$(basename "$file")" < 088 ]] || continue
  if [[ "$file" == */074_* ]];then sql_ci <database/tests/storage_ci_adapter.sql; fi
  sql_ci <"$file"
done
proposal "$pi02" pending/pi-02/supplier_commercial.sql
proposal "$pi04" proposals/pi04_purchase_order_candidate.sql
proposal "$pi05" proposals/pi-05/stock_master.sql
proposal "$pi05" tests/pi05_stock_master.sql
for step in master-adapter ledger workflow rpc receipt-adapter;do
  proposal "$pi07" "proposals/pi-07/$step.sql"
done
sql_ci <"$dir/order-line.sql"
proposal "$pi06" integration/pi-06/receipt.sql

# Reuse the approved commercial supplier before the upstream suspension test.
git show "$pi02:database/tests/supplier_commercial.sql" | sed '/^select public.hotel_supplier_decision.*suspend/,$d' >"$temp/start.sql"
grep -Fq 'approved not eligible' "$temp/start.sql"
cat "$temp/start.sql" "$dir/exercise.sql" | sql_ci
echo 'PASS authorization, conversion, partial inspection, idempotency, return and stock reconciliation'

# Separate transactions now compete for the last ten pairs. Keep this fixture only in the container.
{
 cat "$temp/start.sql"
 sed '/^-- End of order fixture/,$d' "$dir/exercise.sql"
 echo 'commit;'
} | sql_ci
attempt() {
 sql_ci <<'SQL'
begin;
set local statement_timeout='20s';
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000041',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000041"}',true);
-- Resolve the disposable IDs as the fixture owner only.
select set_config('qa.order',(select id::text from hotel_private.pi04_orders),true);
select set_config('qa.line',(select requisition_line_id::text from hotel_private.pi04_quote_lines),true);
select set_config('qa.location',(select id::text from hotel_private.stock_locations),true);
set local role authenticated;
select public.hotel_pi06_write('10000000-0000-0000-0000-000000000041','20000000-0000-0000-0000-000000000041',gen_random_uuid(),
 jsonb_build_object('action','receive','orderId',current_setting('qa.order'),'lines',jsonb_build_array(
 jsonb_build_object('lineId',current_setting('qa.line'),'locationId',current_setting('qa.location'),
 'accepted','6','rejected','0','reason','competing delivery'))));
select pg_sleep(0.6);
commit;
SQL
}
attempt >"$temp/a" 2>&1 & a=$!
attempt >"$temp/b" 2>&1 & b=$!
sa=0;sb=0
wait "$a" || sa=$?
wait "$b" || sb=$?
if [[ "$sa" -eq 0 && "$sb" -ne 0 ]];then
 grep -q 'authorized_quantity_exceeded' "$temp/b"
elif [[ "$sb" -eq 0 && "$sa" -ne 0 ]];then
 grep -q 'authorized_quantity_exceeded' "$temp/a"
else
 cat "$temp/a" "$temp/b"; exit 1
fi
sql_ci <<'SQL'
do $$ begin
 if (select count(*) from hotel_private.pi06_commands)<>1
 or (select count(*) from hotel_private.pi06_events)<>1
 or (select count(*) from hotel_private.pi07_events)<>1
 or (select sum(available) from hotel_private.pi07_balances) is distinct from 12
 then raise exception 'concurrent receipt failed reconciliation';end if;
end $$;
SQL
echo 'PASS two concurrent receipts, one accepted, one rejected, twelve base units available'

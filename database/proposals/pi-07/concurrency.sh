#!/usr/bin/env bash
# Run only in disposable PostgreSQL after signed-fixture.sql.
set -euo pipefail
container="$1"
dir="$(mktemp -d)"
trap 'rm -rf "$dir"' EXIT
run() { docker exec -i "$container" psql -X -U postgres -d hotel_ci -v ON_ERROR_STOP=1 "$@"; }
post() {
  local key="$1" kind="$2" delta="$3"
  run -c "select hotel_private.pi07_post('82000000-0000-4000-8000-000000000001','$kind','$key','81000000-0000-4000-8000-000000000001','race',jsonb_build_array(hotel_private.pi07_leg('88000000-0000-4000-8000-000000000001','86000000-0000-4000-8000-000000000001','',$delta,0,0)),'81000000-0000-4000-8000-000000000002');"
}
post 89000000-0000-4000-8000-000000000002 issue -7 >"$dir/first" 2>&1 & p1=$!
post 89000000-0000-4000-8000-000000000003 issue -7 >"$dir/second" 2>&1 & p2=$!
s1=0; wait "$p1" || s1=$?
s2=0; wait "$p2" || s2=$?
if [[ "$s1" == 0 && "$s2" != 0 ]]; then grep -q insufficient_stock "$dir/second"
elif [[ "$s2" == 0 && "$s1" != 0 ]]; then grep -q insufficient_stock "$dir/first"
else cat "$dir/first" "$dir/second"; exit 1; fi
post 89000000-0000-4000-8000-000000000004 receipt 3 >"$dir/third" 2>&1 & p3=$!
post 89000000-0000-4000-8000-000000000004 receipt 3 >"$dir/fourth" 2>&1 & p4=$!
wait "$p3"; wait "$p4"
run <<'SQL'
do $$ begin
 if (select count(*) from hotel_private.pi07_events where company_id='82000000-0000-4000-8000-000000000001')<>3
 or not exists(select 1 from hotel_private.stock_balances where company_id='82000000-0000-4000-8000-000000000001' and available=6)
 then raise exception 'concurrent reconciliation failed'; end if;
end $$;
SQL
echo "PI-07 race and duplicate reconciliation passed"

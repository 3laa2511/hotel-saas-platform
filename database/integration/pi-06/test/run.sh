#!/usr/bin/env bash
set -euo pipefail
: "PGDATABASE:?set PGDATABASE=pi06_ci on a newly created disposable PostgreSQL server"
[[ "$PGDATABASE" == pi06_ci ]] || { echo 'Refusing non-test DB'; exit 1; }
cd "$(dirname "$0")"
psql -X -v ON_ERROR_STOP=1 -f setup.sql
psql -X -v ON_ERROR_STOP=1 -f cases.sql
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
common="set role authenticated; select set_config('pi06.actor',pi06_test.id(6)::text,false);"
# First writer holds the transaction lock; second writer races the same order.
psql -X -v ON_ERROR_STOP=1 -c "$common begin; select pi06_test.receive(201,jsonb_build_array(pi06_test.line(14,'7','0'))); select pg_sleep(2); commit;" >"$work/a" 2>&1 &
a=$!
sleep 0.3
psql -X -v ON_ERROR_STOP=1 -c "$common select pi06_test.receive(202,jsonb_build_array(pi06_test.line(14,'7','0')));" >"$work/b" 2>&1 &
b=$!
sa=0; sb=0
wait "$a" || sa=$?
wait "$b" || sb=$?
if [[ "$sa" -eq 0 && "$sb" -ne 0 ]]; then grep -q authorized_quantity_exceeded "$work/b"
elif [[ "$sb" -eq 0 && "$sa" -ne 0 ]]; then grep -q authorized_quantity_exceeded "$work/a"
else cat "$work/a" "$work/b"; exit 1; fi
# Same request + same payload concurrently must be successful twice but post once.
psql -X -v ON_ERROR_STOP=1 -c "$common begin; select pi06_test.receive(203,jsonb_build_array(pi06_test.line(15,'4','1'))); select pg_sleep(2); commit;" >"$work/c" 2>&1 &
c=$!
sleep 0.3
psql -X -v ON_ERROR_STOP=1 -c "$common select pi06_test.receive(203,jsonb_build_array(pi06_test.line(15,'4','1')));" >"$work/d" 2>&1 &
d=$!
wait "$c" || { cat "$work/c"; exit 1; }
wait "$d" || { cat "$work/d"; exit 1; }
psql -X -v ON_ERROR_STOP=1 <<'SQL'
do $$begin
 if (select count(*) from pi06_test.movements where item=pi06_test.id(44))<>1
 or (select qty from pi06_test.balances where item=pi06_test.id(44))<>7
 or (select count(*) from pi06_test.movements where item=pi06_test.id(45))<>1
 or (select qty from pi06_test.balances where item=pi06_test.id(45))<>4
 then raise exception 'race reconciliation failed';end if;
end$$;
select 'PI-06 competing receipt and same-key replay race passed' as evidence;
SQL

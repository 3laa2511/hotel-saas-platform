#!/usr/bin/env bash
# Disposable CI container only; two independent connections contend for one room.
set -euo pipefail
container_id="$1"
psql_ci() { docker exec -i "$container_id" psql -X -U postgres -d hotel_ci -v ON_ERROR_STOP=1 "$@"; }
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
psql_ci < database/tests/room_concurrency_fixture.sql
attempt() {
 local key="$1"
 psql_ci -v key="$key" <<'SQL'
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000051',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-0000-0000-000000000051"}',true);
select public.hotel_allocate_room('10000000-0000-0000-0000-000000000051','20000000-0000-0000-0000-000000000051','50000000-0000-0000-0000-000000000051',(now() at time zone 'Asia/Riyadh')::date+30,(now() at time zone 'Asia/Riyadh')::date+32,2,0,:'key');
select pg_sleep(1);
commit;
SQL
}
attempt '60000000-0000-0000-0000-000000000051' >"$tmp/a" 2>&1 & a=$!
attempt '60000000-0000-0000-0000-000000000052' >"$tmp/b" 2>&1 & b=$!
sa=0; sb=0
wait "$a" || sa=$?
wait "$b" || sb=$?
if [[ "$sa" -eq 0 && "$sb" -ne 0 ]]; then
 grep -q 'room_already_allocated' "$tmp/b"
elif [[ "$sb" -eq 0 && "$sa" -ne 0 ]]; then
 grep -q 'room_already_allocated' "$tmp/a"
else
 cat "$tmp/a" "$tmp/b"; echo "Expected exactly one allocation to commit"; exit 1
fi
psql_ci <<'SQL'
do $$ begin
 if (select count(*) from hotel_private.room_allocations)<>1 or (select count(*) from hotel_private.room_nights)<>2 then raise exception 'Concurrent allocation invariant failed'; end if;
end $$;
SQL
echo "PASS: two independent requests, one committed allocation, two occupied nights"

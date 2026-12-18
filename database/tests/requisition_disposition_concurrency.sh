#!/usr/bin/env bash
# Only on the disposable foundation CI database.
set -euo pipefail
container="${1:?disposable container ID required}"
run_psql() { docker exec -i "$container" psql -X -qAt -U postgres -d hotel_ci -v ON_ERROR_STOP=1 "$@"; }
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
{
 sed '/^-- End of approved requisitions/,$d' database/tests/requisition_disposition.sql
 echo 'commit;'
} | run_psql
attempt() {
run_psql -v op="$1" <<'SQL'
begin;
set local statement_timeout='15s';
select id from hotel_private.purchase_requisitions where company_id='10000000-0000-4000-8000-000000003301' order by id limit 1 \gset
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003301',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003301"}',true);
select public.hotel_requisition_review(:'op','10000000-0000-4000-8000-000000003301','20000000-0000-4000-8000-000000003301',
 '40000000-0000-4000-8000-000000003301',gen_random_uuid(),:'id',3,'route once');
select pg_sleep(0.5);
commit;
SQL
}
attempt handoff >"$temp/a" 2>&1 & a=$!
attempt requestRelease >"$temp/b" 2>&1 & b=$!
x=0; y=0
wait "$a" || x=$?
wait "$b" || y=$?
if ! (( (x==0 && y!=0) || (x!=0 && y==0) )); then cat "$temp/a" "$temp/b"; exit 1;fi
grep -q 'requisition_conflict' "$temp/a" "$temp/b"
run_psql <<'SQL'
do $$
declare c uuid:='10000000-0000-4000-8000-000000003301';
begin
 if (select count(*) from hotel_private.purchase_requisition_events where company_id=c and operation in ('handoff','requestRelease'))<>1
 or (select committed_minor from hotel_private.requisition_allocations where company_id=c) is distinct from 400
 or (select sum(reserved_minor) from hotel_private.purchase_requisitions where company_id=c) is distinct from 400
 then raise exception 'inconsistent disposition';end if;
end $$;
SQL

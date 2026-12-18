#!/usr/bin/env bash
# Only on the disposable foundation CI database.
set -euo pipefail
container="${1:?disposable container ID required}"
run_psql() { docker exec -i "$container" psql -X -qAt -U postgres -d hotel_ci -v ON_ERROR_STOP=1; }
temp=$(mktemp -d)
trap 'rm -rf "$temp"' EXIT
{
 sed '/^set local role authenticated;/,$d' database/tests/requisition_funding.sql
 echo 'commit;'
} | run_psql
propose() {
run_psql <<'SQL'
begin;
set local statement_timeout='15s';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003203',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003203"}',true);
select public.hotel_requisition_funding('propose','10000000-0000-4000-8000-000000003201','20000000-0000-4000-8000-000000003201',
 '40000000-0000-4000-8000-000000003201',gen_random_uuid(),null,0,'concurrent setup',
 jsonb_build_object('name','Linen','currency','SAR','validFrom',current_date-1,'validUntil',current_date+10,'ceilingMinor',800,'perRequestMinor',200,'reviewerId','00000000-0000-4000-8000-000000003202'));
select pg_sleep(0.5);
commit;
SQL
}
propose >"$temp/a" 2>&1 & a=$!
propose >"$temp/b" 2>&1 & b=$!
x=0; y=0
wait "$a" || x=$?
wait "$b" || y=$?
if ! (( (x==0 && y!=0) || (x!=0 && y==0) )); then cat "$temp/a" "$temp/b"; exit 1;fi
grep -q 'funding_conflict' "$temp/a" "$temp/b"
approve() {
run_psql <<'SQL'
begin;
set local statement_timeout='15s';
select id from hotel_private.requisition_funding_proposals where company_id='10000000-0000-4000-8000-000000003201' \gset
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003204',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003204"}',true);
select public.hotel_requisition_funding('approve','10000000-0000-4000-8000-000000003201','20000000-0000-4000-8000-000000003201',
 '40000000-0000-4000-8000-000000003201','80000000-0000-4000-8000-000000003204',:'id',null,'approved once');
select pg_sleep(0.5);
commit;
SQL
}
approve >"$temp/left" & a=$!
approve >"$temp/right" & b=$!
wait "$a";wait "$b"
cmp "$temp/left" "$temp/right"
run_psql <<'SQL'
do $$ begin
 if (select count(*) from hotel_private.requisition_funding_events where company_id='10000000-0000-4000-8000-000000003201')<>2
 or (select sum(ceiling_minor) from hotel_private.requisition_allocations where company_id='10000000-0000-4000-8000-000000003201') is distinct from 800
 then raise exception 'duplicate funding';end if;
end $$;
SQL

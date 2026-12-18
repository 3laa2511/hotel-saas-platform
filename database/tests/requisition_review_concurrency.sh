#!/usr/bin/env bash
# Synthetic data in an isolated PostgreSQL CI service. Each request fits by itself.
set -eu -o pipefail
container_id="${1:?disposable container required}"
sql() { docker exec -i "$container_id" psql -X -qAt -U postgres -d hotel_ci -v ON_ERROR_STOP=1 "$@"; }
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
{
 sed '/^set local role authenticated;/,$d' database/tests/requisition_review.sql
 cat <<'SQL'
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003101',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003101"}',true);
do $$
declare c uuid:='10000000-0000-4000-8000-000000003101'; p uuid:='20000000-0000-4000-8000-000000003101'; d uuid:='40000000-0000-4000-8000-000000003101'; i uuid;
 v jsonb:='{"costCenterId":"60000000-0000-4000-8000-000000003101","priority":"normal","deliveryLocation":"Store","justification":"Race","lines":[{"itemId":"60000000-0000-4000-8000-000000003102","unitId":"60000000-0000-4000-8000-000000003103","quantity":2,"estimatedUnitCostMinor":100}]}';
begin
 for n in 1..2 loop
  i:=(public.hotel_requisition_draft('create',c,p,d,gen_random_uuid(),null,null,v||jsonb_build_object('requiredBy',current_date+1))->>'id')::uuid;
  perform public.hotel_requisition_review('submit',c,p,d,gen_random_uuid(),i,1);
 end loop;
end $$;
commit;
SQL
} | sql
approve() {
 sql -v offset="$1" <<'SQL'
begin;
set local statement_timeout='15s';
select id as target from hotel_private.purchase_requisitions where department_id='40000000-0000-4000-8000-000000003101' order by id limit 1 offset :offset \gset
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003102',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003102"}',true);
select public.hotel_requisition_review('approve','10000000-0000-4000-8000-000000003101','20000000-0000-4000-8000-000000003101','40000000-0000-4000-8000-000000003101',gen_random_uuid(),:'target',2,'independent');
select pg_sleep(0.6);
commit;
SQL
}
approve 0 >"$tmp/a" 2>&1 & a=$!
approve 1 >"$tmp/b" 2>&1 & b=$!
x=0; y=0
wait "$a" || x=$?
wait "$b" || y=$?
if ! (( (x==0 && y!=0) || (x!=0 && y==0) )); then cat "$tmp/a" "$tmp/b"; exit 1; fi
grep -q 'requisition_budget_unavailable' "$tmp/a" "$tmp/b"
sql <<'SQL'
do $$ begin
 if (select committed_minor from hotel_private.requisition_allocations where company_id='10000000-0000-4000-8000-000000003101') is distinct from 200 or
 (select count(*) from hotel_private.purchase_requisition_events where company_id='10000000-0000-4000-8000-000000003101' and operation='approve')<>1
 then raise exception 'budget race';end if;
end $$;
SQL

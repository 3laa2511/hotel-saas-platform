#!/usr/bin/env bash
# Dedicated disposable CI container only; leaves synthetic fixtures in that container.
set -euo pipefail
container_id="${1:?disposable CI postgres container id required}"
psql_ci() { docker exec -i "$container_id" psql -X -qAt -U postgres -d hotel_ci -v ON_ERROR_STOP=1 "$@"; }
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
psql_ci <<'SQL'
begin;
insert into auth.users(id,email,email_confirmed_at)
select ('00000000-0000-4000-8000-00000000300'||n)::uuid,'pi03-'||n||'@example.test',now() from generate_series(1,2) n;
insert into auth.sessions(id,user_id)
select ('30000000-0000-4000-8000-00000000300'||n)::uuid,('00000000-0000-4000-8000-00000000300'||n)::uuid from generate_series(1,2) n;
insert into public.hotel_companies(id,slug,name) values ('10000000-0000-4000-8000-000000003001','pi03-a','PI03 A'),('10000000-0000-4000-8000-000000003002','pi03-b','PI03 B');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-4000-8000-000000003001','10000000-0000-4000-8000-000000003001','A','A','SAR','Asia/Riyadh'),
('20000000-0000-4000-8000-000000003002','10000000-0000-4000-8000-000000003002','B','B','SAR','Asia/Riyadh');
insert into public.hotel_departments(id,company_id,property_id,code,name) values
('40000000-0000-4000-8000-000000003001','10000000-0000-4000-8000-000000003001','20000000-0000-4000-8000-000000003001','housekeeping','HK'),
('40000000-0000-4000-8000-000000003002','10000000-0000-4000-8000-000000003001','20000000-0000-4000-8000-000000003001','maintenance','Maintenance'),
('40000000-0000-4000-8000-000000003003','10000000-0000-4000-8000-000000003002','20000000-0000-4000-8000-000000003002','housekeeping','HK B');
insert into public.hotel_memberships(company_id,user_id)
select '10000000-0000-4000-8000-000000003001',('00000000-0000-4000-8000-00000000300'||n)::uuid from generate_series(1,2) n;
insert into public.hotel_department_grants(company_id,property_id,department_id,user_id,role)
select '10000000-0000-4000-8000-000000003001','20000000-0000-4000-8000-000000003001','40000000-0000-4000-8000-000000003001',('00000000-0000-4000-8000-00000000300'||n)::uuid,'housekeeping' from generate_series(1,2) n;
commit;
SQL
attempt() {
 local op="$1" request="$2" item="$3" expected="$4" body="$5"
 psql_ci -v op="$op" -v req="$request" -v item="$item" -v expected="$expected" -v body="$body" <<'SQL'
begin;
set local statement_timeout='15s';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000003001',true);
select set_config('request.jwt.claims','{"role":"authenticated","is_anonymous":false,"session_id":"30000000-0000-4000-8000-000000003001"}',true);
select public.hotel_requisition_draft(:'op','10000000-0000-4000-8000-000000003001','20000000-0000-4000-8000-000000003001','40000000-0000-4000-8000-000000003001',:'req'::uuid,
 nullif(:'item','')::uuid,nullif(:'expected','')::int,:'body'::jsonb);
select pg_sleep(0.5);
commit;
SQL
}
payload='{"costCenterId":"60000000-0000-4000-8000-000000003001","requiredBy":"2099-01-01","priority":"normal","deliveryLocation":"Store","justification":"Test supplies","lines":[{"itemId":"60000000-0000-4000-8000-000000003002","unitId":"60000000-0000-4000-8000-000000003003","quantity":2,"estimatedUnitCostMinor":100}]}'
attempt create 70000000-0000-4000-8000-000000003001 "" "" "$payload" >"$tmp/a" 2>&1 & a=$!
attempt create 70000000-0000-4000-8000-000000003001 "" "" "$payload" >"$tmp/b" 2>&1 & b=$!
wait "$a"; wait "$b"
item="$(psql_ci <<'SQL'
select id from hotel_private.purchase_requisitions where company_id='10000000-0000-4000-8000-000000003001';
SQL
)"
[[ "$item" =~ ^[a-f0-9-]{36}$ ]]
grep -q "$item" "$tmp/a"; grep -q "$item" "$tmp/b"
attempt edit 70000000-0000-4000-8000-000000003002 "$item" 1 "$payload" >"$tmp/a" 2>&1 & a=$!
attempt cancel 70000000-0000-4000-8000-000000003003 "$item" 1 '"cancel race"' >"$tmp/b" 2>&1 & b=$!
sa=0; sb=0; wait "$a" || sa=$?; wait "$b" || sb=$?
if [[ "$sa" -eq 0 && "$sb" -ne 0 ]]; then grep -q 'requisition_conflict' "$tmp/b"
elif [[ "$sb" -eq 0 && "$sa" -ne 0 ]]; then grep -q 'requisition_conflict' "$tmp/a"
else cat "$tmp/a" "$tmp/b"; exit 1; fi
psql_ci <<'SQL'
do $$ begin
 if (select count(*) from hotel_private.purchase_requisitions where company_id='10000000-0000-4000-8000-000000003001')<>1
 or (select count(*) from hotel_private.purchase_requisition_events where company_id='10000000-0000-4000-8000-000000003001')<>2
 or not exists(select 1 from hotel_private.purchase_requisitions where company_id='10000000-0000-4000-8000-000000003001' and version=2)
 then raise exception 'requisition race invariant violated';end if;
end $$;
SQL
echo "PASS same-key concurrent create, competing versioned edit/cancel"

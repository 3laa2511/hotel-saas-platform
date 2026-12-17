#!/usr/bin/env bash
# PI-01 only. Run against the disposable CI postgres service, never hosted data.
set -euo pipefail
[[ $# -eq 1 ]]
container_id="$1"
psql_ci() { docker exec -i "$container_id" psql -X -qAt -U postgres -d hotel_ci -v ON_ERROR_STOP=1 -v VERBOSITY=verbose "$@"; }
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

psql_ci <<'SQL'
begin;
insert into auth.users(id,email,email_confirmed_at)
select ('00000000-0000-4000-8000-00000000009'||n)::uuid,'pi01-race-'||n||'@example.test',now()
from generate_series(1,5) n;
insert into auth.sessions(id,user_id)
select ('30000000-0000-4000-8000-00000000009'||n)::uuid,('00000000-0000-4000-8000-00000000009'||n)::uuid
from generate_series(1,5) n;
insert into public.hotel_companies(id,slug,name) values
('10000000-0000-4000-8000-000000000091','pi01-race-a','PI01 A'),
('10000000-0000-4000-8000-000000000092','pi01-race-b','PI01 B');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone) values
('20000000-0000-4000-8000-000000000091','10000000-0000-4000-8000-000000000091','A1','PI01 A1','SAR','Asia/Riyadh'),
('20000000-0000-4000-8000-000000000092','10000000-0000-4000-8000-000000000091','A2','PI01 A2','SAR','Asia/Riyadh'),
('20000000-0000-4000-8000-000000000093','10000000-0000-4000-8000-000000000092','B1','PI01 B1','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id)
select '10000000-0000-4000-8000-000000000091',('00000000-0000-4000-8000-00000000009'||n)::uuid
from generate_series(1,4) n;
insert into public.hotel_memberships(company_id,user_id) values
('10000000-0000-4000-8000-000000000092','00000000-0000-4000-8000-000000000095');
insert into public.hotel_property_grants(company_id,property_id,user_id,role) values
('10000000-0000-4000-8000-000000000091','20000000-0000-4000-8000-000000000091','00000000-0000-4000-8000-000000000091','inventoryManager'),
('10000000-0000-4000-8000-000000000091','20000000-0000-4000-8000-000000000091','00000000-0000-4000-8000-000000000092','propertyManager'),
('10000000-0000-4000-8000-000000000091','20000000-0000-4000-8000-000000000091','00000000-0000-4000-8000-000000000093','propertyManager'),
('10000000-0000-4000-8000-000000000091','20000000-0000-4000-8000-000000000092','00000000-0000-4000-8000-000000000094','propertyManager'),
('10000000-0000-4000-8000-000000000092','20000000-0000-4000-8000-000000000093','00000000-0000-4000-8000-000000000095','propertyManager');
commit;
SQL

c=10000000-0000-4000-8000-000000000091
p=20000000-0000-4000-8000-000000000091
k=60000000-0000-4000-8000-000000000091
attempt() {
  local actor="$1" operation="$2" request="$3" item="$4" business="$5" company="$6" property="$7"
  psql_ci -v actor="$actor" -v op="$operation" -v req="$request" -v item="$item" -v business="$business" -v company="$company" -v property="$property" <<'SQL'
begin;
set local statement_timeout='15s';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-00000000009'||:'actor',true);
select set_config('request.jwt.claims',jsonb_build_object('role','authenticated','is_anonymous',false,
 'session_id','30000000-0000-4000-8000-00000000009'||:'actor')::text,true);
select public.hotel_supplier_intake(:'company'::uuid,:'property'::uuid,:'op',nullif(:'req','')::uuid,
 nullif(:'item','')::uuid,case when :'op'='submit' then :'business' end,
 case when :'op'='submit' then 'Textiles' end,case when :'op'='submit' then 'qa@example.test' end,
 case when :'op' in ('verified','returned') then 'Independent decision' end)->>'id';
select pg_sleep(0.5);
commit;
SQL
}

# Both clients send the same logical request. Exactly one row, both receipts agree.
attempt 1 submit "$k" '' 'PI01 Linen' "$c" "$p" >"$tmp/a" 2>&1 & a=$!
attempt 1 submit "$k" '' 'PI01 Linen' "$c" "$p" >"$tmp/b" 2>&1 & b=$!
sa=0; sb=0
wait "$a" || sa=$?
wait "$b" || sb=$?
if [[ "$sa" -ne 0 || "$sb" -ne 0 ]]; then cat "$tmp/a" "$tmp/b"; exit 1; fi
item="$(psql_ci -c "select id from hotel_private.supplier_intake where company_id='$c' and property_id='$p' and request_id='$k'")"
[[ "$item" =~ ^[a-f0-9-]{36}$ ]]
grep -Fxq "$item" "$tmp/a"
grep -Fxq "$item" "$tmp/b"
echo "PASS PI-01 concurrent identical submission"

expect_error() {
  local state="$1"
  shift
  if attempt "$@" >"$tmp/denied" 2>&1; then cat "$tmp/denied"; exit 1; fi
  grep -q "$state" "$tmp/denied" || { cat "$tmp/denied"; exit 1; }
}
expect_error 22023 1 submit "$k" '' 'Changed payload' "$c" "$p"
expect_error 22023 2 verified "$k" "$item" '' "$c" "$p"
expect_error 42501 1 list '' '' '' "$c" 20000000-0000-4000-8000-000000000092
expect_error 42501 1 list '' '' '' 10000000-0000-4000-8000-000000000092 20000000-0000-4000-8000-000000000093
expect_error 42501 4 verified 60000000-0000-4000-8000-000000000099 "$item" '' "$c" 20000000-0000-4000-8000-000000000092
expect_error 42501 5 verified 60000000-0000-4000-8000-000000000099 "$item" '' 10000000-0000-4000-8000-000000000092 20000000-0000-4000-8000-000000000093
expect_error 42501 1 verified 60000000-0000-4000-8000-000000000099 "$item" '' "$c" "$p"
echo "PASS PI-01 changed key, cross-operation replay, sibling/foreign scope and review role"

# Different keys for the same active normalized name cannot both create a row.
attempt 1 submit 60000000-0000-4000-8000-000000000092 '' 'PI01   Soap' "$c" "$p" >"$tmp/a" 2>&1 & a=$!
attempt 1 submit 60000000-0000-4000-8000-000000000093 '' 'pi01 soap' "$c" "$p" >"$tmp/b" 2>&1 & b=$!
sa=0; sb=0
wait "$a" || sa=$?
wait "$b" || sb=$?
if [[ "$sa" -eq 0 && "$sb" -ne 0 ]]; then grep -q 23505 "$tmp/b"
elif [[ "$sb" -eq 0 && "$sa" -ne 0 ]]; then grep -q 23505 "$tmp/a"
else cat "$tmp/a" "$tmp/b"; exit 1; fi
[[ "$(psql_ci -c "select count(*) from hotel_private.supplier_intake where company_id='$c' and lower(business_name)='pi01 soap'")" == 1 ]]
echo "PASS PI-01 concurrent duplicate names"

# Independent reviewers race on one pending row. Only one terminal decision is durable.
v=60000000-0000-4000-8000-000000000094
w=60000000-0000-4000-8000-000000000095
attempt 2 verified "$v" "$item" '' "$c" "$p" >"$tmp/a" 2>&1 & a=$!
attempt 3 returned "$w" "$item" '' "$c" "$p" >"$tmp/b" 2>&1 & b=$!
sa=0; sb=0
wait "$a" || sa=$?
wait "$b" || sb=$?
if [[ "$sa" -eq 0 && "$sb" -ne 0 ]]; then
  grep -q review_conflict "$tmp/b"
  winner=2; op=verified; key="$v"
elif [[ "$sb" -eq 0 && "$sa" -ne 0 ]]; then
  grep -q review_conflict "$tmp/a"
  winner=3; op=returned; key="$w"
else cat "$tmp/a" "$tmp/b"; exit 1; fi
attempt "$winner" "$op" "$key" "$item" '' "$c" "$p" >"$tmp/replay" 2>&1
grep -Fxq "$item" "$tmp/replay"
[[ "$(psql_ci -c "select count(*) from hotel_private.supplier_intake where company_id='$c' and property_id='$p' and id='$item' and status='$op' and review_id='$key' and reviewed_by='00000000-0000-4000-8000-00000000009$winner' and reviewed_at is not null and review_reason='Independent decision'")" == 1 ]]
[[ "$(psql_ci -c "select count(*) from hotel_private.supplier_intake where company_id='$c'")" == 2 ]]
echo "PASS PI-01 competing independent review, same-key replay and durable history"

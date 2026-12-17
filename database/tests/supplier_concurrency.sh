#!/usr/bin/env bash
# Last test on a disposable CI database. No credentials or external connection strings.
set -euo pipefail
container_id="${1:?CI database container required}"
psql_ci() { docker exec -i "$container_id" psql -X -qAt -U postgres -d hotel_ci -v ON_ERROR_STOP=1 "$@"; }
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

psql_ci <<'SQL'
begin;
insert into auth.users(id,email,email_confirmed_at)
select ('00000000-0000-4000-8000-00000000008'||n)::uuid,'supplier-race-'||n||'@example.test',now()
from generate_series(1,4) n;
insert into auth.sessions(id,user_id)
select ('30000000-0000-4000-8000-00000000008'||n)::uuid,('00000000-0000-4000-8000-00000000008'||n)::uuid
from generate_series(1,4) n;
insert into public.hotel_companies(id,slug,name) values('10000000-0000-4000-8000-000000000081','supplier-race','Concurrency Test');
insert into public.hotel_properties(id,company_id,code,name,currency,time_zone)
values ('20000000-0000-4000-8000-000000000081','10000000-0000-4000-8000-000000000081','R1','Race','SAR','Asia/Riyadh');
insert into public.hotel_memberships(company_id,user_id)
select '10000000-0000-4000-8000-000000000081',('00000000-0000-4000-8000-00000000008'||n)::uuid
from generate_series(1,4) n;
insert into public.hotel_company_grants(company_id,user_id,role)
select '10000000-0000-4000-8000-000000000081',('00000000-0000-4000-8000-00000000008'||n)::uuid,'headOfficeAdmin'
from generate_series(3,4) n;
insert into hotel_private.supplier_intake(id,company_id,property_id,request_id,submitted_by,business_name,category,contact,
 status,review_id,reviewed_by,reviewed_at,review_reason)
values ('50000000-0000-4000-8000-000000000081','10000000-0000-4000-8000-000000000081','20000000-0000-4000-8000-000000000081',
 gen_random_uuid(),'00000000-0000-4000-8000-000000000081','Race Linen','Textiles','race@example.test',
 'verified',gen_random_uuid(),'00000000-0000-4000-8000-000000000082',now(),'review');
commit;
SQL

attempt() {
  local actor="$1" operation="$2" item="$3" request="$4"
  psql_ci -v actor="$actor" -v op="$operation" -v item="$item" -v request="$request" <<'SQL'
begin;
set local statement_timeout='15s';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-00000000008'||:'actor',true);
select set_config('request.jwt.claims',jsonb_build_object('role','authenticated','is_anonymous',false,
 'session_id','30000000-0000-4000-8000-00000000008'||:'actor')::text,true);
select public.hotel_supplier_decision('10000000-0000-4000-8000-000000000081','20000000-0000-4000-8000-000000000081',
 :'op',:'item'::uuid,:'request'::uuid,case when :'op'='qualify' then 0 else 1 end,'review',
 case when :'op'='qualify' then array['20000000-0000-4000-8000-000000000081'::uuid] end,
 case when :'op'<>'suspend' then 'REF' end,case when :'op'<>'suspend' then date '2099-01-01' end);
select pg_sleep(0.5);
commit;
SQL
}
for worker in a b; do
  attempt 3 qualify 50000000-0000-4000-8000-000000000081 60000000-0000-4000-8000-000000000081 >"$tmp/$worker" 2>&1 &
  jobs_to_wait+=("$!")
done
for process_id in "${jobs_to_wait[@]}"; do
  wait "$process_id" || { cat "$tmp/a" "$tmp/b"; exit 1; }
done
supplier="$(psql_ci <<'SQL'
select id from hotel_private.supplier_master where company_id='10000000-0000-4000-8000-000000000081';
SQL
)"
[[ "$supplier" =~ ^[a-f0-9-]{36}$ ]]
grep -Fxq "$supplier" "$tmp/a"
grep -Fxq "$supplier" "$tmp/b"
attempt 3 suspend "$supplier" 60000000-0000-4000-8000-000000000082 >"$tmp/a" 2>&1 & a=$!
attempt 4 renew "$supplier" 60000000-0000-4000-8000-000000000083 >"$tmp/b" 2>&1 & b=$!
sa=0; sb=0
wait "$a" || sa=$?
wait "$b" || sb=$?
if [[ "$sa" -eq 0 && "$sb" -ne 0 ]]; then
  grep -q 'review_conflict' "$tmp/b"
elif [[ "$sb" -eq 0 && "$sa" -ne 0 ]]; then
  grep -q 'review_conflict' "$tmp/a"
else
  cat "$tmp/a" "$tmp/b"; exit 1
fi
psql_ci <<'SQL'
do $$
declare c uuid:='10000000-0000-4000-8000-000000000081';
begin
 if (select count(*) from hotel_private.supplier_master_events where company_id=c)<>2
 or (select count(*) from hotel_private.supplier_properties where company_id=c)<>1
 or not exists(
   select 1 from hotel_private.supplier_master m join hotel_private.supplier_master_events e
   on m.id=e.supplier_id and m.version=e.version and m.company_id=e.company_id
   where m.company_id=c and m.version=2 and m.suspended=(e.operation='suspend')
   and ((e.operation='suspend' and e.actor_id='00000000-0000-4000-8000-000000000083')
   or (e.operation='renew' and e.actor_id='00000000-0000-4000-8000-000000000084')))
 then raise exception 'unexpected supplier state or history after concurrent reviews';end if;
end $$;
SQL
echo "PASS concurrent retry returned one supplier, competing reviews committed one consistent decision"

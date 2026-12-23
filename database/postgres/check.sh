#!/usr/bin/env bash
# Requires PostgreSQL 17 binaries, built web app, installed Chromium. No remote DB inputs.
set -euo pipefail
cd "$(dirname "$0")/../../apps/web"
test -f .output/server/index.mjs
unset PGHOST PGPORT PGUSER PGSERVICE PGPASSWORD PGDATABASE PGOPTIONS HOTEL_DATABASE_URL DATABASE_URL
dir=$(mktemp -d)
trap 'if [[ -e "$dir/db/postmaster.pid" ]]; then pg_ctl -D "$dir/db" -w stop || exit 1; fi; rm -rf -- "$dir"' EXIT
node -e 'console.log(require("node:crypto").randomBytes(28).toString("hex"))' >"$dir/pw"
initdb -D "$dir/db" -U postgres --locale=C -E UTF8 -A scram-sha-256 --pwfile="$dir/pw" >"$dir/init.log"
pg_ctl -D "$dir/db" -o "-k '' -h 127.0.0.1 -p 56101 -c hotel.disposable=yes" -l "$dir/server.log" -w start
export ISOLATED_POSTGRES="postgresql://postgres:$(cat "$dir/pw")@127.0.0.1:56101/postgres"
node --input-type=module <<'JS'
import postgres from "postgres";
import {readFileSync,readdirSync} from "node:fs";
const root="../../database/";
const sql=postgres(process.env.ISOLATED_POSTGRES,{max:1});
try {
 const files=["postgres/bootstrap.sql",...readdirSync(root+"foundation").filter(f=>/^\d+.*\.sql$/.test(f)).sort().map(f=>"foundation/"+f)];
 for(const f of files)await sql.unsafe(readFileSync(root+f,"utf8")).simple();
 await sql.unsafe(readFileSync(root+"tests/customer_crm.sql","utf8")).simple();
 console.log("Initialized isolated PostgreSQL and passed guest CRM database acceptance",files.length,"SQL files");
}finally{await sql.end()}
JS
node e2e/recovery.mjs

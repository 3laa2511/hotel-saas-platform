#!/usr/bin/env bash
# Explicit local-only launch of the existing signed-session acceptance script.
set -euo pipefail
umask 077
cd "$(dirname "${BASH_SOURCE[0]}")/.."
if [[ "${HOTEL_SUPABASE_URL:-}" != "https://dwjxcwanpayhqepuxjtw.supabase.co" ]]; then
  echo "Refusing non-hotel-staging database" >&2; exit 1
fi
if [[ "${HOTEL_SUPABASE_PUBLISHABLE_KEY:-}" != sb_publishable_* ]]; then
  echo "A staging publishable key is required" >&2; exit 1
fi
export HOTEL_AUTH_TOKEN_EXCHANGE_ENABLED=true
export HOTEL_HR_FILE_STORAGE_ENABLED=false
export HOTEL_AUTH_STAFF_SIGNUP_ENABLED=false
export HOTEL_WEB_PUSH_ENABLED=false
log_dir="$(mktemp -d)"
pid=""
cleanup() {
  if [[ -n "$pid" ]]; then kill "$pid" 2>/dev/null || true; wait "$pid" 2>/dev/null || true; fi
  rm -rf -- "$log_dir"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
if curl --silent --max-time 2 --output /dev/null http://127.0.0.1:4377/; then
  echo "Port 4377 already in use; refusing another instance" >&2; exit 1
fi
bun run build >"$log_dir/build.log" 2>&1 || { echo "Acceptance build failed" >&2; exit 1; }
bun run preview -- --host 127.0.0.1 --port 4377 --strictPort >"$log_dir/preview.log" 2>&1 &
pid=$!
for attempt in $(seq 1 40); do
  if ! kill -0 "$pid" 2>/dev/null; then echo "Acceptance preview stopped" >&2; exit 1; fi
  if curl --fail --silent --max-time 2 --output /dev/null http://127.0.0.1:4377/; then
    # Inherit the operator's protected stdin; do not put fixture passwords in argv, logs, or env.
    bun scripts/hr-session-acceptance.mjs --staging
    exit 0
  fi
  sleep 1
done
echo "Acceptance preview unavailable" >&2
exit 1

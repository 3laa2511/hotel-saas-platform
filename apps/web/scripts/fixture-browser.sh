#!/usr/bin/env bash
# Component regressions for retired fixture providers. No live app files are modified.
set -euo pipefail
: "${RUNNER_TEMP:?}" "${GITHUB_WORKSPACE:?}"
root=$(realpath "$GITHUB_WORKSPACE")
sandbox=$(mktemp -d "$(realpath "$RUNNER_TEMP")/hotel-move.XXXXXX")
[[ "$sandbox" != "$root"/* ]] || exit 1
cleanup() {
  if [[ -n "${pid:-}" ]]; then kill "$pid" 2>/dev/null || true; wait "$pid" || true; fi
  rm -rf -- "$sandbox"
}
trap cleanup EXIT
base=a1d3f0b0331c36bb7a9e5976c5837bf03fd5caf5
git -C "$root" archive HEAD apps/web | tar -x -C "$sandbox"
cd "$sandbox/apps/web"
git -C "$root" show "$base:apps/web/vite.config.ts" >vite.config.ts
# Only supply the retired test host and view adapters. Business modules, guards,
# services and API routes under test come from HEAD.
for view in routes/__root routes/guest-directory routes/people-access routes/folios routes/reports routes/cashier-shift routes/procurement components/shell/app-shell; do
  git -C "$root" show "$base:apps/web/src/$view.tsx" >"src/$view.tsx"
done
# The public product homepage has its own shell; the retired component host uses
# the last preview overview adapter instead, as it did before public launch.
git -C "$root" show "d99bd31ae3bf986f7ae78a94dfb847c513b8e63a:apps/web/src/routes/index.tsx" >src/routes/index.tsx
unset HOTEL_DATABASE_URL DATABASE_URL
case "$1" in
  move) port=4174; node scripts/seed-room-move-browser.mjs "$PWD";;
  portfolio) port=4173;;
  *) exit 2;;
esac
bun install --frozen-lockfile
bun run build
HOST=127.0.0.1 PORT="$port" node .output/server/index.mjs >"$sandbox/app.log" 2>&1 &
pid=$!
for attempt in {1..60}; do
  kill -0 "$pid" || { cat "$sandbox/app.log"; exit 1; }
  if curl --fail --silent "http://127.0.0.1:$port/" >/dev/null; then
    if [[ "$1" = move ]]; then
      node scripts/room-move-browser.mjs
    else
      node scripts/group-journey-browser.mjs
      node scripts/frontend-acceptance-browser.mjs
    fi
    exit 0
  fi
  sleep 1
done
cat "$sandbox/app.log"
exit 1

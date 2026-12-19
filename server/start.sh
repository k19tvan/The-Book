#!/usr/bin/env bash
# Run inside the enn-dev container: starts Postgres (port 5308) and the API (port 5208).
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
ENV_FILE="${ENV_FILE:-$DIR/../.env}"

export NVM_DIR=/root/.nvm
# shellcheck disable=SC1091
. "$NVM_DIR/nvm.sh"

pg_ctlcluster 14 main start 2>/dev/null || true

set -a
# shellcheck disable=SC1090
. "$ENV_FILE"
set +a

cd "$DIR"
[ -d node_modules ] || npm install --omit=dev
pkill -f "node index.mjs" 2>/dev/null || true
nohup node index.mjs >> "$DIR/../api.log" 2>&1 &
echo "book-api started (pid $!)"

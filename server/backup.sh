#!/usr/bin/env bash
# Run inside the enn-dev container. Dumps the DB to the NFS backups folder, keeps 14 files.
set -euo pipefail
DIR="$(cd "$(dirname "$0")" && pwd)"
set -a; . "$DIR/../.env"; set +a
OUT="$DIR/../backups/bookdb-$(date +%F-%H%M).sql.gz"
pg_dump "$DATABASE_URL" | gzip > "$OUT"
ls -1t "$DIR/../backups"/bookdb-*.sql.gz | tail -n +15 | xargs -r rm --
echo "wrote $OUT"

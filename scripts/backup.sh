#!/bin/bash
# pg_dump backup. Requires DATABASE_URL / PGHOST etc. in the environment.
set -euo pipefail
mkdir -p backups
pg_dump "$DATABASE_URL" > "backups/lpa-$(date +%Y%m%d-%H%M%S).sql"
echo "Backup written to backups/"

#!/bin/bash
# Restore a dump: ./scripts/restore.sh backups/lpa-YYYYMMDD-HHMMSS.sql
# Restore to a STAGING database first and smoke-test before production use.
set -euo pipefail
if [ -z "${1:-}" ]; then echo "Usage: $0 <dump.sql>"; exit 1; fi
psql "$DATABASE_URL" < "$1"
echo "Restore complete. Run: npm run prisma:deploy"

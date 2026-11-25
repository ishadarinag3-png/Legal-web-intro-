# Independent Deployment — Legal Practice Academy v1.4.0

What it takes to run this code independently of Muse, and what is still
missing. **Documentation only** — no architectural migration was made
in Phase 1D; the code is unchanged in how it deploys.

## What this code needs (requirements)

| Requirement | Detail |
|---|---|
| Runtime | Node.js 20+ |
| Database | PostgreSQL 15+ (Prisma 6, `DATABASE_URL`) |
| Secrets | `SESSION_SECRET` (`openssl rand -hex 32`), `CRON_SECRET` |
| Build | `npm install`, `npx prisma migrate deploy`, `npm run build`, `npm start` behind HTTPS |
| Scheduler | A cron job / host scheduler calling `POST /api/cron/publish-due` with `x-cron-secret: $CRON_SECRET` every 5–15 minutes |
| Storage | A directory for `./uploads` (or an S3-compatible bucket — see “Missing” below) |
| Backups | `pg_dump` on a schedule (`npm run db:backup`) **plus** a copy of `./uploads` |

## Steps (happy path)

```bash
git clone <repo> && cd <repo>
cp .env.example .env        # fill in DATABASE_URL, SESSION_SECRET, CRON_SECRET — never commit .env
npm install
npx prisma migrate dev      # generates the authoritative migrations (the SQL in the repo is hand-written)
npm run prisma:seed         # structural seed only: 1 site setting, 11 modules, 6 nav items, 1 Home page
npm run typecheck && npm test && npm run build
npm start                   # behind HTTPS, e.g. behind nginx/Caddy
# cron: */5 * * * * curl -s -X POST -H "x-cron-secret: $CRON_SECRET" https://your-domain/api/cron/publish-due
```

Then open `/admin/setup`, create the Super Admin (no default
credentials), sign in at `/admin/login`, enrol TOTP MFA and test it
with a real authenticator app, create a stored backup and confirm it
downloads, and confirm a private file is not reachable without signing
in. The full release checklist is in Settings → Deployment &
Configuration in the app.

## What is already in place for independence

- **Zero Muse dependencies.** No Muse SDK, API, or import anywhere in
  the tree (see `docs/MUSE_DEPENDENCIES.md`). Nothing in the code
  calls a hosted service.
- **Self-contained auth.** bcrypt passwords, hashed session tokens,
  TOTP via `otplib` — no external identity provider.
- **Ordinary stack.** Next.js 15, React 19, Prisma 6/PostgreSQL,
  Tailwind 3 — all standard, hostable anywhere Node runs.
- **No separate backend service.** Route Handlers run in the same
  Next.js process; no queue, cache, search engine, or third-party API
  is required.
- **Documented operations.** `ADMIN_MANUAL.md`, the in-app manual,
  README deployment notes, `scripts/backup.sh` / `scripts/restore.sh`.

## What is still missing for a production-grade independent deployment

1. **S3-compatible storage is not wired.** The `S3_*` env vars are
   placeholders only. Today uploads land on local disk (`./uploads`),
   which does not scale, is not replicated, and is lost with the
   server unless backed up. Wiring an S3 client is a future phase, not
   Phase 1D.
2. **No scheduler is bundled.** Scheduled publishing needs an external
   cron trigger (see above). Without it, scheduled items publish late
   or only when the site loads.
3. **No production deployment configuration is shipped.** No
   Dockerfile, no docker-compose, no reverse-proxy config, no systemd
   unit, no CI pipeline. The operator must supply these.
4. **No malware scanning** on uploads.
5. **No rate limiting / WAF / CAPTCHA** beyond the per-account login
   lockout. A production deployment should add these at the proxy.
6. **No monitoring, logging pipeline, or error reporting** is bundled.
   Application logs go to stdout; there is no alerting.
7. **Migrations are hand-written** and must be regenerated with
   `prisma migrate dev` before first production use.
8. **TOTP MFA is unproven** until tested with a real authenticator
   app; **typecheck/tests/build were not run in this build** (npm
   registry unreachable) — run them after cloning, on the deployment
   machine or in CI, before going live.
9. **No staging environment is defined.** Backup restores should be
   rehearsed on staging first (the manual says so); nothing automates
   that.

## What is NOT needed

- No Muse account, workspace, or subscription is needed to run this
  code.
- No licence, payment provider, email service, CDN, or analytics
  service is required.
- No data migration from the hosted app is bundled: to move content
  off the hosted deployment, export it from the hosted app (JSON
  export / stored backups) and import it here — remembering that JSON
  backups carry no file bytes, so uploads must be copied separately.

## Honest status

This code is **deployable independently in principle and has never
been deployed independently in practice** (in this build or, as far as
the records show, before it). The first independent deployment should
be treated as a first deployment: staging first, run the full
verification suite, rehearse a backup restore, and only then point
real users at it. Do not declare it production-ready on the basis of
this document alone.

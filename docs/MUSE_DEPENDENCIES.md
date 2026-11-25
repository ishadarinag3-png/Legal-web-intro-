# Muse Dependencies — Legal Practice Academy v1.4.0

What this code depends on from Muse, and what the hosted application
depends on. Short answer for this repository: **nothing**. The detail is
below, because the hosted app and this code are not the same deployment.

## This repository: zero Muse dependencies

This code is plain Next.js 15 / React 19 / TypeScript / Tailwind CSS 3 /
Prisma 6 / PostgreSQL, with `bcryptjs` and `otplib` from npm. It contains:

- No Muse SDK, no Muse API calls, no Muse imports.
- No reference to any Muse service, endpoint, token, or workspace.
- No hosted-runtime-only module. Every import is either a relative
  source file, `next`/`react`, or a named npm package in `package.json`.

It can be developed and deployed independently wherever Node.js 20+ and
PostgreSQL 15+ run. See `docs/INDEPENDENT_DEPLOYMENT.md`.

## The hosted application: what Muse provides

The application this code was reconstructed from runs on Muse
infrastructure. The following are provided by that hosting environment
and are **not** part of this repository:

| Area | What Muse provides to the hosted app | Equivalent needed independently |
|---|---|---|
| Hosting / deployment | Builds, hosts and serves the app; no server of the owner's own | Any Node.js host (VPS, PaaS, container) running `next start` behind HTTPS |
| Database | Provisioned PostgreSQL, with the app's data stored in it | Self-managed PostgreSQL 15+ (see `docs/INDEPENDENT_DEPLOYMENT.md`) |
| File storage | Provisioned object/blob storage; files served by blob URL | Local disk (`./uploads`, dev-only) or an S3-compatible bucket — **not yet wired**: the `S3_*` env vars are placeholders only |
| Scheduling | A scheduled job that calls the publish-due endpoint every 15 minutes | A cron job / host scheduler calling `POST /api/cron/publish-due` with `x-cron-secret` |
| Authentication (hosting) | The owner's Muse workspace sign-in was the original Phase 1A admin gate (since replaced in-app by the Super Admin password) | Nothing — the in-app Super Admin auth is self-contained |
| Backups (hosted) | Hosted environment's own data durability | `pg_dump` (`npm run db:backup`) plus a copy of `./uploads`, on your own schedule |

## Authentication

- **In-app auth is fully self-contained:** bcrypt password hashes in
  the `User` table, SHA-256-hashed random session tokens in the
  `Session` table, an httpOnly cookie, 12-hour expiry, lockout after 5
  failed sign-ins, TOTP via `otplib`. No external identity provider,
  no Muse login, no OAuth.
- The only historical Muse link is that Phase 1A originally gated the
  admin area on the owner's Muse workspace sign-in. That was replaced
  by the Super Admin password in the limits fix, and no trace of it
  remains in this code.

## Database

- The hosted database is provisioned and managed by Muse; the schema,
  migrations and seed in `prisma/` are ordinary Prisma/PostgreSQL and
  carry no Muse-specific syntax. The only caveat is that the migration
  SQL files are hand-written equivalents — generate the authoritative
  migrations with `prisma migrate dev`.

## File storage

- Hosted: files live in provisioned storage and are served as blob
  URLs through the authenticated file route.
- This code: files live under local `./uploads` and are served by
  `GET /api/files/[id]` after the same auth/visibility check. The
  privacy rules are identical; the storage backend is not.

## Scheduling

- Hosted: a Muse scheduled job (`space-legal-practice-academy-
  publish-due`, every 15 minutes) plus checks on site load.
- This code: the same `publishDue()` logic and the same
  `/api/cron/publish-due` endpoint, but **no scheduler is bundled**.
  Independent deployment must supply the trigger.

## Deployment and backend services

- There is no separate backend service, queue, cache, search engine,
  or third-party API in either deployment. The “backend” is Next.js
  Route Handlers in the same process as the frontend.
- No CDN, email service, payment provider, or analytics is used or
  required. No AI service is integrated.

## What would break if Muse disappeared tomorrow

Nothing in this repository would break: it does not call Muse. What
would be lost is the **hosted deployment itself** — the running app,
its database, its stored files, and its scheduled job — unless the
owner has exported the data (JSON export / stored backups / `pg_dump`)
and the uploads, and redeployed this code independently.

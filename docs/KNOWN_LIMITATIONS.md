# Known Limitations — Legal Practice Academy v1.4.0 (Phase 1D)

Honest list of what this code does not do, does not verify, or only
partially does. Nothing here is a surprise to be discovered in
production — if it is listed, it is known.

## Backup restore is partial, not a full restore

- A stored JSON backup carries metadata and references only — **no file
  bytes**. Attachments come back unattached; keep the original uploads
  separately.
- Links are re-established only where both ends exist with matching IDs.
- A trashed record is restored in place with its original ID (including
  trashed modules, chapters and lessons); a missing record is recreated
  with its original ID as a DRAFT; an existing live record is skipped,
  never overwritten; a repeat restore is idempotent.
- Feature-module configuration in a backup is not restored (modules are
  code configuration, not content).
- For a true full backup use `pg_dump` (`npm run db:backup`).

## Authentication and uploads — untested paths

- **TOTP MFA** is implemented (enrol/verify via `/api/auth/mfa`) but has
  never been tested with a real authenticator app, in the hosted app or
  in this code. Do not rely on it until that test is done.
- **Chunked (multi-part) uploads are not implemented in this code.**
  Single upload/replace requests handle files up to 25 MB. The hosted
  app's chunked upload flow was not replicated here, and its assembly
  path was not re-tested in hosted Phase 1D either.
- **No malware scanning.** Files are validated by content type (magic
  bytes) and are private by default; that is the whole of the defence.
- **Drag-and-drop block reorder** is implemented but was never exercised
  with a pointer in either environment; the ↑/↓ buttons are the tested
  fallback.

## Storage and deployment

- **S3 storage is placeholders only** — the `S3_*` env vars are not
  wired to an S3 client. Uploads are stored on local disk under
  `./uploads`. Local disk is dev-only storage; it does not scale, is not
  replicated, and is wiped with the server unless you back it up.
- **Scheduled publishing needs an external trigger.** This code ships
  `POST /api/cron/publish-due` but no scheduler. Without a cron job or
  host scheduler calling it, scheduled items will not publish on time
  (the site also checks on load).
- **`CRON_SECRET` must be set in production.** Without it, the
  publish-due endpoint is callable by anyone (it can only publish items
  that are already scheduled, but that is still an unauthenticated
  trigger).
- **Migrations are hand-written.** The SQL in `prisma/migrations/` is a
  reviewed hand-written equivalent. Run `prisma migrate dev` to generate
  the authoritative migrations from the schema before relying on them.

## Verification gaps in this build

- `npm install` could not run in the build sandbox (npm registry
  unreachable), so **typecheck, tests, lint and production build did not
  run here**. Run `npm install && npm run typecheck && npm test &&
  npm run build` after cloning, where the registry is reachable.
- No database was available, so Prisma migrate/seed, admin setup,
  uploads, import, backup restore and scheduled publishing were **not
  executed end-to-end in this code**. Pure-function logic (backup
  planning, file-access rules, search filtering) was executed in a
  Node harness; everything else was verified by code review only.
- The in-page confirmation dialogs and focus behaviour were not
  exercised in a browser in this build.
- The hosted app's Phase 1D sandbox verification does not transfer to
  this code: this is a reconstruction, and the two were never run
  side-by-side. See `docs/FEATURE_PARITY.md` for the per-feature
  comparison.

## Content and scope

- **Libraries start empty.** No courses, case-law citations, statutes,
  judgments, procedures or drafting content are included. Content is
  added manually by the administrator.
- **Bilingual preparation only.** English + Punjabi (Gurmukhi)
  architecture is prepared; translations must be entered manually. No
  automatic translation is used anywhere.
- No payments, certificates, exam simulators, or AI features.
- A module toggle only controls a module that exists in code; it cannot
  create new functionality.
- Verification status (`UNREVIEWED` / `VERIFIED`) is never set
  automatically — only a human reviewer may mark content VERIFIED.

# Security Status — Legal Practice Academy v1.4.0 (Phase 1D)

Current security posture of this codebase, what was fixed in Phase 1D,
what was verified (and how), and what remains open. This document is a
status report, not a guarantee — see “What was NOT verified”.

## What Phase 1D fixed

1. **Private-file exposure (was: any caller could list private files
   with download links, in the hosted app).** Fixed in this code by a
   new `GET /api/files` list endpoint with server-side enforcement:
   admins see all files; anyone else sees PUBLIC files only; only
   PUBLIC files carry a download link; the internal storage key is
   never returned. Rules are pure functions in `src/lib/files.ts`
   (`canListFile`, `canDownloadFile`, `publicFileView`) and are covered
   by unit tests that were executed in a Node harness in this build.
   Single-file download (`GET /api/files/[id]`) was already gated and
   still is.
2. **Admin-data exposure (was: draft/trash/revision/user/audit data
   returned without a valid admin session, in the hosted app).** Fixed
   by gating the affected reads: `GET /api/lessons` is public-only by
   default (`?all=1` is admin-only); `GET /api/menus` returns visible
   items only to non-admins; `GET /api/modules` returns enabled+visible
   modules only to non-admins; drafting revision history is included
   only for admins; draft lesson/judgment link endpoints return 401
   unless the parent is PUBLISHED or the caller is an admin; all
   admin-only reads (data-status, backups, export, revisions, menu
   snapshots, file links, trash restore) require `requireRole`.
   Verified by code review only — not executed against a live server
   in this build.
3. **Unauthenticated search (was: `?public=0` returned drafts to
   anyone).** Fixed: `GET /api/search` forces public-only unless the
   caller has a valid admin session. The filtering logic was executed
   in the Node harness.
4. **Broken confirmations (was: 14 `window.confirm` dialogs that did
   nothing, in the hosted app).** This codebase contains zero
   `window.confirm` / `window.alert` calls (grep-verified). Destructive
   actions (delete a page block, restore from Trash, delete a stored
   backup) are gated by the accessible in-page dialog in
   `src/components/ConfirmDialog.tsx`. Not exercised in a browser in
   this build.

## Controls already in place (Phases 1A–1C, preserved)

- **Authentication:** bcrypt passwords (cost 12); random 32-byte
  session tokens stored SHA-256-hashed; httpOnly, `sameSite=lax`
  cookie (secure in production); 12-hour expiry; no default
  credentials; first-installation setup refuses to re-run.
- **Lockout:** 15-minute lockout after 5 consecutive failed sign-ins
  (`failedAttempts` / `lockedUntil` on `User`).
- **Authorization:** every mutating API route requires a role via
  `requireRole`; the admin layout redirects unauthenticated visitors
  to `/admin/login`; security headers (`X-Content-Type-Options:
  nosniff`, `X-Frame-Options: DENY`) in `src/middleware.ts`.
- **TOTP MFA:** enrol/verify via `otplib` (`/api/auth/mfa`); a TOTP
  secret is only honoured after a verified code. Secrets are stored
  AES-256-GCM-encrypted with `TOTP_ENCRYPTION_KEY` (see
  `src/lib/totp.ts`; the key is listed in `.env.example` alongside
  `AUTH_SECRET` and must be rotated like it if exposed).
  **Untested with a real authenticator app — do not rely on it until
  tested.**
- **Uploads:** content-checked by magic bytes (PDF/DOCX/TXT/MD/
  JPG/PNG/WebP only), 25 MB default limit, private by default.
- **Backups:** stored backups are admin-only; restore requires the
  typed confirmation `RESTORE`; restore never overwrites live records.
- **Audit:** admin actions are written to `AuditLog` with actor and
  timestamp; the audit trail is admin-only.
- **Secrets:** none in this repository. `.env.example` contains
  placeholders only; `.gitignore` excludes `.env`, `node_modules/`,
  `uploads/`, `backups/`, build output and database files. Secret scan
  in this build: full-tree grep for passwords, hashes, API keys,
  database credentials, session tokens, cookies, TOTP secrets and
  recovery codes — **none found** (see the completion report for the
  exact patterns).

## What was verified in this build

- Executed pure-function harness (Node type-stripping) for
  `src/lib/backup.ts`, `src/lib/files.ts`, `src/lib/search.ts` — all
  assertions passed (backup planning + idempotency, file-access rules,
  public-only search filtering).
- Contrast ratios computed: accent button 9.02:1, amber warning 8.15:1.
- `node --check` on `next.config.mjs` / `postcss.config.mjs`; JSON
  parse of `package.json` / `tsconfig.json`.
- Full-tree secret grep, binary/null-byte scan, `window.confirm` /
  `window.alert` grep.

## What was NOT verified

- `npm install` failed (registry unreachable), so **typecheck, tests,
  lint and production build did not run**. The vitest suite exists but
  was not executed here.
- No database was available: no end-to-end test of login, lockout,
  MFA, upload, import, backup restore, or scheduled publishing in
  this code.
- No browser run: confirmation dialogs, focus behaviour, and the
  admin UI flows were not exercised in a browser.
- No penetration test, dependency audit (`npm audit` needs the
  install), or review of transitive dependencies has been done.

## Remaining vulnerabilities and risks

1. **TOTP MFA untested with a real authenticator app** — the highest-
   priority open item. Until tested, treat MFA as unproven.
2. **No malware scanning** on uploads; content-type validation and
   private-by-default storage are the only defences.
3. **`CRON_SECRET` unset = unauthenticated publish trigger.** In
   production it must be set; the endpoint can otherwise be called by
   anyone (it can only publish already-scheduled items, but it is
   still an unauthenticated trigger).
4. **Local-disk file storage** (`./uploads`) has no replication or
   access control beyond the application; a server compromise or disk
   loss exposes/loses files. S3 is not wired.
5. **Hand-written migrations** — a mistake in the SQL would only be
   caught by `prisma migrate dev` / a staging deploy.
6. **No rate limiting** on the login endpoint beyond the 5-attempt
   lockout; no CAPTCHA. The lockout is per-account, not per-IP.
7. **Dependency risk unassessed** — no `npm audit` run was possible in
   this build; run it after cloning and review the results.
8. **Backup restore is partial by design** — a JSON backup cannot
   recover file bytes; an operator who relies on it alone will lose
   attachments. Use `pg_dump` plus a copy of `./uploads`.

## If a credential is ever exposed

Rotate it immediately (database password, `SESSION_SECRET`,
`AUTH_SECRET`, `TOTP_ENCRYPTION_KEY`, `CRON_SECRET`, S3 keys); invalidate all sessions (delete `Session`
rows); do not just delete the file from the repo — Git history keeps
it. No credential has been found in this repository's history as
reviewed in this build, but this code's history on GitHub should be
checked the same way before first production use.

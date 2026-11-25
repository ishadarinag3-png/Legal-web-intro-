# Feature Parity — Hosted Application vs This Reconstructed Code

Version 1.4.0 (Phase 1D), 2026-11-25.

## How to read this matrix

This code is a **reconstruction** of the Muse-hosted application, rebuilt
from the local Phase 1B+1C source plus the written Phase 1D feature
descriptions. It is **not** a byte-identical copy of the hosted app, and
this matrix does **not** claim exact synchronization or functional
equivalence. The hosted column is based on the hosted app's own Phase
1A–1D completion reports (each verified in the hosted sandbox at the
time); the reconstructed column is based on a code review of this
repository plus the checks listed in “Verification evidence” below.

**Classification (exactly one per feature, for the reconstructed code):**

- **Implemented and tested** — present in this code AND verified by an
  executed check in this build (pure-function harness, static check, or
  computed value). See “Verification evidence”.
- **Implemented but not tested** — present in this code with matching
  logic, but no executed test, database run, or browser run in this
  build (no `npm install` succeeded, so vitest/typecheck/build did not
  run — see Verification evidence).
- **Partially implemented** — present in a reduced or placeholder form.
- **Missing** — in the hosted app but absent from this code.
- **Dependent on Muse infrastructure** — the feature as it runs in the
  hosted app depends on Muse hosting/provisioning; this code carries no
  such dependency and needs an external equivalent (see
  `docs/MUSE_DEPENDENCIES.md`).

**Counts (reconstructed code, 55 features):** Implemented and tested: 7 ·
Implemented but not tested: 44 · Partially implemented: 2 · Missing: 1 ·
Dependent on Muse infrastructure: 1 (a hosted-side row; this code has
zero Muse dependencies — see `docs/MUSE_DEPENDENCIES.md`).

## Verification evidence (this build)

- Executed: pure-function harness run with Node's built-in TypeScript
  type-stripping against `src/lib/backup.ts`, `src/lib/files.ts` and
  `src/lib/search.ts` (see “Tests executed” in the completion report):
  `classifyRestore`, `collectTreeIds`, `canListFile`,
  `canDownloadFile`, `publicFileView`, `searchAcademy` public-only
  filtering — all assertions passed.
- Executed: `node --check` on `next.config.mjs` /
  `postcss.config.mjs`; JSON parse of `package.json` / `tsconfig.json`;
  contrast ratios computed (accent button 9.02:1, amber warning 8.15:1);
  full-tree secret grep (none found); binary/null-byte scan (none);
  `window.confirm` / `window.alert` grep (zero occurrences).
- NOT executed: `npm install` (registry unreachable — ECONNRESET), so
  `npm run typecheck`, `vitest`, `next lint` and `next build` did not
  run; no database was available, so Prisma migrate/seed, admin setup,
  uploads, import, backup restore and scheduled publishing were not
  executed end-to-end in this code.

## Phase 1A — Foundation

| Feature | Hosted app | This code | Classification | Difference |
|---|---|---|---|---|
| Public site (home, courses, case-law, procedures, drafting, search) | Implemented, sandbox-verified | Present, published-only server components | Implemented but not tested | None known; public pages re-checked by code review |
| Admin dashboard (overview, counts, recent changes) | Implemented | Present (`src/app/admin/page.tsx`) | Implemented but not tested | None known |
| Page builder (8 templates, 8 block types, desktop/mobile preview) | Implemented | Present (`PageBuilder.tsx`) | Implemented but not tested | Preview is desktop/mobile via layout, not a separate preview mode in this code |
| Course → Module → Chapter → Lesson builder | Implemented | Present, 16 lesson sections | Implemented but not tested | None known |
| Judgment manager (23 fields, filters) | Implemented | Present | Implemented but not tested | None known |
| Court procedures library | Implemented | Present (9 empty categories) | Implemented but not tested | None known |
| Drafting library with versioning | Implemented | Present | Implemented but not tested | None known |
| File manager (content-checked uploads) | Implemented | Present (`src/lib/files.ts`, upload/replace routes) | Implemented but not tested | Storage differs: hosted uses provisioned storage, this code uses local `./uploads` |
| Module registry (11 modules) | Implemented | Present | Implemented but not tested | None known |
| Menu editor | Implemented | Present | Implemented but not tested | None known |
| Revisions + trash recovery | Implemented | Present | Implemented but not tested | None known |
| JSON export and backup | Implemented | Present | Implemented but not tested | None known |
| Super Admin first-installation setup (no defaults) | Implemented, sandbox-verified | Present (`/api/auth/setup`, refuses re-run) | Implemented but not tested | None known |
| TOTP MFA (otplib enrol/verify) | Implemented, never tested with a real authenticator app | Present, same endpoints | Implemented but not tested | Same untested status in both |
| 12-hour sessions, lockout after 5 failures | Implemented, sandbox-verified | Present (`src/lib/auth.ts`) | Implemented but not tested | None known |
| Uploads up to 25 MB | Implemented (chunked in hosted app) | Single-request uploads up to 25 MB; **no chunked upload flow** | Partially implemented | Chunked (multi-part) upload flow is Missing in this code |
| Drag-and-drop block reorder (+ ↑/↓ buttons) | Implemented, not exercised with a pointer | Present in `PageBuilder.tsx` | Implemented but not tested | Same untested-with-pointer status |
| Automatic scheduled publishing | Implemented (hosted cron every 15 min) | Route + `publishDue()` present; needs an external cron trigger | Dependent on Muse infrastructure | Hosted cron is a Muse scheduled job; this code ships the endpoint only |
| Seed: structural only, libraries empty | Implemented | Present (`prisma/seed.ts`) | Implemented but not tested | None known |
| English + Punjabi (Gurmukhi) preparation | Architecture prepared; translations manual | Same (`src/lib/i18n.ts`, `*Pa` fields) | Partially implemented | No translated content exists in either; translation is a manual admin task |

## Phase 1B — Content systems polish

| Feature | Hosted app | This code | Classification | Difference |
|---|---|---|---|---|
| Two-way judgment links (lesson ↔ procedure ↔ template, one record, deduplicated) | Implemented, sandbox-verified | Present (join tables + `dedupeIds`) | Implemented but not tested | None known |
| All 16 lesson sections, empty hidden | Implemented | Present (`LESSON_SECTIONS`, `LessonSections`) | Implemented but not tested | None known |
| True student-view course preview (DRAFT watermark, breadcrumbs, navigation) | Implemented, sandbox-verified | Present (`GET /api/courses/[id]/preview`) | Implemented but not tested | None known |
| Draft chapters/modules stay private (server-side) | Implemented, sandbox-verified | Present (module + chapter + lesson status filters) | Implemented but not tested | None known |
| Judgment detail (23 fields, unreviewed warning) | Implemented | Present | Implemented but not tested | None known |
| Procedure detail (numbered steps, documents, last-checked) | Implemented | Present | Implemented but not tested | None known |
| Template detail (placeholders, references, version history) | Implemented | Present | Implemented but not tested | None known |
| Search with relationship context (both directions) | Implemented, sandbox-verified | Present (`src/lib/search.ts`) | Implemented and tested | Public-only filtering executed in the harness; full search index needs a database |
| 12-hour sessions + lockout (aligned with hosted) | Implemented | Present | Implemented but not tested | None known |

## Phase 1C — Administrator independence

| Feature | Hosted app | This code | Classification | Difference |
|---|---|---|---|---|
| Draft/published page separation (live snapshot) | Implemented, sandbox-verified | Present (`publishedSnapshot`, Publish promotes draft) | Implemented but not tested | None known |
| Revision before/after comparison + timeline | Implemented | Present (`src/lib/revisions.ts`, `GET /api/revisions/[id]`) | Implemented but not tested | None known |
| Menu validation + check-all-links audit | Implemented, sandbox-verified | Present (`src/lib/nav.ts`) | Implemented but not tested | None known |
| Menu snapshot restore | Implemented, sandbox-verified | Present | Implemented but not tested | None known |
| Media manager: metadata edit, filters, replace preserving history | Implemented, sandbox-verified | Present (`FileRevision`, replace route) | Implemented but not tested | None known |
| File linking/unlinking (safe unlink) | Implemented, sandbox-verified | Present (`FileLink`, links route) | Implemented but not tested | None known |
| Validated import: preview, all-or-nothing rollback, drafts, duplicates skipped | Implemented, sandbox-verified | Present (`src/lib/importer.ts`) | Implemented but not tested | None known |
| Stored backups (download/delete, typed-confirmation restore) | Implemented, sandbox-verified | Present | Implemented but not tested | None known |
| Settings & Data: live data status | Implemented | Present (`GET /api/data-status`) | Implemented but not tested | None known |
| Trash restore for procedures/templates/lessons | Implemented | Present (`POST /api/trash/restore`) | Implemented but not tested | None known |
| Module-level draft privacy (`CourseModule.status`) | Implemented | Present | Implemented but not tested | None known |

## Phase 1D — Verification and Release (v1.4.0)

| Feature | Hosted app | This code | Classification | Difference |
|---|---|---|---|---|
| Private files enforced private server-side | Fixed in 1D: any caller could previously list private files with download links | `GET /api/files` list added; private files invisible to non-admins, no download link, storage key never returned | Implemented and tested | This code had **no** list endpoint before 1D (admin page read the DB directly), so the hosted leak did not exist here in the same form; the 1D rule is now implemented and unit-tested as pure functions |
| Draft/trash/revision/user/audit data not returned without admin session | Fixed in 1D: data previously leaked without a session | Lessons/menus/modules/drafting-revisions/draft-link endpoints gated; admin-only reads require `requireRole` | Implemented but not tested | Route-level gating reviewed in code; not executed against a live server in this build |
| Unauthenticated search forced public-only | Fixed in 1D | `GET /api/search` forces public-only unless admin session | Implemented and tested | `searchAcademy` public-only filtering executed in the harness |
| 14 `window.confirm` dialogs replaced with in-page confirmations | Fixed in 1D: 14 dialogs replaced | `ConfirmDialog.tsx` + `AdminActions.tsx`; delete-block, restore-from-Trash, delete-backup gated in-page; zero `window.confirm`/`window.alert` in tree (grep-verified) | Implemented but not tested | The 1B+1C clean code contained **zero** `window.confirm` calls (destructive actions had no confirmation at all in the UI); the hosted app's 14 dialogs were a hosted-only artifact. This code now has working in-page confirmations where destructive actions exist |
| Gold-button / keyboard-focus contrast | Fixed in 1D | No gold buttons exist in this code; accent button 9.02:1, amber warning 8.15:1 (computed); `:focus-visible` outlines + skip link added | Implemented and tested | Contrast ratios computed in this build; focus behaviour not exercised in a browser |
| Backup restore re-establishes judgment links | Fixed in 1D | Present (lesson/procedure/template links + file links) | Implemented and tested | Link-planning logic (`classifyRestore`) executed in the harness; full restore not executed against a database |
| Backup restore recreates trashed lessons (same ID) | Fixed in 1D | Present (tree restore: modules → chapters → lessons, in place or recreated with original ID as DRAFT) | Implemented and tested | `collectTreeIds` + classify planning executed in the harness; full restore not executed against a database |
| Repeat restore idempotent (never overwrites) | Fixed in 1D (restore 0, skip 8 in hosted check) | Present (`classifyRestore` skip logic) | Implemented and tested | Idempotency planning executed in the harness |
| Deployment & Configuration section in Settings | Added in 1D | Present (Settings page + README + `docs/INDEPENDENT_DEPLOYMENT.md`) | Implemented but not tested | Content reviewed, not rendered in a browser |
| Exact backup-restore limits statement | Added in 1D | Present (Settings page, README, `BACKUP_RESTORE_LIMITS`) | Implemented but not tested | Wording updated for 1D (trashed restored in place; missing recreated with original ID) |
| Completed administrator manual | Added in 1D | Present (`ADMIN_MANUAL.md` + in-app manual) | Implemented but not tested | None known |
| Troubleshooting guidance | Added in 1D | Present (Settings page + `ADMIN_MANUAL.md` §11) | Implemented but not tested | None known |
| Core-flow end-to-end testing | Done in hosted sandbox in 1D | Not run in this build (no database, npm unreachable) | Implemented but not tested | **This is the largest verification gap**: hosted 1D is sandbox-verified; this code is code-reviewed only |
| Chunked-upload assembly re-test | Not re-tested in hosted 1D either | Not present in this code at all | Missing | Hosted app has a chunked upload flow; this code has single-request uploads only (up to 25 MB) |
| TOTP MFA re-test with real authenticator | Not re-tested in hosted 1D either | Endpoints present, untested | Implemented but not tested | Same status in both |

## Differences summary (hosted vs this code)

1. **Chunked uploads:** hosted app has a multi-part upload flow; this code does not (single requests up to 25 MB). Largest functional gap.
2. **File storage:** hosted uses provisioned storage with blob URLs; this code stores uploads under local `./uploads`. S3 env vars are placeholders in both.
3. **Scheduling:** hosted publishing is driven by a Muse cron job (every 15 min); this code ships the `/api/cron/publish-due` endpoint and needs an external trigger.
4. **Confirm dialogs:** hosted had 14 broken `window.confirm` dialogs; this clean code had none — it had no confirmations at all. Both now use in-page confirmations, but the wiring points differ (hosted: 14 call sites replaced; this code: 3 destructive actions gated).
5. **Private-file leak:** the hosted 1D fix closed a real list leak; this code never had a public list endpoint, so the equivalent protection is the new `GET /api/files` with server-side rules.
6. **Verification depth:** hosted 1D was verified end-to-end in a sandbox with a database; this code was verified by code review + pure-function harness only (no DB, no `npm install`).
7. **Version numbering:** hosted data-status reported 1.3.0 at Phase 1C and 1.4.0 at 1D; this code went 1.2.0 (combined 1B+1C) → 1.4.0 (1D). The 1.3.0 step exists only in the hosted app.
8. **No other known functional differences.** Everything else in Phases 1A–1C is present with matching logic as far as code review can establish; see the per-feature rows above.

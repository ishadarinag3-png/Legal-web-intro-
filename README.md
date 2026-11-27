# Legal Practice Academy

Admin-controlled legal education platform for Indian junior advocates — practical litigation, court ministerial procedures, civil and criminal practice, drafting, evidence, examination-in-chief, cross-examination, courtroom advocacy, legal research and case-law analysis.

**Stage 2 v1.5.0 — Owner Dashboard** (this repo): sign-in moved to the maintained Auth.js library (next-auth v5, JWT sessions, 12 hours, lockout after 5 failures, TOTP as a second step after the password check), roles renamed to Owner / Editor / Learner (old SUPER_ADMIN / CONTENT_ADMIN / STUDENT values migrated in place), website settings (site name, logo, colours, homepage title/text) editable in the dashboard and applied to the public site from the database, Users & roles page (Owner-only role assignment), and Owner-only restore of an earlier published page version. Full walkthrough: `docs/OWNER_DASHBOARD.md`.

**Phase 1D v1.4.0 — Verification and Release**: everything in Phase 1A/1B/1C, plus the Phase 1D hardening — private files enforced private on the server (no list or download link for a caller without an admin session), draft/trash/revision/user/audit data no longer returned without a valid admin session, unauthenticated search forced to public-only, all confirmation dialogs replaced with working in-page confirmations (this codebase contains no `window.confirm` / `window.alert` calls), keyboard-focus and contrast accessibility fixes, backup restore that re-establishes judgment links and recreates trashed lessons in place with their original IDs (repeat restore is idempotent), and a Deployment & Configuration section, exact backup-restore statement, completed administrator manual and troubleshooting in Settings & Data. Sessions are 12 hours with lockout after 5 failed sign-ins.

**Libraries start empty. No courses, case-law citations, statutes or legal content are fabricated.** Content is added manually by the administrator, in the dashboard, without editing source code.

Target repo for this code: `ishadarinag3-png/Legal-web-intro-` (branch `main`).

## Stack

Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS 3, PostgreSQL via Prisma 6, Auth.js (next-auth v5) sign-in with bcryptjs passwords and JWT sessions, TOTP MFA (otplib).

## Installation

```bash
cp .env.example .env   # fill in DATABASE_URL, SESSION_SECRET and AUTH_SECRET — never commit .env
npm install
npx prisma migrate dev   # applies the Phase 1A + 1B + 1C + 1D + Stage 2 migrations (1D is a no-op marker — no schema change; Stage 2 renames roles and adds website-settings columns, preserving existing data)
npm run prisma:seed    # structural seed only: 1 site setting, 11 modules, 6 nav items, 1 Home page
npm run dev            # http://localhost:3000
```

## First-installation setup (admin)

1. Open `/admin/setup` — it creates the **one** Owner account.
2. Set a strong password (min 12 characters). There are **no default credentials**, and setup refuses to run again once any user exists.
3. Sign in at `/admin/login`. Roles: Owner, Editor, Legal Editor, Instructor, Learner. Only the Owner assigns roles and changes website settings. A Learner cannot open the dashboard at all. Full walkthrough: `docs/OWNER_DASHBOARD.md`.
4. MFA: in Settings, enrol TOTP via `POST /api/auth/mfa` (`enroll`, then `verify` with a code from an authenticator app). MFA is scaffolding — test it with an authenticator app before relying on it.

## Admin manual (summary)

- **Pages** (`/admin/pages`): create from 8 templates, add 8 block types, reorder by drag-and-drop (↑/↓ buttons as fallback), duplicate blocks, save draft, publish, schedule, restore a revision. **Draft/published separation:** saving edits the draft only — the live page is untouched until you Publish (the builder's Publish button, or PATCH `/api/pages/[id]` with `{ publish: true }`). The page list shows Live / Unpublished-edits badges. Every edit to a published page snapshots the previous version first. Revision history has a before/after field comparison (`GET /api/revisions/[id]`) and restoring snapshots the current version first; a page restore goes to draft, not live.
- **Menus** (`/admin/menus`): add / edit / reorder / hide nav items, dropdowns via parent items, external links. Destinations are validated server-side — a broken link is refused. Check all links: `GET /api/menus/validate`. A snapshot is taken automatically before every menu change; restore any previous arrangement: `POST /api/menus/snapshots/[id]/restore`.
- **Files** (`/admin/files`): PDF / DOCX / TXT / MD / JPG / PNG / WebP, validated by content (magic bytes), not extension. Private by default. Max size is `MAX_UPLOAD_MB` (default **25 MB**). File list: `GET /api/files` — admins see every file; anyone else sees PUBLIC files only, and only PUBLIC files carry a download link; the internal storage key is never returned. Inline metadata editing (description, source, folder, visibility) via `PATCH /api/files/[id]`; replace a file via `POST /api/files/[id]/replace` — the old version is preserved in revision history and the file keeps its id, so links keep working; link a file to a lesson / judgment / procedure / template / page via `POST /api/files/[id]/links`, unlink via DELETE (unlinking never deletes the file or other links).
- **Import & export** (Settings & Data): export a full JSON backup (`GET /api/export`). Import: `POST /api/import` with `{ data, preview: true }` to preview and validate first — the preview lists errors and a summary and writes nothing. Without preview, one invalid record refuses the entire file (all-or-nothing: valid records in the same file are NOT imported). Imports arrive as DRAFT, duplicates are skipped, and nothing already in the database is overwritten.
- **Backups** (`GET /api/backups`, `POST /api/backups` to create, `GET /api/backups/[id]` to download, `DELETE /api/backups/[id]` to delete): stored full-JSON backups with record counts and sizes. Restore: `POST /api/backups/[id]/restore` with `{ "confirm": "RESTORE" }`. Restore re-establishes lesson/procedure/template judgment links and file links, restores trashed modules, chapters and lessons in place with their original IDs (a missing record is recreated with its original ID as a DRAFT), and is idempotent — a repeat restore restores 0 and skips everything that already exists. **Restore is PARTIAL, not a full restore** — see Known limitations below. Live data status (version, storage, counts, enabled modules, recent data events): `GET /api/data-status`.
- **Courses** (`/admin/courses`): Academy → Course → Module → Chapter → Lesson → Topic. Lessons have all 16 optional sections (step-by-step instructions render numbered; empty sections are hidden). Link a judgment to many lessons from the lesson — do not upload duplicates. Student preview (`GET /api/courses/[id]/preview`, admin only) is a true student view with a DRAFT watermark; draft lessons are shown, draft chapters stay private and are only counted.
- **Judgments** (`/admin/judgments`): all 23 fields, filters by court / subject / year / statute / verification. Verification is never set automatically — only a human reviewer may mark VERIFIED. Uploaded files stay private until approved for publication. A judgment page lists the lessons it is used in, the procedures it supports and the templates that reference it — all from the one record. Link/unlink one judgment via `POST /api/judgments/[id]/links` (`owner`: `lesson` | `procedure` | `draft`).
- **Procedures** (`/admin/procedures`): 9 empty categories to start from (filing a civil suit, criminal application, registry scrutiny, curing defects, summons/process fees, certified copies, file inspection, record management, execution). No verified procedural instructions are included. Procedure pages show numbered workflow steps, a required-documents checklist, last-checked date and supporting judgments (`PATCH /api/procedures/[id]` with `judgmentIds`, deduplicated).
- **Drafting** (`/admin/drafting`): templates with headings, numbered paragraphs, placeholders, clauses, annotations, version history. Editing a template snapshots the previous version first, so v2 keeps a v1 history entry (`PATCH /api/drafting/[id]`). Templates link case-law references from the shared library (`judgmentIds`, deduplicated).
- **Search** (`/search`, `GET /api/search?q=…`): unified results with relationship context — e.g. a judgment result names the course and lesson it belongs to — and a link that opens the right page. Public search matches published rows only, and unauthenticated search is forced to public-only (`?public=0` is honoured only for a signed-in admin).
- **Modules** (`/admin/modules`): 11 modules, enable / disable / hide / reorder. A toggle only controls a module that exists in code.
- **Trash** (`/admin/trash`): soft-delete and restore for pages, courses, lessons, judgments, procedures and templates. Restoring asks in an in-page confirmation dialog. **Settings** (`/admin/settings`): site name, SEO, export, stored backups, data status, Deployment & Configuration, the exact backup-restore statement, and troubleshooting.
- **Confirmations:** every destructive action (delete a page block, restore from Trash, delete a stored backup) asks in an in-page confirmation dialog (`src/components/ConfirmDialog.tsx`). There are no `window.confirm` or `window.alert` calls anywhere in this codebase.

## Scheduled publishing (actually publishes)

Scheduled items are published by `POST /api/cron/publish-due` (header `x-cron-secret: $CRON_SECRET`). Phase 1B covers pages, courses, lessons, judgments, procedures and drafting templates whose `scheduledAt` has passed; a SCHEDULED item with no date is never auto-published. Run it from a cron job, e.g. every 5 minutes:

```cron
*/5 * * * * curl -s -X POST -H "x-cron-secret: $CRON_SECRET" https://your-domain/api/cron/publish-due
```

## Testing

```bash
npm run typecheck
npm test          # vitest
npm run build
```

## Backup & restore

```bash
npm run db:backup    # pg_dump to backups/ (see scripts/backup.sh)
npm run db:restore   # restore a dump (see scripts/restore.sh)
# In-app: Admin → Settings → Export full JSON backup (/api/export)
# In-app stored backups: POST /api/backups to create, GET /api/backups/<id> to download,
# POST /api/backups/<id>/restore with { "confirm": "RESTORE" } to restore.
```

**JSON restore is PARTIAL, not a full restore.** A stored JSON backup carries metadata and references only — no file bytes. Attachments come back unattached, links are re-established only for records that already exist with matching IDs. A trashed record is restored in place with its original ID (including trashed modules, chapters and lessons); a missing record is recreated with its original ID as a DRAFT; an existing live record is skipped, never overwritten; a repeat restore is idempotent. Keep the original uploads separately and use `pg_dump` for a true full backup.

Restore testing: restore to a staging database and run `npm run prisma:deploy` + smoke-test the admin login before using it in production. CMS revision history is not a substitute for database backups.

## Deployment notes

- Production: PostgreSQL with backups, `SESSION_SECRET` from `openssl rand -hex 32`, HTTPS, `MAX_UPLOAD_MB` as needed, S3-compatible storage via `S3_*` env vars (local `./uploads` is dev-only). In this code the S3 env vars are placeholders only — they are not wired to an S3 client; local disk is the storage actually used.
- `next.config.mjs` sets the server-action body limit to 25 MB to match uploads.
- No payments, certificates or exam simulators in Phase 1A/1B/1C/1D. No AI features.
- Sign-in: 12-hour sessions; an account locks for 15 minutes after 5 consecutive failed passwords.

## Feature checklist (Phase 1A)

- [x] Public site, search, light/dark theme, mobile-responsive
- [x] Admin dashboard, first-install setup, roles, audit log
- [x] Page builder (8 templates, 8 blocks, drag + ↑/↓, revisions, trash)
- [x] Course hierarchy + 16 lesson sections + judgment linking
- [x] Judgment manager (23 fields, filters, manual verification)
- [x] Procedures, drafting library, file manager (content-checked, 25 MB)
- [x] Module registry (11), menu editor, settings, SEO, JSON export
- [x] Scheduled publishing that actually publishes when due
- [ ] Separate production deployment (see ARCHITECTURE.md)

## Feature checklist (Phase 1B)

- [x] Two-way judgment links from one record (lesson / procedure / drafting template), deduplicated, with unlink — `POST /api/judgments/[id]/links`
- [x] All 16 lesson sections in order, empty ones hidden; step-by-step numbered, illustrations, downloadable references
- [x] True student-view course preview (`GET /api/courses/[id]/preview`) with DRAFT watermark; draft chapters stay private, server-side
- [x] Judgment pages: full 23-field record + unreviewed warning + links both ways
- [x] Procedure pages: numbered steps, documents checklist, last-checked date, supporting judgments
- [x] Template pages: placeholders, references, version history (edit snapshots v1 before creating v2)
- [x] Search with relationship context in both directions + links to the right page
- [x] 12-hour sessions + lockout after 5 failed sign-ins (aligned with the hosted app)
- [x] Scheduled publishing for all content types when due

## Feature checklist (Phase 1C)

- [x] Draft/published page separation — edits touch the draft only, Publish promotes to live, Live / Unpublished-edits badges
- [x] Revision history with before/after field comparison (`GET /api/revisions/[id]`), combined publication & activity timeline, restore snapshots current first (page restores go to draft)
- [x] Menu builder: server-side destination validation, check-all-links audit (`GET /api/menus/validate`), automatic snapshots, restore any snapshot
- [x] Media manager: inline metadata editing, folder/category, file replacement preserving revision history, file links with safe unlinking
- [x] Validated JSON import with preview, error list, all-or-nothing rollback; imports arrive as DRAFT, duplicates skipped, nothing overwritten
- [x] Stored JSON backups with download/delete, typed-confirmation restore — **partial restore, honestly documented** (no file bytes, attachments unattached, links only where IDs match)
- [x] Settings & Data: live data status (`GET /api/data-status` — version, storage, counts, modules, recent events), admin manual and known limitations updated
- [x] Module-level draft privacy: `CourseModule.status` added; public listings and course preview enforce it server-side (fixes the 1B limitation)

## Feature checklist (Phase 1D — v1.4.0)

- [x] Private files enforced private on the SERVER: `GET /api/files` lists PUBLIC files only to non-admins, with download links only for PUBLIC files; `GET /api/files/[id]` still serves bytes only to an admin or for PUBLIC files; the storage key is never returned (pure rules in `src/lib/files.ts`, unit-tested)
- [x] Admin-data protection: draft lessons/menus/modules, draft lesson/judgment links, and drafting revision history are no longer returned without a valid admin session; unauthenticated search is forced to public-only
- [x] All confirmation dialogs are in-page (`src/components/ConfirmDialog.tsx` + `src/components/AdminActions.tsx`): delete a page block, restore from Trash, delete a stored backup — with focus handling, Escape to cancel, and inline status instead of `window.alert`. Zero `window.confirm` / `window.alert` calls in the tree
- [x] Accessibility: visible `:focus-visible` outlines on every focusable element, skip-to-main-content link, labelled navigation, aria-labelled builder controls; accent button contrast 9.02:1 and amber warning contrast 8.15:1 (both WCAG AAA)
- [x] Backup restore: re-establishes lesson/procedure/template judgment links and file links, recreates trashed lessons (and modules/chapters) in place with original IDs, idempotent on repeat restore (`src/lib/backup.ts`, `collectTreeIds`, unit-tested)
- [x] Settings & Data: Deployment & Configuration section (hosted provisions, standalone requirements, placeholder-only env vars, release checklist), exact backup-restore statement, completed administrator manual (`ADMIN_MANUAL.md` + in-app), troubleshooting
- [x] Version 1.4.0, CHANGELOG.md, Phase 1D migration (no-op marker — no schema change in 1D)

## Security (Phase 1D)

- Authentication: bcrypt passwords (cost 12), SHA-256-hashed server-side session tokens, 12-hour sessions, lockout for 15 minutes after 5 failed sign-ins, no default credentials, first-installation setup refuses to re-run.
- Authorization: every mutating API route requires a role via `requireRole`; admin-only reads (data-status, backups, export, revisions, menu snapshots, file links, trash restore) require a valid admin session; public list endpoints return published/visible rows only.
- Files: content-checked uploads (magic bytes, not extension), private by default, server-side privacy enforcement (see above), no download link for private files to unauthenticated callers.
- Secrets: none in this repo — see `.env.example` (placeholders only) and `.gitignore` (excludes `.env`, `node_modules/`, `uploads/`, `backups/`, build output, database files). If a real credential ever appears in a commit, rotate it; do not just delete the file.
- Remaining risks (see Known limitations): TOTP MFA untested with a real authenticator app; no malware scanning; chunked-upload assembly not re-tested in Phase 1D; `POST /api/cron/publish-due` must have `CRON_SECRET` set in production.

## Muse-specific dependencies

None in this code. The repository is plain Next.js 15 / React 19 / TypeScript / Tailwind 3 / Prisma 6 / PostgreSQL with bcryptjs and otplib — no Muse SDK, no Muse API calls, no hosted-runtime imports. The hosted app this code was rebuilt from runs on Muse infrastructure, but nothing in the source depends on it, so the code can be developed and deployed independently wherever Node.js and PostgreSQL run. The only hosting-shaped assumption is that scheduled publishing needs an external trigger (cron calling `/api/cron/publish-due`).

## Known limitations

- TOTP MFA is scaffolded and must be tested with an authenticator app before relying on it. Chunked-upload assembly was not re-tested in Phase 1D.
- File storage defaults to local disk in dev; S3 env vars are placeholders only, not wired to an S3 client. No malware scanning; rely on content-type validation + private-by-default storage.
- The migration SQL files in `prisma/migrations/…/` are reviewed hand-written equivalents — run `prisma migrate dev` to generate the authoritative migrations from the schema.
- Bilingual: English + Punjabi (Gurmukhi) architecture is prepared; translations must be entered manually — no auto-translation.
- **Backup restore is PARTIAL, not a full restore:** a JSON backup carries metadata and references only, not file bytes — attachments come back unattached, links are re-established only for records that already exist with matching IDs. A trashed record is restored in place with its original ID; a missing record is recreated with its original ID as a DRAFT. Use `pg_dump` for a true full backup.
- Chunked (multi-part) uploads are not implemented in this code — the single upload route and the replace route handle files up to 25 MB in one request; the hosted app's chunked upload flow is not replicated here.

## Roadmap

Phase 1B: done. Phase 1C: done. Phase 1D: done (this version — v1.4.0). Next: Phase 1E, GitHub synchronization of this code.

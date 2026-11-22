# Legal Practice Academy

Admin-controlled legal education platform for Indian junior advocates — practical litigation, court ministerial procedures, civil and criminal practice, drafting, evidence, examination-in-chief, cross-examination, courtroom advocacy, legal research and case-law analysis.

**Phase 1B + 1C — content systems polish and administrator independence** (this repo): everything in Phase 1A/1B, plus draft/published page separation (editing a draft never changes the live page; Publish promotes it), revision history with before/after field comparison and a combined publication & activity timeline, menu builder with server-side destination validation, check-all-links audit and snapshot restore, media manager with inline metadata editing, file replacement preserving revision history and safe file linking/unlinking, validated JSON import with preview and all-or-nothing rollback (imports arrive as drafts, duplicates skipped), stored JSON backups with typed-confirmation restore, and a live data-status view in Settings & Data. Sessions are 12 hours with lockout after 5 failed sign-ins (aligned with the hosted app).

**Libraries start empty. No courses, case-law citations, statutes or legal content are fabricated.** Content is added manually by the administrator, in the dashboard, without editing source code.

Target repo for this code: `ishadarinag3-png/Legal-web-intro-` (branch `main`).

## Stack

Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS 3, PostgreSQL via Prisma 6, bcryptjs passwords, server-side sessions, TOTP MFA scaffolding (otplib).

## Installation

```bash
cp .env.example .env   # fill in DATABASE_URL and SESSION_SECRET — never commit .env
npm install
npx prisma migrate dev   # applies the Phase 1A + 1B + 1C migrations
npm run prisma:seed    # structural seed only: 1 site setting, 11 modules, 6 nav items, 1 Home page
npm run dev            # http://localhost:3000
```

## First-installation setup (admin)

1. Open `/admin/setup` — it creates the **one** Super Administrator.
2. Set a strong password (min 12 characters). There are **no default credentials**, and setup refuses to run again once any user exists.
3. Sign in at `/admin/login`. Roles: Super Administrator, Content Administrator, Legal Editor, Course Instructor, Registered Student. Only Super Admin controls users, modules and backups.
4. MFA: in Settings, enrol TOTP via `POST /api/auth/mfa` (`enroll`, then `verify` with a code from an authenticator app). MFA is scaffolding — test it with an authenticator app before relying on it.

## Admin manual (summary)

- **Pages** (`/admin/pages`): create from 8 templates, add 8 block types, reorder by drag-and-drop (↑/↓ buttons as fallback), duplicate blocks, save draft, publish, schedule, restore a revision. **Draft/published separation:** saving edits the draft only — the live page is untouched until you Publish (the builder's Publish button, or PATCH `/api/pages/[id]` with `{ publish: true }`). The page list shows Live / Unpublished-edits badges. Every edit to a published page snapshots the previous version first. Revision history has a before/after field comparison (`GET /api/revisions/[id]`) and restoring snapshots the current version first; a page restore goes to draft, not live.
- **Menus** (`/admin/menus`): add / edit / reorder / hide nav items, dropdowns via parent items, external links. Destinations are validated server-side — a broken link is refused. Check all links: `GET /api/menus/validate`. A snapshot is taken automatically before every menu change; restore any previous arrangement: `POST /api/menus/snapshots/[id]/restore`.
- **Files** (`/admin/files`): PDF / DOCX / TXT / MD / JPG / PNG / WebP, validated by content (magic bytes), not extension. Private by default. Max size is `MAX_UPLOAD_MB` (default **25 MB**). Inline metadata editing (description, source, folder, visibility) via `PATCH /api/files/[id]`; replace a file via `POST /api/files/[id]/replace` — the old version is preserved in revision history and the file keeps its id, so links keep working; link a file to a lesson / judgment / procedure / template / page via `POST /api/files/[id]/links`, unlink via DELETE (unlinking never deletes the file or other links).
- **Import & export** (Settings & Data): export a full JSON backup (`GET /api/export`). Import: `POST /api/import` with `{ data, preview: true }` to preview and validate first — the preview lists errors and a summary and writes nothing. Without preview, one invalid record refuses the entire file (all-or-nothing: valid records in the same file are NOT imported). Imports arrive as DRAFT, duplicates are skipped, and nothing already in the database is overwritten.
- **Backups** (`GET /api/backups`, `POST /api/backups` to create, `GET /api/backups/[id]` to download, `DELETE /api/backups/[id]` to delete): stored full-JSON backups with record counts and sizes. Restore: `POST /api/backups/[id]/restore` with `{ "confirm": "RESTORE" }`. **Restore is PARTIAL, not a full restore** — see Known limitations below. Live data status (version, storage, counts, enabled modules, recent data events): `GET /api/data-status`.
- **Courses** (`/admin/courses`): Academy → Course → Module → Chapter → Lesson → Topic. Lessons have all 16 optional sections (step-by-step instructions render numbered; empty sections are hidden). Link a judgment to many lessons from the lesson — do not upload duplicates. Student preview (`GET /api/courses/[id]/preview`, admin only) is a true student view with a DRAFT watermark; draft lessons are shown, draft chapters stay private and are only counted.
- **Judgments** (`/admin/judgments`): all 23 fields, filters by court / subject / year / statute / verification. Verification is never set automatically — only a human reviewer may mark VERIFIED. Uploaded files stay private until approved for publication. A judgment page lists the lessons it is used in, the procedures it supports and the templates that reference it — all from the one record. Link/unlink one judgment via `POST /api/judgments/[id]/links` (`owner`: `lesson` | `procedure` | `draft`).
- **Procedures** (`/admin/procedures`): 9 empty categories to start from (filing a civil suit, criminal application, registry scrutiny, curing defects, summons/process fees, certified copies, file inspection, record management, execution). No verified procedural instructions are included. Procedure pages show numbered workflow steps, a required-documents checklist, last-checked date and supporting judgments (`PATCH /api/procedures/[id]` with `judgmentIds`, deduplicated).
- **Drafting** (`/admin/drafting`): templates with headings, numbered paragraphs, placeholders, clauses, annotations, version history. Editing a template snapshots the previous version first, so v2 keeps a v1 history entry (`PATCH /api/drafting/[id]`). Templates link case-law references from the shared library (`judgmentIds`, deduplicated).
- **Search** (`/search`, `GET /api/search?q=…`): unified results with relationship context — e.g. a judgment result names the course and lesson it belongs to — and a link that opens the right page. Public search matches published rows only.
- **Modules** (`/admin/modules`): 11 modules, enable / disable / hide / reorder. A toggle only controls a module that exists in code.
- **Trash** (`/admin/trash`): soft-delete and restore for pages, courses, lessons, judgments, procedures and templates. **Settings** (`/admin/settings`): site name, SEO, export, stored backups, data status.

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

**JSON restore is PARTIAL, not a full restore.** A stored JSON backup carries metadata and references only — no file bytes. Attachments come back unattached, links are re-established only for records that already exist with matching IDs, and a restored item can come back with a new ID. A trashed record is restored in place with its original ID; an existing live record is skipped, never overwritten. Keep the original uploads separately and use `pg_dump` for a true full backup.

Restore testing: restore to a staging database and run `npm run prisma:deploy` + smoke-test the admin login before using it in production. CMS revision history is not a substitute for database backups.

## Deployment notes

- Production: PostgreSQL with backups, `SESSION_SECRET` from `openssl rand -hex 32`, HTTPS, `MAX_UPLOAD_MB` as needed, S3-compatible storage via `S3_*` env vars (local `./uploads` is dev-only). In this code the S3 env vars are placeholders only — they are not wired to an S3 client; local disk is the storage actually used.
- `next.config.mjs` sets the server-action body limit to 25 MB to match uploads.
- No payments, certificates or exam simulators in Phase 1A/1B/1C.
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

## Known limitations

- TOTP MFA is scaffolded and must be tested with an authenticator app before relying on it.
- File storage defaults to local disk in dev; S3 env vars are placeholders only, not wired to an S3 client. No malware scanning; rely on content-type validation + private-by-default storage.
- The migration SQL files in `prisma/migrations/…/` are reviewed hand-written equivalents — run `prisma migrate dev` to generate the authoritative migrations from the schema.
- Bilingual: English + Punjabi (Gurmukhi) architecture is prepared; translations must be entered manually — no auto-translation.
- **Backup restore is PARTIAL, not a full restore:** a JSON backup carries metadata and references only, not file bytes — attachments come back unattached, links are re-established only for records that already exist with matching IDs, and a restored item can come back with a new ID. Use `pg_dump` for a true full backup.
- Chunked (multi-part) uploads are not implemented in this code — the single upload route and the replace route handle files up to 25 MB in one request; the hosted app's chunked upload flow is not replicated here.

## Roadmap

Phase 1B: done. Phase 1C: done (this version). 1D: tests, security + accessibility review, deployment config, backup-restore tests, full admin documentation.

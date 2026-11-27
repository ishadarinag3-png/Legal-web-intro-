# Legal Practice Academy — Administrator Manual

Complete manual for operating the site from the dashboard, without editing
source code. Version 1.4.0 (Phase 1D). Also summarised in the README and
in Settings & Data in the app.

## 1. Getting started

1. **First-installation setup** — open `/admin/setup`. It creates the one
   Super Administrator. Set a strong password (minimum 12 characters).
   There are no default credentials, and setup refuses to run again once
   any user exists. If setup says it is already done, use `/admin/login`.
2. **Sign in** — `/admin/login` with the Super Admin email and password.
   Sessions last 12 hours. After 5 consecutive failed sign-ins the
   account locks for 15 minutes; wait it out (there is no self-service
   unlock).
3. **MFA (recommended)** — enrol TOTP via `POST /api/auth/mfa`
   (`enroll`, then `verify` with a code from an authenticator app).
   Test it with a real authenticator app before relying on it.
4. **Roles** — Super Administrator (everything, including users,
   modules and backups), Content Administrator, Legal Editor, Course
   Instructor, Registered Student. Only the Super Admin controls users,
   modules and backups.

## 2. Pages

`/admin/pages` — create a page from one of 8 templates, add blocks (8
block types), reorder by dragging the handle (↑/↓ buttons work for touch
and keyboard), duplicate or delete a block (deleting asks in an in-page
confirmation dialog). **Saving edits the draft only** — the live page is
untouched until you Publish (the Publish button, or `PATCH
/api/pages/[id]` with `{ publish: true }`). The page list shows Live /
Unpublished-edits badges. You can also schedule a page: it publishes
itself when due (see §9).

## 3. Revisions

Every edit to a published page snapshots the previous version first.
Revision history shows a before/after field comparison
(`GET /api/revisions/[id]`) and a combined publication & activity
timeline. Restoring a revision snapshots the current version first; a
page restore goes to draft, not live — publish it again when ready.

## 4. Courses, lessons and judgments

- **Courses** (`/admin/courses`): Academy → Course → Module → Chapter →
  Lesson. Lessons have all 16 optional sections; empty sections are
  hidden in public view. Link a judgment to many lessons from the lesson
  — do not upload duplicate judgments.
- **Student preview** (`GET /api/courses/[id]/preview`, admin only) is a
  true student view with a DRAFT watermark. Draft lessons are shown;
  draft modules/chapters stay private and are only counted.
- **Judgments** (`/admin/judgments`): all 23 fields; filter by court,
  subject, year, statute and verification. Verification is never set
  automatically — only a human reviewer may mark a judgment VERIFIED.
  A judgment page lists the lessons it is used in, the procedures it
  supports and the templates that reference it, all from the one record.
  Link/unlink via `POST /api/judgments/[id]/links` (`owner`: `lesson` |
  `procedure` | `draft`).
- **Procedures** (`/admin/procedures`): numbered workflow steps,
  required-documents checklist, last-checked date, supporting judgments.
- **Drafting** (`/admin/drafting`): templates with placeholders, clauses,
  references and version history. Editing snapshots the previous version
  first, so editing v1 creates v2 with a v1 history entry.

## 5. Files and media

`/admin/files` — PDF / DOCX / TXT / MD / JPG / PNG / WebP only, checked
by content (magic bytes), not by extension. Files are **private by
default**; only files you mark PUBLIC are visible to visitors, and only
PUBLIC files can be downloaded without signing in. Max size is
`MAX_UPLOAD_MB` (default 25 MB).

- Edit metadata inline (description, source, folder, visibility).
- **Replace** a file (`POST /api/files/[id]/replace`): the old version is
  kept in revision history and the file keeps its id, so links keep
  working.
- **Link** a file to a lesson / judgment / procedure / template / page
  (`POST /api/files/[id]/links`); **unlink** with DELETE — unlinking
  never deletes the file or its other links.
- List files: `GET /api/files` (admins see all; visitors see PUBLIC only).

## 6. Menus and modules

- **Menus** (`/admin/menus`): add / edit / reorder / hide nav items,
  dropdowns via parent items, external links. Destinations are validated
  server-side — a broken link is refused. Check all links:
  `GET /api/menus/validate`. A snapshot is taken automatically before
  every menu change; restore any previous arrangement from
  `POST /api/menus/snapshots/[id]/restore`.
- **Modules** (`/admin/modules`): 11 modules — enable / disable / hide /
  reorder. A toggle only controls a module that exists in code; it cannot
  create new functionality.

## 7. Import and export

- **Export** a full JSON backup: `GET /api/export` (Super Admin only).
- **Import** (`POST /api/import`): send `{ data, preview: true }` first —
  the preview lists validation errors and a summary and writes nothing.
  Without preview, the whole file is validated first: **one invalid
  record refuses the entire file** (all-or-nothing — valid records in the
  same file are NOT imported). Imports arrive as DRAFT, duplicates are
  skipped by id/slug, and nothing already in the database is overwritten.

## 8. Backups

`GET /api/backups` (list), `POST /api/backups` (create),
`GET /api/backups/[id]` (download), `DELETE /api/backups/[id]` (delete —
asks in an in-page confirmation dialog).

**Restore** (`POST /api/backups/[id]/restore` with
`{ "confirm": "RESTORE" }`) is **PARTIAL, not a full restore**:

- A JSON backup carries metadata and references only — **no file bytes**.
  Attachments come back unattached; keep the original uploads separately.
- Links (lesson↔judgment, procedure↔judgment, template↔judgment, file
  links) are re-established only where both ends exist with matching IDs.
- A trashed record is restored in place with its original ID (including
  trashed modules, chapters and lessons); a missing record is recreated
  with its original ID as a DRAFT; an existing live record is skipped,
  never overwritten; a repeat restore is idempotent.
- For a true full backup use `pg_dump`: `npm run db:backup` (writes to
  `backups/`, which is git-ignored). Restore a dump to a **staging**
  database first and smoke-test before production use
  (`npm run db:restore`, then `npm run prisma:deploy`).

## 9. Scheduled publishing

Pages, courses, lessons, judgments, procedures and drafting templates
accept a scheduled date/time and publish themselves when due. Publishing
is performed by `POST /api/cron/publish-due` with header
`x-cron-secret: <CRON_SECRET>` — call it every 5–15 minutes from a cron
job or the host's scheduler. The site also checks on load, and Settings
has a “Publish anything due now” action. A SCHEDULED item with no date is
never auto-published. **Set `CRON_SECRET` in production**; without it the
endpoint must not be exposed publicly.

## 10. Settings & Data

`/admin/settings` — site name, SEO, export, stored backups, live data
status (`GET /api/data-status`: version, storage, counts, enabled
modules, recent data events), Deployment & Configuration, the exact
backup-restore statement, and troubleshooting.

## 11. Troubleshooting

- **Locked out:** wait 15 minutes after 5 failed sign-ins.
- **Setup already done:** use `/admin/login`; setup runs once only.
- **Edit not showing publicly:** you saved a draft — Publish it.
- **Import refused entirely:** fix the listed validation errors and
  re-import; preview first with `{ preview: true }`.
- **Restored backup missing files:** expected — the JSON backup has no
  file bytes. Restore the original uploads separately.
- **Upload fails:** check type (content-checked) and size (25 MB default).
- **A menu link is refused:** the destination failed server-side
  validation — use an existing page/course route or a full `https://` URL.

## 12. What the admin cannot do from the dashboard

- Create new functionality with a toggle (modules only control features
  that exist in code).
- Recover file bytes from a JSON backup (see §8).
- Change code, database schema or hosting — those need a developer and a
  deployment (see `docs/INDEPENDENT_DEPLOYMENT.md`).

## Stage 2 addendum (v1.5.0) — Owner Dashboard

- **Sign-in is now Auth.js (next-auth v5).** The login form at
  `/admin/login` signs in through Auth.js; passwords are still checked
  with bcryptjs, TOTP is still a second step after the password, sessions
  last 12 hours, and accounts lock for 15 minutes after 5 failed
  sign-ins. `AUTH_SECRET` must be set in `.env`.
- **Roles are now Owner / Editor / Learner** (old names SUPER_ADMIN,
  CONTENT_ADMIN and STUDENT were migrated to these in place).
  LEGAL_EDITOR and INSTRUCTOR are unchanged.
- **Learners cannot open the dashboard.** A Learner who visits `/admin`
  is sent back to the public home page, and admin API routes reject
  Learners server-side.
- **Website settings** (site name, logo, colours, homepage title/text)
  are in `/admin/settings` (Owner only) and apply to the public site
  after a refresh. Navigation is edited in `/admin/menus`.
- **Users & roles** are in `/admin/users` (Owner only).
- **Restore an earlier published version** (Owner only): in
  `/admin/pages`, under Earlier versions, use *Restore as published*.
  The current live version is snapshotted first, so the restore can be
  undone. The older restore still restores to draft, not live.
- Full Stage 2 walkthrough: `docs/OWNER_DASHBOARD.md`.

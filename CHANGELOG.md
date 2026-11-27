## 1.5.0 — 2026-11-26 — Stage 2: Owner Dashboard

- Sign-in moved to the maintained Auth.js library (next-auth v5,
  Credentials provider, JWT sessions): passwords still verified with
  bcryptjs against the existing hashes (no password reset needed),
  TOTP stays a second step after the password check, 12-hour sessions,
  lockout after 5 failed sign-ins. Hand-rolled session tokens are gone;
  the legacy `Session` table is retained, not deleted. New dependency:
  `next-auth@^5.0.0-beta.25`; new `AUTH_SECRET` in `.env.example`.
  Sign-in, dashboard gate and Learner redirect enforced by Auth.js
  middleware (`src/middleware.ts`) plus the admin layout.
- Roles renamed: SUPER_ADMIN -> OWNER, CONTENT_ADMIN -> EDITOR,
  STUDENT -> LEARNER (LEGAL_EDITOR and INSTRUCTOR unchanged). Migration
  `prisma/migrations/20261126000000_stage_2/` migrates existing User
  roles and NavItem role arrays in place and adds the website-settings
  columns; no data is deleted. Legacy role names are still accepted
  (normalized) by `src/lib/roles.ts`.
- Website settings: SiteSetting gains `primaryColor`, `accentColor`,
  `homepageTitle`, `homepageText`. Owner-only Settings form
  (`src/components/SettingsForm.tsx`, PATCH `/api/settings` enforces
  Owner server-side, hex colours validated). The public layout and
  home page read settings from the database on every request
  (`force-dynamic`), so a saved homepage change survives a refresh.
- Users & roles: `GET /api/users` and `POST /api/users/[id]/role`
  (Owner-only, server-side; refuses non-Owners, invalid roles, changing
  your own role, and demoting the last Owner) and `/admin/users`.
- Pages: draft preview and publish flow unchanged; new Owner-only
  `POST /api/pages/[id]/restore-published` restores an earlier
  published version straight to the live snapshot, snapshotting the
  current live version first. Wired into `/admin/pages` (Earlier
  versions, Owner only).
- Docs: new `docs/OWNER_DASHBOARD.md` (admin URL, first sign-in, roles,
  homepage walkthrough). `AUTH_SECRET` added to `.env.example`.
- Not re-tested in this build: Auth.js sign-in / TOTP / middleware
  end-to-end against a live database and browser (no database was
  available; `npm install` / typecheck / tests / build could not run in
  the build sandbox — npm registry unreachable). Run them after cloning.

# Changelog — Legal Practice Academy

All notable changes to this codebase, newest first. The hosted application
reports its own version in Settings & Data (`GET /api/data-status`).

## 1.4.0 — 2026-11-25 — Phase 1D: Verification and Release

- Private files enforced private on the server: new `GET /api/files` list
  endpoint (admins see all files; anyone else sees PUBLIC files only, and
  only PUBLIC files carry a download link; the storage key is never
  returned). Pure access rules in `src/lib/files.ts`, unit-tested.
- Admin-data protection: draft lessons, hidden nav items, disabled/hidden
  modules, draft lesson/judgment links and drafting revision history are
  no longer returned without a valid admin session. Unauthenticated
  search is forced to public-only (`?public=0` honoured only for admins).
- Confirmations: new `src/components/ConfirmDialog.tsx` (accessible
  in-page dialog) and `src/components/AdminActions.tsx`; delete-a-block,
  restore-from-Trash and delete-a-backup all ask in-page. This codebase
  contains zero `window.confirm` / `window.alert` calls.
- Accessibility: visible `:focus-visible` outlines everywhere, skip to
  main content link, labelled navigation, aria-labelled builder controls.
  Accent button contrast 9.02:1, amber warning contrast 8.15:1 (WCAG AAA).
- Backup restore: re-establishes lesson/procedure/template judgment links
  and file links; restores trashed modules, chapters and lessons in place
  with their original IDs (a missing record is recreated with its original
  ID as a DRAFT); repeat restore is idempotent. New pure helper
  `collectTreeIds` in `src/lib/backup.ts`, unit-tested.
- Settings & Data: Deployment & Configuration section, exact
  backup-restore statement, troubleshooting. Completed administrator
  manual: `ADMIN_MANUAL.md` (plus the in-app manual). Docs added:
  `docs/FEATURE_PARITY.md`, `docs/KNOWN_LIMITATIONS.md`,
  `docs/MUSE_DEPENDENCIES.md`, `docs/SECURITY_STATUS.md`,
  `docs/INDEPENDENT_DEPLOYMENT.md`.
- Migration `prisma/migrations/20261125000000_phase_1d/` is a no-op
  marker — Phase 1D needed no schema change.
- Not re-tested in this build: TOTP MFA with a real authenticator app,
  chunked-upload assembly. `npm install` / typecheck / tests / build
  could not run in the build sandbox (npm registry unreachable) — see
  README “Known limitations” and run them after cloning.

## 1.2.0 — 2026-11-22 — Phase 1B + 1C (combined GitHub sync)

- Phase 1B: two-way judgment links from one record (lesson / procedure /
  drafting template), deduplicated; all 16 lesson sections; true
  student-view course preview with DRAFT watermark; judgment, procedure
  and template detail pages; search with relationship context.
- Phase 1C: draft/published page separation; revision history with
  before/after comparison; menu validation, check-all-links audit and
  snapshot restore; media manager with replacement preserving history and
  safe file linking; validated import with preview and all-or-nothing
  rollback; stored JSON backups with typed-confirmation restore;
  data-status endpoint. Module-level draft privacy
  (`CourseModule.status`).
- Sessions: 12 hours with lockout after 5 failed sign-ins.

## 1.0.0 — 2026-11-20 — Phase 1A: Foundation

- Public site, admin dashboard, page builder (8 templates, 8 block
  types), Course → Module → Chapter → Lesson builder, judgment manager
  (23 fields), court procedures, drafting library, file manager, module
  registry (11 modules), menu editor, revisions, trash recovery, JSON
  export and backup. Libraries start empty — no legal content fabricated.
- Known limits fixed in the hosted app after 1A (and reflected in this
  code from 1.2.0): separate Super Admin password in first-installation
  setup, optional TOTP MFA, uploads up to 25 MB, drag-and-drop block
  reorder, automatic scheduled publishing.

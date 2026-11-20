# Legal Practice Academy

Admin-controlled legal education platform for Indian junior advocates — practical litigation, court ministerial procedures, civil and criminal practice, drafting, evidence, examination-in-chief, cross-examination, courtroom advocacy, legal research and case-law analysis.

**Phase 1A foundation** (this repo): public site, admin dashboard, CMS / page builder, course hierarchy, judgment manager, court procedures, drafting library, file manager, module registry, menu editor, revisions, trash recovery, JSON export / backup.

**Libraries start empty. No courses, case-law citations, statutes or legal content are fabricated.** Content is added manually by the administrator, in the dashboard, without editing source code.

Target repo for this code: `ishadarinag3-png/Legal-web-intro-` (branch `main`).

## Stack

Next.js 15 (App Router) + React 19 + TypeScript + Tailwind CSS 3, PostgreSQL via Prisma 6, bcryptjs passwords, server-side sessions, TOTP MFA scaffolding (otplib).

## Installation

```bash
cp .env.example .env   # fill in DATABASE_URL and SESSION_SECRET — never commit .env
npm install
npx prisma migrate dev --name init
npm run prisma:seed    # structural seed only: 1 site setting, 11 modules, 6 nav items, 1 Home page
npm run dev            # http://localhost:3000
```

## First-installation setup (admin)

1. Open `/admin/setup` — it creates the **one** Super Administrator.
2. Set a strong password (min 12 characters). There are **no default credentials**, and setup refuses to run again once any user exists.
3. Sign in at `/admin/login`. Roles: Super Administrator, Content Administrator, Legal Editor, Course Instructor, Registered Student. Only Super Admin controls users, modules and backups.
4. MFA: in Settings, enrol TOTP via `POST /api/auth/mfa` (`enroll`, then `verify` with a code from an authenticator app). MFA is scaffolding — test it with an authenticator app before relying on it.

## Admin manual (summary)

- **Pages** (`/admin/pages`): create from 8 templates, add 8 block types, reorder by drag-and-drop (↑/↓ buttons as fallback), save draft, publish, schedule, restore a revision. Every edit to a published page snapshots the previous version first.
- **Courses** (`/admin/courses`): Academy → Course → Module → Chapter → Lesson → Topic. Lessons have all 16 optional sections. Link a judgment to many lessons from the lesson — do not upload duplicates. Preview before publishing; unfinished chapters stay private.
- **Judgments** (`/admin/judgments`): all 23 fields, filters by court / subject / year / statute / verification. Verification is never set automatically — only a human reviewer may mark VERIFIED. Uploaded files stay private until approved for publication.
- **Procedures** (`/admin/procedures`): 9 empty categories to start from (filing a civil suit, criminal application, registry scrutiny, curing defects, summons/process fees, certified copies, file inspection, record management, execution). No verified procedural instructions are included.
- **Drafting** (`/admin/drafting`): templates with headings, numbered paragraphs, placeholders, clauses, annotations, version history.
- **Files** (`/admin/files`): PDF / DOCX / TXT / MD / JPG / PNG / WebP, validated by content (magic bytes), not extension. Private by default. Max size is `MAX_UPLOAD_MB` (default **25 MB**).
- **Modules** (`/admin/modules`): 11 modules, enable / disable / hide / reorder. A toggle only controls a module that exists in code.
- **Menus** (`/admin/menus`): add / edit / reorder / hide nav items, dropdowns via parent items, external links.
- **Trash** (`/admin/trash`): soft-delete and restore. **Settings** (`/admin/settings`): site name, SEO, export.

## Scheduled publishing (actually publishes)

Scheduled items are published by `POST /api/cron/publish-due` (header `x-cron-secret: $CRON_SECRET`). Run it from a cron job, e.g. every 5 minutes:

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
```

Restore testing: restore to a staging database and run `npm run prisma:deploy` + smoke-test the admin login before using it in production. CMS revision history is not a substitute for database backups.

## Deployment notes

- Production: PostgreSQL with backups, `SESSION_SECRET` from `openssl rand -hex 32`, HTTPS, `MAX_UPLOAD_MB` as needed, S3-compatible storage via `S3_*` env vars (local `./uploads` is dev-only).
- `next.config.mjs` sets the server-action body limit to 25 MB to match uploads.
- No payments, certificates or exam simulators in Phase 1A.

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

## Known limitations

- TOTP MFA is scaffolded and must be tested with an authenticator app before relying on it.
- File storage defaults to local disk in dev; configure S3 for production.
- The initial migration SQL in `prisma/migrations/…/migration.sql` is a reviewed hand-written equivalent — run `prisma migrate dev` to generate the authoritative migration from the schema.
- No automated malware scanning; rely on content-type validation + private-by-default storage + S3 scanning if available.
- Bilingual: English + Punjabi (Gurmukhi) architecture is prepared; translations must be entered manually — no auto-translation.

## Roadmap

Phase 1B: legal content systems polish + relationships. 1C: administrator independence (import/export, backup controls). 1D: tests, security + accessibility review, deployment config, backup-restore tests, full admin documentation.

# Architecture — Legal Practice Academy (Phase 1B + 1C)

## Principles

Owner-controlled, database-driven, modular, non-destructive. No important content is hardcoded in components; pages, nav, courses, settings and modules live in PostgreSQL and are edited in `/admin`. No mandatory AI integration.

## Stack

- **Frontend:** Next.js 15 App Router, React 19, TypeScript (strict), Tailwind CSS 3. Server components for public pages; small client components for the page builder (drag-and-drop) only.
- **Backend:** Next.js Route Handlers under `src/app/api/*` — one handler per resource, server-enforced auth via `requireRole()` in `src/lib/auth.ts`.
- **Database:** PostgreSQL, Prisma 6. Schema in `prisma/schema.prisma`; seed in `prisma/seed.ts` (structural only).
- **Auth:** bcryptjs (cost 12), random 32-byte session tokens stored SHA-256-hashed in `Session`, httpOnly sameSite=lax cookie, 12-hour expiry. First-install setup only; no defaults. TOTP via otplib (`/api/auth/mfa`). Sign-in locks an account for 15 minutes after 5 consecutive failed passwords (`failedAttempts` / `lockedUntil` on `User`, `src/lib/auth.ts`).
- **Files:** content sniffing in `src/lib/files.ts` (magic bytes), `MAX_UPLOAD_MB` (default 25 MB), private-by-default, served only through authenticated `/api/files/[id]`. S3 env vars are placeholders only in this code — not wired to an S3 client; local `./uploads` is the storage actually used.
- **I18n:** `src/lib/i18n.ts` — `en` + `pa` (Gurmukhi) dictionaries and per-record `*Pa` fields. Manual translations only.

## Data model (key tables)

`User, Session, SiteSetting, FeatureModule, NavItem, NavSnapshot, Page, PageBlock, Revision, Course, CourseModule, Chapter, Lesson, Topic, Judgment, LessonJudgment, ProcedureJudgment, DraftJudgment, Procedure, DraftingTemplate, FileAsset, FileLink, FileRevision, Backup, AuditLog`

- **Relationships (Phase 1B):** one `Judgment` record links to many lessons (`LessonJudgment`), procedures (`ProcedureJudgment`) and drafting templates (`DraftJudgment`). All three join tables use composite primary keys, so a duplicate link is impossible at the DB level; the API also dedupes ids first (`src/lib/links.ts`, `dedupeIds`). `POST /api/judgments/[id]/links` links/unlinks a single judgment. Reads return `lessonIds` / `procedureIds` / `draftIds` on the judgment and `judgmentIds` on the lesson/procedure/template, so both directions render from the same links.
- **Lesson sections (Phase 1B):** `Lesson.sections` is JSON keyed by the 16 keys in `LESSON_SECTIONS` (`src/lib/modules.ts`), in teaching order; `lessonSectionEntries()` (`src/lib/links.ts`) returns the filled sections only — empty ones are hidden — and `LessonSections` (`src/components/LessonSections.tsx`) renders step-by-step instructions numbered and objectives/downloadable references as lists.
- **Student preview (Phase 1B, fixed in 1C):** `GET /api/courses/[id]/preview` (admin only) returns the course as a student sees it: draft lessons included, draft modules/chapters excluded and counted (`privateModules` / `privateChapters`). Public listings (`GET /api/courses`, `/courses`, `/lessons/[slug]`) enforce the same rule server-side — published modules/chapters/lessons only. `CourseModule.status` was added in 1C, so module-level privacy is now enforced here too.
- **Search (Phase 1B):** `src/lib/search.ts` (`searchAcademy` + `loadSearchIndex`) returns unified results with `context` (relationship text in both directions) and `href` to the right page; public search matches PUBLISHED rows only.
- **Versioning:** `Revision.snapshot` (JSON) is written before every edit to a published page/lesson; restore snapshots current content first. Phase 1B: editing a drafting template snapshots the previous version (`draftingTemplateId` on `Revision`) and increments `version`, so v2 keeps a v1 history entry. Soft delete via `deletedAt`.
- **Administrator independence (Phase 1C):** pages keep a draft (`Page.blocks`) separate from the live version (`Page.publishedSnapshot` / `publishedTitle`); the public site serves the snapshot, and Publish (or `publishDue()`) promotes the draft. `GET /api/revisions/[id]` compares a revision against the previous one (`src/lib/revisions.ts`, `compareSnapshots`). Menus: `src/lib/nav.ts` validates destinations server-side (`validateNavDestination`, `checkNavItems`); a `NavSnapshot` is taken automatically before every menu change and can be restored. Files: `FileLink` (safe unlink — only the link row is deleted) and `FileRevision` (old bytes recorded before a replace, `POST /api/files/[id]/replace`). Import: `src/lib/importer.ts` validates the whole file before anything is written — one bad record refuses the file entirely, imports arrive as DRAFT, duplicates are skipped (`POST /api/import`, preview with `{ preview: true }`). Backups: `Backup` rows store a full JSON payload (`POST /api/backups`, `GET /api/data-status` for live status); restore (`POST /api/backups/[id]/restore`, confirm `RESTORE`) is **partial by design** — metadata/references only, no file bytes, attachments unattached, links only where IDs match, trashed records restored in place (see `src/lib/backup.ts`).
- **Publishing:** `PublishStatus` DRAFT / PUBLISHED / SCHEDULED / ARCHIVED. `/api/cron/publish-due` (shared `publishDue()` in `src/lib/scheduler.ts`) flips SCHEDULED pages, courses, lessons, judgments, procedures and drafting templates whose `scheduledAt <= now()` to PUBLISHED — the limits fix, not just a recorded date. A SCHEDULED item with no date never auto-publishes.
- **Verification:** `VerificationStatus` UNREVIEWED / IN_REVIEW / VERIFIED / OUTDATED. Nothing in code ever sets VERIFIED automatically. Judgment and lesson pages show an unreviewed warning unless VERIFIED/reviewed.
- **Modules:** `FeatureModule` rows are the registry; toggles control enable/visible/sortOrder only.

## Request flow

Public page → server component → Prisma (published rows only) → `BlockRenderer` (structured blocks, never raw HTML).
Admin action → `/admin/*` layout (`currentUser()` redirect) → Route Handler (`requireRole`) → Prisma → `audit()` → response.

## Deployment

`next build` / `next start` behind HTTPS, PostgreSQL with `pg_dump` backups, cron hitting `/api/cron/publish-due`. See README for env, backup/restore and deployment notes.

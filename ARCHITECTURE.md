# Architecture — Legal Practice Academy (Phase 1A)

## Principles

Owner-controlled, database-driven, modular, non-destructive. No important content is hardcoded in components; pages, nav, courses, settings and modules live in PostgreSQL and are edited in `/admin`. No mandatory AI integration.

## Stack

- **Frontend:** Next.js 15 App Router, React 19, TypeScript (strict), Tailwind CSS 3. Server components for public pages; small client components for the page builder (drag-and-drop) only.
- **Backend:** Next.js Route Handlers under `src/app/api/*` — one handler per resource, server-enforced auth via `requireRole()` in `src/lib/auth.ts`.
- **Database:** PostgreSQL, Prisma 6. Schema in `prisma/schema.prisma`; seed in `prisma/seed.ts` (structural only).
- **Auth:** bcryptjs (cost 12), random 32-byte session tokens stored SHA-256-hashed in `Session`, httpOnly sameSite=lax cookie, 7-day expiry. First-install setup only; no defaults. TOTP via otplib (`/api/auth/mfa`).
- **Files:** content sniffing in `src/lib/files.ts` (magic bytes), `MAX_UPLOAD_MB` (default 25 MB), private-by-default, served only through authenticated `/api/files/[id]`. S3-compatible storage is env-configured for production; local `./uploads` is dev-only.
- **I18n:** `src/lib/i18n.ts` — `en` + `pa` (Gurmukhi) dictionaries and per-record `*Pa` fields. Manual translations only.

## Data model (key tables)

`User, Session, SiteSetting, FeatureModule, NavItem, Page, PageBlock, Revision, Course, CourseModule, Chapter, Lesson, Topic, Judgment, LessonJudgment, Procedure, DraftingTemplate, FileAsset, AuditLog`

- **Versioning:** `Revision.snapshot` (JSON) is written before every edit to a published page/lesson; restore snapshots current content first. Soft delete via `deletedAt`.
- **Publishing:** `PublishStatus` DRAFT / PUBLISHED / SCHEDULED / ARCHIVED. `/api/cron/publish-due` flips SCHEDULED items whose `scheduledAt <= now()` to PUBLISHED — the limits fix, not just a recorded date.
- **Verification:** `VerificationStatus` UNREVIEWED / IN_REVIEW / VERIFIED / OUTDATED. Nothing in code ever sets VERIFIED automatically.
- **Modules:** `FeatureModule` rows are the registry; toggles control enable/visible/sortOrder only.

## Request flow

Public page → server component → Prisma (published rows only) → `BlockRenderer` (structured blocks, never raw HTML).
Admin action → `/admin/*` layout (`currentUser()` redirect) → Route Handler (`requireRole`) → Prisma → `audit()` → response.

## Deployment

`next build` / `next start` behind HTTPS, PostgreSQL with `pg_dump` backups, cron hitting `/api/cron/publish-due`. See README for env, backup/restore and deployment notes.

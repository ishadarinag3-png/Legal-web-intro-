-- Stage 2 (v1.5.0): Owner Dashboard.
-- HAND-WRITTEN migration. Run `prisma migrate dev` to generate the
-- authoritative migration. It PRESERVES all existing data:
--   * Role enum: SUPER_ADMIN -> OWNER, CONTENT_ADMIN -> EDITOR,
--     STUDENT -> LEARNER. LEGAL_EDITOR and INSTRUCTOR are unchanged.
--     Implemented by creating a new enum type and casting the columns,
--     because PostgreSQL cannot add enum values inside a transaction
--     (which is how Prisma runs migrations).
--   * NavItem.roles arrays are migrated with the same mapping.
--   * SiteSetting gains four website-settings columns with safe defaults.
--   * The legacy Session table is NOT dropped (see schema comment).
CREATE TYPE "Role_new" AS ENUM ('OWNER', 'EDITOR', 'LEGAL_EDITOR', 'INSTRUCTOR', 'LEARNER');

ALTER TABLE "User" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "User" ALTER COLUMN "role" TYPE "Role_new"
  USING (CASE "role"
    WHEN 'SUPER_ADMIN' THEN 'OWNER'
    WHEN 'CONTENT_ADMIN' THEN 'EDITOR'
    WHEN 'STUDENT' THEN 'LEARNER'
    ELSE "role"::text END)::"Role_new";

ALTER TABLE "NavItem" ALTER COLUMN "roles" TYPE "Role_new"[]
  USING (COALESCE((SELECT array_agg(
      CASE r
        WHEN 'SUPER_ADMIN' THEN 'OWNER'
        WHEN 'CONTENT_ADMIN' THEN 'EDITOR'
        WHEN 'STUDENT' THEN 'LEARNER'
        ELSE r::text END
    )::text[]::"Role_new"[] FROM unnest("roles") AS r), '{}'::"Role_new"[]));

DROP TYPE "Role";
ALTER TYPE "Role_new" RENAME TO "Role";
ALTER TABLE "User" ALTER COLUMN "role" SET DEFAULT 'LEARNER';

ALTER TABLE "SiteSetting" ADD COLUMN "primaryColor" TEXT NOT NULL DEFAULT '#1e3a5f';
ALTER TABLE "SiteSetting" ADD COLUMN "accentColor" TEXT NOT NULL DEFAULT '#b45309';
ALTER TABLE "SiteSetting" ADD COLUMN "homepageTitle" TEXT NOT NULL DEFAULT '';
ALTER TABLE "SiteSetting" ADD COLUMN "homepageText" TEXT NOT NULL DEFAULT '';

-- Phase 1B migration: two-way judgment links, scheduled dates, lockout fields.
-- The SQL below is the hand-written equivalent for review; run
-- `prisma migrate dev` to generate the authoritative migration from
-- prisma/schema.prisma. No data is seeded here and nothing is backfilled.
-- New join tables (composite primary keys make duplicate links impossible):
CREATE TABLE "ProcedureJudgment" (
  "procedureId" TEXT NOT NULL,
  "judgmentId" TEXT NOT NULL,
  CONSTRAINT "ProcedureJudgment_pkey" PRIMARY KEY ("procedureId", "judgmentId")
);
CREATE TABLE "DraftJudgment" (
  "draftId" TEXT NOT NULL,
  "judgmentId" TEXT NOT NULL,
  CONSTRAINT "DraftJudgment_pkey" PRIMARY KEY ("draftId", "judgmentId")
);
-- Scheduled publication dates on every content type:
ALTER TABLE "Course" ADD COLUMN "scheduledAt" TIMESTAMP(3);
ALTER TABLE "Lesson" ADD COLUMN "scheduledAt" TIMESTAMP(3);
ALTER TABLE "Judgment" ADD COLUMN "scheduledAt" TIMESTAMP(3);
ALTER TABLE "Procedure" ADD COLUMN "scheduledAt" TIMESTAMP(3);
ALTER TABLE "DraftingTemplate" ADD COLUMN "scheduledAt" TIMESTAMP(3);
-- Sign-in lockout (12-hour sessions are a code change in src/lib/auth.ts):
ALTER TABLE "User" ADD COLUMN "failedAttempts" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "User" ADD COLUMN "lockedUntil" TIMESTAMP(3);
-- Drafting-template version history (Revision snapshots before every edit):
ALTER TABLE "Revision" ADD COLUMN "draftingTemplateId" TEXT;

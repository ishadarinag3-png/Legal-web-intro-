-- Phase 1C migration: draft/published page separation, module status,
-- menu snapshots, file links/revisions, stored backups.
-- The SQL below is the hand-written equivalent for review; run
-- `prisma migrate dev` to generate the authoritative migration from
-- prisma/schema.prisma. No data is seeded here and nothing is backfilled
-- except the safe defaults below (existing modules become DRAFT, which
-- keeps them private until an admin publishes them; existing published
-- pages keep serving their draft blocks via the no-snapshot fallback).
ALTER TABLE "Page" ADD COLUMN "publishedTitle" TEXT;
ALTER TABLE "Page" ADD COLUMN "publishedSnapshot" JSONB;
ALTER TABLE "Page" ADD COLUMN "hasUnpublishedEdits" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "CourseModule" ADD COLUMN "status" TEXT NOT NULL DEFAULT 'DRAFT';
CREATE TABLE "NavSnapshot" (
  "id" TEXT NOT NULL,
  "items" JSONB NOT NULL,
  "note" TEXT,
  "authorId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "NavSnapshot_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "FileLink" (
  "id" TEXT NOT NULL,
  "fileId" TEXT NOT NULL,
  "entity" TEXT NOT NULL,
  "entityId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FileLink_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "FileLink_fileId_entity_entityId_key" UNIQUE ("fileId", "entity", "entityId")
);
CREATE TABLE "FileRevision" (
  "id" TEXT NOT NULL,
  "fileId" TEXT NOT NULL,
  "storageKey" TEXT NOT NULL,
  "sizeBytes" INTEGER NOT NULL,
  "sha256" TEXT,
  "note" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FileRevision_pkey" PRIMARY KEY ("id")
);
CREATE TABLE "Backup" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "version" TEXT NOT NULL DEFAULT '1.2.0',
  "recordCount" INTEGER NOT NULL DEFAULT 0,
  "sizeBytes" INTEGER NOT NULL DEFAULT 0,
  "payload" JSONB NOT NULL,
  "createdById" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "Backup_pkey" PRIMARY KEY ("id")
);

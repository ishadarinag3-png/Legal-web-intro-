-- Phase 1D (v1.4.0) — Verification and Release.
-- NO schema change: Phase 1D is route, component and library work only
-- (server-side private-file enforcement, admin-data protection, in-page
-- confirmation dialogs, accessibility, backup restore that recreates
-- trashed lessons in place). No new models or columns were required, so
-- this migration is intentionally a no-op marker.
-- This file is hand-written, as are the other migrations in this repo.
-- The authoritative migration must be generated with `prisma migrate dev`.
SELECT 1;

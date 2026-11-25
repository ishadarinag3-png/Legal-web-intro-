// Phase 1C — backup restore honesty (pure functions, no database).
// A stored JSON backup carries metadata and references ONLY — never file
// bytes. Restoring from it is therefore PARTIAL by design, and the code
// and the README must say so, never claim a full restore:
//  - File-asset records come back as metadata only; their attachments are
//    unattached (no bytes are restored, so a downloaded file cannot be
//    served from the backup alone). Keep the original uploads too.
//  - Links (lesson↔judgment, procedure↔judgment, template↔judgment,
//    file links) are re-established only for records that already exist
//    with matching IDs after the restore.
//  - A record that was trashed is restored in place (deletedAt cleared),
//    keeping its original ID — it is NOT re-created as a new record.
//    A record missing entirely is recreated with its original ID as a
//    DRAFT. Phase 1D: this now covers the whole course tree — modules,
//    chapters and lessons nested inside a backed-up course — so a trashed
//    lesson comes back as itself, not as a new lesson.
//  - A record whose ID already exists and is not trashed is skipped and
//    left untouched; an import/restore never overwrites live content.
//    Repeating a restore therefore restores 0 and skips everything
//    (idempotent).

export const BACKUP_VERSION = '1.4.0';

export const BACKUP_RESTORE_LIMITS = [
  'JSON backup carries file metadata and references only — file bytes are not in the backup and are not restored.',
  'Attachments come back unattached; keep the original uploads separately.',
  'Links (lesson↔judgment, procedure↔judgment, template↔judgment, file links) are re-established only for records that already exist with matching IDs.',
  'A trashed record is restored in place with its original ID; a missing record is recreated with its original ID as a DRAFT. An existing live record is skipped, never overwritten.',
  'A repeat restore is idempotent: it restores 0 and skips everything that already exists.',
] as const;

export type RestoreOutcome = { created: number; restored: number; skippedExisting: number; unattachedFiles: number };

export function classifyRestore(existingIds: Set<string>, trashedIds: Set<string>, incomingIds: string[]): { toCreate: string[]; toRestore: string[]; toSkip: string[] } {
  const toCreate: string[] = []; const toRestore: string[] = []; const toSkip: string[] = [];
  for (const id of incomingIds) {
    if (trashedIds.has(id)) toRestore.push(id);
    else if (existingIds.has(id)) toSkip.push(id);
    else toCreate.push(id);
  }
  return { toCreate, toRestore, toSkip };
}

// Phase 1D — flatten a backed-up course tree (courses carry their modules,
// chapters and lessons nested) into the per-level id lists the restore
// route walks, parents first so a recreated lesson always has its chapter.
export type BackupCourseTree = { id: string; modules?: { id: string; chapters?: { id: string; lessons?: { id: string }[] }[] }[] }[];
export function collectTreeIds(courses: BackupCourseTree | undefined): { moduleIds: string[]; chapterIds: string[]; lessonIds: string[] } {
  const moduleIds: string[] = []; const chapterIds: string[] = []; const lessonIds: string[] = [];
  for (const c of courses ?? []) for (const m of c.modules ?? []) { moduleIds.push(m.id); for (const ch of m.chapters ?? []) { chapterIds.push(ch.id); for (const l of ch.lessons ?? []) lessonIds.push(l.id); } }
  return { moduleIds, chapterIds, lessonIds };
}

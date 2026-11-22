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
//  - A record whose ID already exists and is not trashed is skipped and
//    left untouched; an import/restore never overwrites live content.

export const BACKUP_VERSION = '1.2.0';

export const BACKUP_RESTORE_LIMITS = [
  'JSON backup carries file metadata and references only — file bytes are not in the backup and are not restored.',
  'Attachments come back unattached; keep the original uploads separately.',
  'Links are re-established only for records that already exist with matching IDs.',
  'A trashed record is restored in place with its original ID; an existing live record is skipped, never overwritten.',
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

import { describe, it, expect } from 'vitest';
import { classifyRestore, BACKUP_RESTORE_LIMITS } from '../src/lib/backup';

describe('backup restore (Phase 1C, partial by design)', () => {
  it('states the partial-restore limits in plain language', () => {
    expect(BACKUP_RESTORE_LIMITS.join(' ')).toMatch(/not file bytes|not in the backup/i);
    expect(BACKUP_RESTORE_LIMITS.join(' ')).toMatch(/unattached/);
  });
  it('restores trashed records in place, skips live ones, creates new ones', () => {
    const r = classifyRestore(new Set(['a', 'b']), new Set(['b']), ['a', 'b', 'c']);
    expect(r.toSkip).toEqual(['a']);
    expect(r.toRestore).toEqual(['b']);
    expect(r.toCreate).toEqual(['c']);
  });
});

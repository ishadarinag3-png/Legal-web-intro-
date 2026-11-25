import { describe, it, expect } from 'vitest';
import { classifyRestore, collectTreeIds, BACKUP_RESTORE_LIMITS } from '../src/lib/backup';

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

describe('backup restore (Phase 1D — trashed lessons, idempotency)', () => {
  it('flattens a backed-up course tree parents-first', () => {
    const tree = collectTreeIds([
      { id: 'c1', modules: [{ id: 'm1', chapters: [{ id: 'ch1', lessons: [{ id: 'l1' }, { id: 'l2' }] }, { id: 'ch2', lessons: [] }] }, { id: 'm2', chapters: [] }] },
      { id: 'c2' },
    ]);
    expect(tree.moduleIds).toEqual(['m1', 'm2']);
    expect(tree.chapterIds).toEqual(['ch1', 'ch2']);
    expect(tree.lessonIds).toEqual(['l1', 'l2']);
  });
  it('a repeat restore is idempotent: everything already live is skipped, nothing is restored or created', () => {
    // After a first restore, every incoming id exists and none is trashed.
    const r = classifyRestore(new Set(['l1', 'l2', 'm1']), new Set([]), ['l1', 'l2', 'm1']);
    expect(r.toSkip).toEqual(['l1', 'l2', 'm1']);
    expect(r.toRestore).toEqual([]);
    expect(r.toCreate).toEqual([]);
  });
  it('a trashed lesson is restored in place (same id), never recreated as a new record', () => {
    const r = classifyRestore(new Set(['l1']), new Set(['l1']), ['l1']);
    expect(r.toRestore).toEqual(['l1']);
    expect(r.toCreate).toEqual([]);
  });
});

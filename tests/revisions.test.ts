import { describe, it, expect } from 'vitest';
import { compareSnapshots, sortTimeline } from '../src/lib/revisions';

describe('revision before/after comparison (Phase 1C)', () => {
  it('reports only changed fields', () => {
    const diff = compareSnapshots({ title: 'Old', blocks: [1] }, { title: 'New', blocks: [1] });
    expect(diff).toHaveLength(1);
    expect(diff[0]).toMatchObject({ field: 'title', before: 'Old', after: 'New', change: 'changed' });
  });
  it('reports added and removed fields', () => {
    const diff = compareSnapshots({ a: 1 }, { b: 2 });
    expect(diff.map((d) => d.change).sort()).toEqual(['added', 'removed']);
  });
  it('returns an empty diff for identical snapshots', () => {
    expect(compareSnapshots({ a: { x: 1 } }, { a: { x: 1 } })).toEqual([]);
  });
  it('sorts the activity timeline newest first', () => {
    const sorted = sortTimeline([
      { at: '2026-01-01T00:00:00Z', action: 'create', entity: 'Page' },
      { at: '2026-01-03T00:00:00Z', action: 'publish', entity: 'Page' },
    ]);
    expect(sorted[0].action).toBe('publish');
  });
});

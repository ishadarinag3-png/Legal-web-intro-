import { describe, it, expect } from 'vitest';
import { partitionPreview, previewLessons, publicLessons } from '../src/lib/preview';

const modules = [{ id: 'm1', status: 'PUBLISHED' }, { id: 'm2', status: 'DRAFT' }];
const chapters = [
  { id: 'c1', moduleId: 'm1', status: 'PUBLISHED' },
  { id: 'c2', moduleId: 'm1', status: 'DRAFT' },
  { id: 'c3', moduleId: 'm2', status: 'PUBLISHED' },
];
const lessons = [
  { id: 'l1', chapterId: 'c1', status: 'DRAFT' },
  { id: 'l2', chapterId: 'c2', status: 'PUBLISHED' },
  { id: 'l3', chapterId: 'c3', status: 'PUBLISHED' },
  { id: 'l4', chapterId: 'c1', status: 'PUBLISHED' },
];

describe('Phase 1B student preview / draft privacy', () => {
  it('keeps draft chapters and draft modules private, only counting them', () => {
    const p = partitionPreview(modules, chapters);
    expect(p.visibleChapters.map((c) => c.id)).toEqual(['c1']);
    expect(p.privateChapters).toBe(2);
    expect(p.privateModules).toBe(1);
  });
  it('preview includes draft lessons in published chapters, but not lessons in draft chapters', () => {
    const p = partitionPreview(modules, chapters);
    const visible = previewLessons(lessons, new Set(p.visibleChapters.map((c) => c.id)));
    expect(visible.map((l) => l.id).sort()).toEqual(['l1', 'l4']);
  });
  it('public listings show only published lessons in published chapters', () => {
    const p = partitionPreview(modules, chapters);
    const visible = publicLessons(lessons, new Set(p.visibleChapters.map((c) => c.id)));
    expect(visible.map((l) => l.id)).toEqual(['l4']);
  });
});

import { describe, it, expect } from 'vitest';
import { searchAcademy, type SearchIndex } from '../src/lib/search';

const index: SearchIndex = {
  courses: [{ id: 'co1', title: 'Civil Filing', description: 'File a civil suit', status: 'PUBLISHED', slug: 'civil-filing' }],
  lessons: [{ id: 'l1', title: 'Filing a plaint', text: 'draft the plaint', status: 'PUBLISHED', slug: 'filing-a-plaint', chapterId: 'ch1' }],
  chapters: [{ id: 'ch1', title: 'Filing', moduleId: 'm1' }],
  modules: [{ id: 'm1', title: 'Basics', courseId: 'co1' }],
  judgments: [{ id: 'j1', caseTitle: 'Rao v State', body: 'Supreme Court 2024 ratio', status: 'PUBLISHED' }],
  procedures: [{ id: 'p1', title: 'Filing a civil suit', body: 'filing-civil-suit workflow', status: 'PUBLISHED' }],
  templates: [{ id: 'd1', title: 'Plaint template', description: 'civil pleading', status: 'PUBLISHED' }],
  lessonJudgments: [{ lessonId: 'l1', judgmentId: 'j1' }],
  procedureJudgments: [{ procedureId: 'p1', judgmentId: 'j1' }],
  draftJudgments: [{ draftId: 'd1', judgmentId: 'j1' }],
};

describe('Phase 1B search with relationship context', () => {
  it('a judgment result names its lesson, course, procedure and template', () => {
    const results = searchAcademy(index, 'Rao');
    // The judgment matches, and so do the procedure and template that link
    // to it — relationship context is searchable in both directions.
    expect(results.map((r) => r.kind)).toEqual(['Judgment', 'Procedure', 'Drafting template']);
    const judgment = results.find((r) => r.kind === 'Judgment')!;
    expect(judgment.href).toBe('/case-law/j1');
    expect(judgment.context).toContain('Linked to lesson “Filing a plaint” (Course: Civil Filing · Chapter: Filing)');
    expect(judgment.context).toContain('Supports procedure “Filing a civil suit”');
    expect(judgment.context).toContain('Referenced by drafting template “Plaint template”');
  });
  it('a lesson result names its course and chapter and opens the lesson page', () => {
    const results = searchAcademy(index, 'plaint');
    const lesson = results.find((r) => r.kind === 'Lesson');
    expect(lesson?.href).toBe('/lessons/filing-a-plaint');
    expect(lesson?.context).toBe('Course: Civil Filing · Chapter: Filing');
  });
  it('public search hides drafts', () => {
    const draftIndex: SearchIndex = { ...index, judgments: [{ id: 'j2', caseTitle: 'Rao draft', body: '', status: 'DRAFT' }] };
    expect(searchAcademy(draftIndex, 'Rao draft', true)).toHaveLength(0);
    expect(searchAcademy(draftIndex, 'Rao draft', false)).toHaveLength(1);
  });
});

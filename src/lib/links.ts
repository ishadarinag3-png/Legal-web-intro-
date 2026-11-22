// Phase 1B — two-way judgment links and lesson-section helpers.
// Pure functions (no database, no I/O) so they are unit-testable.
// One judgment record is stored once and linked from many lessons,
// procedures and drafting templates; links are deduplicated everywhere.

import { LESSON_SECTIONS, LESSON_SECTION_LABELS, type LessonSectionKey } from './modules';

/** Deduplicate an id list, keeping first-seen order. [1,1] becomes [1]. */
export function dedupeIds(ids: (string | number)[]): (string | number)[] {
  return [...new Set(ids.filter((id) => id !== '' && id !== null && id !== undefined))];
}

/** Ordered lesson sections for one lesson, with empty sections hidden. */
export function lessonSectionEntries(sections: Record<string, unknown>): { key: LessonSectionKey; label: string; text: string; steps: boolean; list: boolean }[] {
  const out: { key: LessonSectionKey; label: string; text: string; steps: boolean; list: boolean }[] = [];
  for (const key of LESSON_SECTIONS) {
    const raw = sections?.[key];
    const text = typeof raw === 'string' ? raw : raw == null ? '' : String(raw);
    if (!text.trim()) continue; // empty sections are hidden from students
    out.push({ key, label: LESSON_SECTION_LABELS[key], text, steps: key === 'stepByStep', list: key === 'objectives' || key === 'downloadableRefs' });
  }
  return out;
}

/** Split a step-by-step block into numbered steps (one step per line). */
export function splitSteps(text: string): string[] {
  return text.split('\n').map((s) => s.replace(/^\s*(step\s*)?\d+[.)]\s*/i, '').trim()).filter(Boolean);
}

/** Split a one-per-line list (objectives, references, documents). */
export function splitLines(text: string): string[] {
  return text.split('\n').map((s) => s.replace(/^\s*[-•*]\s*/, '').trim()).filter(Boolean);
}

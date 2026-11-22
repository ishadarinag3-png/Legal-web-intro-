import { describe, it, expect } from 'vitest';
import { dedupeIds, lessonSectionEntries, splitSteps, splitLines } from '../src/lib/links';
import { LESSON_SECTIONS } from '../src/lib/modules';

describe('Phase 1B judgment links', () => {
  it('dedupes duplicate judgment ids, keeping order', () => {
    expect(dedupeIds(['a', 'a', 'b', 'a'])).toEqual(['a', 'b']);
    expect(dedupeIds([1, 1])).toEqual([1]);
  });
  it('has exactly 16 lesson sections in the hosted order', () => {
    expect(LESSON_SECTIONS).toEqual([
      'objectives', 'prerequisites', 'introduction', 'statutoryFramework', 'explanation',
      'procedureSteps', 'stepByStep', 'precedents', 'illustrations', 'draftingExamples',
      'commonMistakes', 'practiceExercises', 'mcqs', 'downloadableRefs', 'summary', 'furtherReading',
    ]);
  });
});

describe('lesson sections', () => {
  it('renders the 16 sections in order and hides empty ones', () => {
    const entries = lessonSectionEntries({ objectives: 'Goals', stepByStep: '1. File\n2. Serve', illustrations: '', summary: 'Done' });
    expect(entries.map((e) => e.key)).toEqual(['objectives', 'stepByStep', 'summary']);
    expect(entries.find((e) => e.key === 'stepByStep')?.steps).toBe(true);
    expect(entries.find((e) => e.key === 'stepByStep')?.label).toBe('7 · Step-by-step instructions');
  });
  it('numbers step-by-step instructions', () => {
    expect(splitSteps('1. File the suit\n2. Pay the fee\nServe summons')).toEqual(['File the suit', 'Pay the fee', 'Serve summons']);
  });
  it('splits one-per-line lists', () => {
    expect(splitLines('- Vakalatnama\n- Plaint\n• Court fee')).toEqual(['Vakalatnama', 'Plaint', 'Court fee']);
  });
});

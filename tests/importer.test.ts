import { describe, it, expect } from 'vitest';
import { validateImportFile, splitDuplicates } from '../src/lib/importer';

describe('validated import (Phase 1C)', () => {
  it('accepts a well-formed export-shaped file', () => {
    const r = validateImportFile({ version: '1.2.0', pages: [{ slug: 'about', title: 'About' }], judgments: [{ caseTitle: 'A v B' }] });
    expect(r.ok).toBe(true);
    expect(r.summary.pages).toBe(1);
    expect(r.summary.judgments).toBe(1);
  });
  it('refuses a file with one invalid record, even if the rest is valid', () => {
    const r = validateImportFile({ pages: [{ slug: 'ok', title: 'OK' }], judgments: [{ court: 'SC' }] });
    expect(r.ok).toBe(false);
    expect(r.errors.some((e) => e.collection === 'judgments')).toBe(true);
  });
  it('refuses a non-object file and duplicate slugs inside the file', () => {
    expect(validateImportFile('nope').ok).toBe(false);
    const r = validateImportFile({ pages: [{ slug: 'x', title: '1' }, { slug: 'x', title: '2' }] });
    expect(r.ok).toBe(false);
  });
  it('splits duplicates by slug without overwriting', () => {
    const { fresh, duplicates } = splitDuplicates([{ slug: 'a', title: 'A' }, { slug: 'b', title: 'B' }], new Set(['a']), 'slug');
    expect(fresh).toHaveLength(1);
    expect(duplicates).toHaveLength(1);
  });
});

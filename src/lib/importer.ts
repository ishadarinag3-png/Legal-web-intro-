import { isSafeStorageKey } from '@/lib/files';
// Phase 1C — validated JSON import (pure functions, no database).
// An import file is the shape produced by GET /api/export (and by
// POST /api/backups): { version, pages, courses, judgments, procedures,
// templates, files, nav, modules, settings }.
// Rules enforced here and in the API route:
//  - The whole file is validated BEFORE anything is written. One invalid
//    record refuses the entire file (all-or-nothing rollback): a valid
//    record sitting in the same file as an invalid one is NOT imported.
//  - Imports arrive as DRAFT, never as published, whatever the file says.
//  - A record whose id (or slug, for pages/courses) already exists is
//    skipped as a duplicate — nothing already in the database is
//    overwritten by an import.
//  - File entries in an import are metadata only (no file bytes); they
//    are imported as unattached metadata records, never as live files.

export type ImportError = { collection: string; index: number; problem: string };

export type ImportSummary = {
  pages: number; courses: number; judgments: number;
  procedures: number; templates: number; files: number;
};

const STATUSES = new Set(['DRAFT', 'PUBLISHED', 'SCHEDULED', 'ARCHIVED']);

function checkRecords(collection: string, records: unknown, required: string[], errors: ImportError[]): Record<string, unknown>[] {
  if (records === undefined) return [];
  if (!Array.isArray(records)) { errors.push({ collection, index: -1, problem: `${collection} must be an array.` }); return []; }
  const out: Record<string, unknown>[] = [];
  records.forEach((rec, index) => {
    if (!rec || typeof rec !== 'object' || Array.isArray(rec)) { errors.push({ collection, index, problem: 'Record must be an object.' }); return; }
    const r = rec as Record<string, unknown>;
    for (const field of required) {
      if (r[field] === undefined || r[field] === null || r[field] === '') errors.push({ collection, index, problem: `Missing required field: ${field}.` });
    }
    if (r.status !== undefined && typeof r.status === 'string' && !STATUSES.has(r.status)) errors.push({ collection, index, problem: `Invalid status: ${r.status}.` });
    out.push(r);
  });
  return out;
}

/** Validate an import file. Returns errors (empty = valid) and a summary of what it contains. */
export function validateImportFile(data: unknown): { ok: boolean; errors: ImportError[]; summary: ImportSummary } {
  const errors: ImportError[] = [];
  const summary: ImportSummary = { pages: 0, courses: 0, judgments: 0, procedures: 0, templates: 0, files: 0 };
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ok: false, errors: [{ collection: 'file', index: -1, problem: 'Import file must be a JSON object.' }], summary };
  const d = data as Record<string, unknown>;
  const pages = checkRecords('pages', d.pages, ['slug', 'title'], errors);
  const courses = checkRecords('courses', d.courses, ['slug', 'title'], errors);
  const judgments = checkRecords('judgments', d.judgments, ['caseTitle'], errors);
  const procedures = checkRecords('procedures', d.procedures, ['title', 'category'], errors);
  const templates = checkRecords('templates', d.templates, ['title', 'category'], errors);
  const files = checkRecords('files', d.files, ['originalName', 'storageKey'], errors);
  files.forEach((f, index) => {
    if (!isSafeStorageKey(f.storageKey)) errors.push({ collection: 'files', index, problem: `Invalid storageKey: ${String(f.storageKey)}.` });
  });
  summary.pages = pages.length; summary.courses = courses.length; summary.judgments = judgments.length;
  summary.procedures = procedures.length; summary.templates = templates.length; summary.files = files.length;
  // Duplicate ids/slugs inside the file itself are also an error.
  for (const [collection, records, key] of [['pages', pages, 'slug'], ['courses', courses, 'slug'], ['judgments', judgments, 'id'], ['procedures', procedures, 'id'], ['templates', templates, 'id']] as const) {
    const seen = new Set<string>();
    records.forEach((r, index) => { const v = String(r[key] ?? r.id ?? ''); if (v && seen.has(v)) errors.push({ collection, index, problem: `Duplicate ${key} in file: ${v}.` }); seen.add(v); });
  }
  return { ok: errors.length === 0, errors, summary };
}

/** Split incoming records into new ones and duplicates (by id, or slug for pages/courses). */
export function splitDuplicates<T extends Record<string, unknown>>(incoming: T[], existingIds: Set<string>, key: 'id' | 'slug'): { fresh: T[]; duplicates: T[] } {
  const fresh: T[] = []; const duplicates: T[] = [];
  for (const r of incoming) { const v = String(r[key] ?? r.id ?? ''); (v && existingIds.has(v) ? duplicates : fresh).push(r); }
  return { fresh, duplicates };
}

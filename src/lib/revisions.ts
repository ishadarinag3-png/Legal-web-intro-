// Phase 1C — revision before/after comparison and activity timeline.
// Pure functions, no database, so they are unit-testable.
// A snapshot is a plain JSON object (e.g. { title, blocks } for a page,
// { sections } for a lesson, { content, version } for a template).
// compareSnapshots returns one entry per top-level field that changed,
// with the old and new values serialised so the admin UI can render a
// readable before/after view. Unchanged fields are omitted; added and
// removed fields are reported as such.

export type FieldDiff = { field: string; before: string; after: string; change: 'changed' | 'added' | 'removed' };

function serialise(value: unknown): string {
  if (value === undefined) return '(not set)';
  if (value === null) return '(empty)';
  if (typeof value === 'string') return value === '' ? '(empty)' : value;
  return JSON.stringify(value) ?? '(empty)';
}

export function compareSnapshots(before: Record<string, unknown>, after: Record<string, unknown>): FieldDiff[] {
  const out: FieldDiff[] = [];
  const keys = [...new Set([...Object.keys(before || {}), ...Object.keys(after || {})])].sort();
  for (const key of keys) {
    const b = serialise(before?.[key]);
    const a = serialise(after?.[key]);
    if (b === a) continue;
    const change = !(key in (before || {})) ? 'added' : !(key in (after || {})) ? 'removed' : 'changed';
    out.push({ field: key, before: b, after: a, change });
  }
  return out;
}

/** One timeline entry for the combined publication & activity timeline. */
export type TimelineEntry = { at: string; action: string; entity: string; entityId?: string; note?: string };

export function sortTimeline(entries: TimelineEntry[]): TimelineEntry[] {
  return [...entries].sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
}

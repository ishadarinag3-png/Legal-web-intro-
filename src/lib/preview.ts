// Phase 1B — true student-view course preview.
// A preview shows the course as a student would see it: draft lessons are
// included (that is what the preview is for), but modules and chapters still
// marked draft stay private and are only counted, never shown.
// Public listings enforce the same rule server-side: only PUBLISHED modules,
// chapters and lessons are visible there.

export type PreviewNode = { id: string; status: string; [key: string]: unknown };

/** Split chapters into visible (published, under a published module) and private. */
export function partitionPreview(
  modules: PreviewNode[],
  chapters: { id: string; moduleId: string; status: string }[],
): { visibleModules: PreviewNode[]; visibleChapters: { id: string; moduleId: string; status: string }[]; privateModules: number; privateChapters: number } {
  const visibleModules = modules.filter((m) => m.status === 'PUBLISHED');
  const visibleModuleIds = new Set(visibleModules.map((m) => m.id));
  const visibleChapters = chapters.filter((c) => c.status === 'PUBLISHED' && visibleModuleIds.has(c.moduleId));
  return {
    visibleModules,
    visibleChapters,
    privateModules: modules.length - visibleModules.length,
    privateChapters: chapters.length - visibleChapters.length,
  };
}

/** Lessons visible in a student preview: only those in visible chapters. */
export function previewLessons<T extends { chapterId: string }>(lessons: T[], visibleChapterIds: Set<string>): T[] {
  return lessons.filter((l) => visibleChapterIds.has(l.chapterId));
}

/** Lessons visible on the public site: published lessons in published chapters. */
export function publicLessons<T extends { chapterId: string; status: string }>(lessons: T[], visibleChapterIds: Set<string>): T[] {
  return lessons.filter((l) => l.status === 'PUBLISHED' && visibleChapterIds.has(l.chapterId));
}

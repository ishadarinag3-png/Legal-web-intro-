// Phase 1B — search with relationship context, in both directions.
// Pure functions over plain rows so they are unit-testable. A result carries
// a `context` string naming the relationship (which course/lesson a judgment
// belongs to, which judgments support a procedure, …) and an `href` that
// opens the right page. Public search only matches PUBLISHED rows.

export type SearchRow = { id: string; title: string; body: string; status: string };
export type SearchResult = { kind: string; id: string; title: string; snippet: string; status: string; context: string; href: string };

export type SearchIndex = {
  courses: { id: string; title: string; description: string; status: string; slug: string }[];
  lessons: { id: string; title: string; text: string; status: string; slug: string; chapterId: string }[];
  chapters: { id: string; title: string; moduleId: string }[];
  modules: { id: string; title: string; courseId: string }[];
  judgments: { id: string; caseTitle: string; body: string; status: string }[];
  procedures: { id: string; title: string; body: string; status: string }[];
  templates: { id: string; title: string; description: string; status: string }[];
  lessonJudgments: { lessonId: string; judgmentId: string }[];
  procedureJudgments: { procedureId: string; judgmentId: string }[];
  draftJudgments: { draftId: string; judgmentId: string }[];
};

// Load the full index from the database (server components / API routes).
export async function loadSearchIndex(): Promise<SearchIndex> {
  const { prisma } = await import('./prisma');
  const [courses, lessons, chapters, modules, judgments, procedures, templates, lessonJudgments, procedureJudgments, draftJudgments] = await Promise.all([
    prisma.course.findMany({ where: { deletedAt: null } }),
    prisma.lesson.findMany({ where: { deletedAt: null } }),
    prisma.chapter.findMany(),
    prisma.courseModule.findMany(),
    prisma.judgment.findMany({ where: { deletedAt: null } }),
    prisma.procedure.findMany({ where: { deletedAt: null } }),
    prisma.draftingTemplate.findMany({ where: { deletedAt: null } }),
    prisma.lessonJudgment.findMany(),
    prisma.procedureJudgment.findMany(),
    prisma.draftJudgment.findMany(),
  ]);
  return {
    courses: courses.map((c) => ({ id: c.id, title: c.title, description: c.description, status: c.status, slug: c.slug })),
    lessons: lessons.map((l) => ({ id: l.id, title: l.title, text: Object.values((l.sections ?? {}) as Record<string, unknown>).filter((v) => typeof v === 'string').join(' '), status: l.status, slug: l.slug, chapterId: l.chapterId })),
    chapters: chapters.map((c) => ({ id: c.id, title: c.title, moduleId: c.moduleId })),
    modules: modules.map((m) => ({ id: m.id, title: m.title, courseId: m.courseId })),
    judgments: judgments.map((j) => ({ id: j.id, caseTitle: j.caseTitle, body: [j.court, j.neutralCitation, (j.reportedCitations ?? []).join(' '), j.subject, j.holding].filter(Boolean).join(' '), status: j.status })),
    procedures: procedures.map((p) => ({ id: p.id, title: p.title, body: `${p.category} ${JSON.stringify(p.steps ?? [])}`, status: p.status })),
    templates: templates.map((t) => ({ id: t.id, title: t.title, description: '', status: t.status })),
    lessonJudgments,
    procedureJudgments,
    draftJudgments,
  };
}

export function searchAcademy(index: SearchIndex, query: string, publicOnly = true): SearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const out: SearchResult[] = [];
  const visible = (status: string) => !publicOnly || status === 'PUBLISHED';
  const match = (kind: string, id: string, title: string, body: string, status: string, context: string, href: string) => {
    if ((`${title} ${body} ${context}`).toLowerCase().includes(q) && visible(status)) {
      out.push({ kind, id, title, snippet: body.slice(0, 180), status, context, href });
    }
  };
  const lessonCtx = (lessonId: string) => {
    const l = index.lessons.find((x) => x.id === lessonId);
    if (!l) return '';
    const ch = index.chapters.find((c) => c.id === l.chapterId);
    const mod = ch ? index.modules.find((m) => m.id === ch.moduleId) : undefined;
    const co = mod ? index.courses.find((c) => c.id === mod.courseId) : undefined;
    return [co ? `Course: ${co.title}` : '', ch ? `Chapter: ${ch.title}` : ''].filter(Boolean).join(' · ');
  };
  const judgmentTitle = (id: string) => index.judgments.find((j) => j.id === id)?.caseTitle ?? '';
  for (const c of index.courses) match('Course', c.id, c.title, c.description, c.status, `${index.modules.filter((m) => m.courseId === c.id).length} module(s)`, `/courses/${c.slug}`);
  for (const l of index.lessons) match('Lesson', l.id, l.title, l.text, l.status, lessonCtx(l.id), `/lessons/${l.slug}`);
  for (const j of index.judgments) {
    const ctx = [
      ...index.lessonJudgments.filter((x) => x.judgmentId === j.id).map((x) => { const l = index.lessons.find((y) => y.id === x.lessonId); return l ? `Linked to lesson “${l.title}” (${lessonCtx(l.id)})` : ''; }),
      ...index.procedureJudgments.filter((x) => x.judgmentId === j.id).map((x) => { const p = index.procedures.find((y) => y.id === x.procedureId); return p ? `Supports procedure “${p.title}”` : ''; }),
      ...index.draftJudgments.filter((x) => x.judgmentId === j.id).map((x) => { const d = index.templates.find((y) => y.id === x.draftId); return d ? `Referenced by drafting template “${d.title}”` : ''; }),
    ].filter(Boolean).join(' · ');
    match('Judgment', j.id, j.caseTitle, j.body, j.status, ctx, `/case-law/${j.id}`);
  }
  for (const p of index.procedures) match('Procedure', p.id, p.title, p.body, p.status, index.procedureJudgments.filter((x) => x.procedureId === p.id).map((x) => `Supporting judgment: ${judgmentTitle(x.judgmentId)}`).filter(Boolean).join(' · '), `/procedures/${p.id}`);
  for (const d of index.templates) match('Drafting template', d.id, d.title, d.description, d.status, index.draftJudgments.filter((x) => x.draftId === d.id).map((x) => `Case-law reference: ${judgmentTitle(x.judgmentId)}`).filter(Boolean).join(' · '), `/drafting/${d.id}`);
  return out.slice(0, 60);
}

// Shared scheduled-publishing logic (used by /api/cron/publish-due).
// Phase 1B: every content type with a schedule date publishes when due —
// pages, courses, lessons, judgments, procedures and drafting templates.
// A SCHEDULED item with no date is never auto-published; only items whose
// scheduledAt has passed flip to PUBLISHED.
import { prisma } from './prisma';
export async function publishDue(now = new Date()) {
  const due = { status: 'SCHEDULED' as const, scheduledAt: { lte: now } };
  // Pages need their draft promoted to the published snapshot on publish
  // (Phase 1C draft/published separation), so they are handled one by one.
  const duePages = await prisma.page.findMany({ where: due, include: { blocks: true } });
  for (const page of duePages) {
    await prisma.page.update({ where: { id: page.id }, data: { status: 'PUBLISHED', scheduledAt: null, publishedSnapshot: { blocks: page.blocks, title: page.title }, publishedTitle: page.title, hasUnpublishedEdits: false } });
  }
  const [courses, lessons, judgments, procedures, templates] = await Promise.all([
    prisma.course.updateMany({ where: due, data: { status: 'PUBLISHED' } }),
    prisma.lesson.updateMany({ where: due, data: { status: 'PUBLISHED' } }),
    prisma.judgment.updateMany({ where: due, data: { status: 'PUBLISHED' } }),
    prisma.procedure.updateMany({ where: due, data: { status: 'PUBLISHED' } }),
    prisma.draftingTemplate.updateMany({ where: due, data: { status: 'PUBLISHED' } }),
  ]);
  return {
    publishedPages: duePages.length,
    publishedCourses: courses.count,
    publishedLessons: lessons.count,
    publishedJudgments: judgments.count,
    publishedProcedures: procedures.count,
    publishedTemplates: templates.count,
    at: now.toISOString(),
  };
}

import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { dedupeIds } from '@/lib/links';
import { withApi } from '@/lib/api';
// Phase 1B — true student-view course preview (admin only).
// Returns the course as a student would see it, with a DRAFT watermark in
// the admin UI: draft lessons are included (that is what the preview is
// for), but modules and chapters still marked draft stay private and are
// only counted (privateModules / privateChapters), never shown.
// Phase 1C: CourseModule now has a status, so module-level privacy is
// enforced here too — visible modules are PUBLISHED modules only.
export const GET = withApi(async(_req: Request, { params }: { params: Promise<{ id: string }> })  =>{
  await requireRole(['OWNER', 'EDITOR', 'LEGAL_EDITOR', 'INSTRUCTOR']);
  const { id } = await params;
  const course = await prisma.course.findUnique({ where: { id } });
  if (!course || course.deletedAt) return NextResponse.json({ error: 'Course not found' }, { status: 404 });
  const modules = await prisma.courseModule.findMany({ where: { courseId: id }, orderBy: { sortOrder: 'asc' } });
  const visibleModules = modules.filter((m) => m.status === 'PUBLISHED');
  const moduleIds = new Set(visibleModules.map((m) => m.id));
  const allChapters = await prisma.chapter.findMany({ where: { moduleId: { in: [...new Set(modules.map((m) => m.id))] } }, orderBy: { sortOrder: 'asc' } });
  const visibleChapters = allChapters.filter((c) => c.status === 'PUBLISHED' && moduleIds.has(c.moduleId));
  const visibleChapterIds: Set<string> = new Set(visibleChapters.map((c) => c.id));
  const lessons = await prisma.lesson.findMany({ where: { deletedAt: null }, orderBy: { sortOrder: 'asc' }, include: { judgments: { select: { judgmentId: true } } } });
  // Same rule as previewLessons() in src/lib/preview.ts, inlined so the
  // Prisma payload type (lesson + its judgment links) is preserved.
  const visibleLessons = lessons.filter((l) => visibleChapterIds.has(l.chapterId));
  return NextResponse.json({
    isDraftPreview: true,
    course,
    modules: visibleModules.map((m) => ({ id: m.id, courseId: m.courseId, title: m.title, sortOrder: m.sortOrder })),
    chapters: visibleChapters,
    lessons: visibleLessons.map((l) => ({ ...l, judgmentIds: dedupeIds(l.judgments.map((x) => x.judgmentId)) })),
    privateModules: modules.length - visibleModules.length,
    privateChapters: allChapters.length - visibleChapters.length,
  });
});

import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { LESSON_SECTIONS } from '@/lib/modules'; import { dedupeIds } from '@/lib/links';
// GET lists lessons with their linked judgment ids. ?chapterId= filters;
// ?public=1 returns published lessons only (public listings).
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const lessons = await prisma.lesson.findMany({
    where: { deletedAt: null, ...(q.get('chapterId') ? { chapterId: q.get('chapterId')! } : {}), ...(q.get('public') === '1' ? { status: 'PUBLISHED' } : {}) },
    orderBy: { sortOrder: 'asc' },
    include: { judgments: { select: { judgmentId: true } } },
  });
  return NextResponse.json(lessons.map((l) => ({ ...l, judgmentIds: dedupeIds(l.judgments.map((x) => x.judgmentId)) })));
}
// POST creates a lesson; sections must only use the 16 known keys, and
// judgmentIds are deduplicated before linking (duplicate ids store once).
export async function POST(req: Request) {
  await requireRole(['SUPER_ADMIN', 'CONTENT_ADMIN', 'INSTRUCTOR']);
  const b = await req.json();
  const sections: Record<string, unknown> = {};
  for (const k of LESSON_SECTIONS) if (b.sections?.[k] !== undefined) sections[k] = b.sections[k];
  const l = await prisma.lesson.create({ data: { chapterId: b.chapterId, slug: b.slug, title: b.title, sections, ...(b.scheduledAt ? { scheduledAt: new Date(b.scheduledAt) } : {}) } });
  const judgmentIds = dedupeIds((b.judgmentIds ?? []) as string[]);
  if (judgmentIds.length > 0) await prisma.lessonJudgment.createMany({ data: judgmentIds.map((judgmentId) => ({ lessonId: l.id, judgmentId: String(judgmentId) })), skipDuplicates: true });
  return NextResponse.json({ ...l, judgmentIds }, { status: 201 });
}

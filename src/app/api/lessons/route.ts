import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole, currentUser } from '@/lib/auth'; import { LESSON_SECTIONS } from '@/lib/modules'; import { dedupeIds } from '@/lib/links'; import type { Prisma } from '@/generated/prisma/client';
import { withApi } from '@/lib/api';
// GET lists lessons with their linked judgment ids. ?chapterId= filters.
// Phase 1D — this endpoint used to return ALL lessons, drafts included,
// to any caller. Now it is public-only by default: ?all=1 is admin-only
// and returns drafts too; everyone else sees PUBLISHED lessons only.
export const GET = withApi(async(req: Request)  =>{
  const q = new URL(req.url).searchParams;
  if (q.get('all') === '1') await requireRole(['OWNER', 'EDITOR', 'LEGAL_EDITOR', 'INSTRUCTOR']);
  const u = await currentUser();
  const isAdmin = !!u && ['OWNER', 'EDITOR', 'LEGAL_EDITOR', 'INSTRUCTOR'].includes(u.role);
  const lessons = await prisma.lesson.findMany({
    where: { deletedAt: null, ...(q.get('chapterId') ? { chapterId: q.get('chapterId')! } : {}), ...(isAdmin ? {} : { status: 'PUBLISHED' }) },
    orderBy: { sortOrder: 'asc' },
    include: { judgments: { select: { judgmentId: true } } },
  });
  return NextResponse.json(lessons.map((l) => ({ ...l, judgmentIds: dedupeIds(l.judgments.map((x) => x.judgmentId)) })));
});
// POST creates a lesson; sections must only use the 16 known keys, and
// judgmentIds are deduplicated before linking (duplicate ids store once).
export const POST = withApi(async(req: Request)  =>{
  await requireRole(['OWNER', 'EDITOR', 'INSTRUCTOR']);
  const b = await req.json();
  const sections: Record<string, Prisma.InputJsonValue> = {};
  for (const k of LESSON_SECTIONS) if (b.sections?.[k] !== undefined) sections[k] = b.sections[k];
  const l = await prisma.lesson.create({ data: { chapterId: b.chapterId, slug: b.slug, title: b.title, sections, ...(b.scheduledAt ? { scheduledAt: new Date(b.scheduledAt) } : {}) } });
  const judgmentIds = dedupeIds((b.judgmentIds ?? []) as string[]);
  if (judgmentIds.length > 0) await prisma.lessonJudgment.createMany({ data: judgmentIds.map((judgmentId) => ({ lessonId: l.id, judgmentId: String(judgmentId) })), skipDuplicates: true });
  return NextResponse.json({ ...l, judgmentIds }, { status: 201 });
});

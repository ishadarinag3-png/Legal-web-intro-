import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { compareSnapshots } from '@/lib/revisions';
import { withApi } from '@/lib/api';
// Phase 1C — revision comparison. GET returns a revision plus a
// before/after field comparison against the previous revision of the
// same page/lesson/template (or against the current content when there
// is no earlier revision), for the admin before/after view.
export const GET = withApi(async(_req: Request, { params }: { params: Promise<{ id: string }> })  =>{
  await requireRole(['OWNER', 'EDITOR', 'LEGAL_EDITOR']);
  const { id } = await params;
  const rev = await prisma.revision.findUnique({ where: { id } });
  if (!rev) return NextResponse.json({ error: 'Revision not found' }, { status: 404 });
  const earlier = await prisma.revision.findFirst({
    where: { id: { not: id }, ...(rev.pageId ? { pageId: rev.pageId } : rev.lessonId ? { lessonId: rev.lessonId } : rev.draftingTemplateId ? { draftingTemplateId: rev.draftingTemplateId } : {}) },
    orderBy: { createdAt: 'desc' },
  });
  const before = (earlier?.snapshot || {}) as Record<string, unknown>;
  const after = (rev.snapshot || {}) as Record<string, unknown>;
  return NextResponse.json({ revision: rev, comparison: compareSnapshots(before, after), previousRevisionId: earlier?.id || null });
});

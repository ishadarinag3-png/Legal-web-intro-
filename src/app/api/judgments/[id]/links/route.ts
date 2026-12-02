import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole, currentUser } from '@/lib/auth'; import { dedupeIds } from '@/lib/links';
import { withApi } from '@/lib/api';
// Phase 1B — one endpoint for a judgment's links in both directions.
// GET returns { lessonIds, procedureIds, draftIds } for the judgment.
// POST { owner: 'lesson' | 'procedure' | 'draft', ownerId, linked: true|false }
// links or unlinks one judgment; a duplicate link is never created and
// unlinking a link that does not exist is a no-op.
export const GET = withApi(async(_req: Request, { params }: { params: Promise<{ id: string }> })  =>{
  const { id } = await params;
  const j = await prisma.judgment.findUnique({ where: { id }, include: { lessons: { select: { lessonId: true } }, procedures: { select: { procedureId: true } }, templates: { select: { draftId: true } } } });
  // Phase 1D — a draft judgment's link graph is admin data.
  if (j && j.status !== 'PUBLISHED') { const u = await currentUser(); if (!u || !['OWNER', 'EDITOR', 'LEGAL_EDITOR'].includes(u.role)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }
  if (!j) return NextResponse.json({ error: 'Judgment not found' }, { status: 404 });
  return NextResponse.json({ judgmentId: id, lessonIds: dedupeIds(j.lessons.map((x) => x.lessonId)), procedureIds: dedupeIds(j.procedures.map((x) => x.procedureId)), draftIds: dedupeIds(j.templates.map((x) => x.draftId)) });
});
export const POST = withApi(async(req: Request, { params }: { params: Promise<{ id: string }> })  =>{
  await requireRole(['OWNER', 'EDITOR']);
  const { id } = await params;
  const b = await req.json();
  const owner = String(b.owner);
  const ownerId = String(b.ownerId);
  const linked = b.linked !== false;
  const judgment = await prisma.judgment.findUnique({ where: { id } });
  if (!judgment) return NextResponse.json({ error: 'Judgment not found' }, { status: 404 });
  if (owner === 'lesson') {
    const existing = await prisma.lessonJudgment.findUnique({ where: { lessonId_judgmentId: { lessonId: ownerId, judgmentId: id } } });
    if (linked && !existing) await prisma.lessonJudgment.create({ data: { lessonId: ownerId, judgmentId: id } });
    if (!linked && existing) await prisma.lessonJudgment.delete({ where: { lessonId_judgmentId: { lessonId: ownerId, judgmentId: id } } });
  } else if (owner === 'procedure') {
    const existing = await prisma.procedureJudgment.findUnique({ where: { procedureId_judgmentId: { procedureId: ownerId, judgmentId: id } } });
    if (linked && !existing) await prisma.procedureJudgment.create({ data: { procedureId: ownerId, judgmentId: id } });
    if (!linked && existing) await prisma.procedureJudgment.delete({ where: { procedureId_judgmentId: { procedureId: ownerId, judgmentId: id } } });
  } else if (owner === 'draft') {
    const existing = await prisma.draftJudgment.findUnique({ where: { draftId_judgmentId: { draftId: ownerId, judgmentId: id } } });
    if (linked && !existing) await prisma.draftJudgment.create({ data: { draftId: ownerId, judgmentId: id } });
    if (!linked && existing) await prisma.draftJudgment.delete({ where: { draftId_judgmentId: { draftId: ownerId, judgmentId: id } } });
  } else {
    return NextResponse.json({ error: 'owner must be lesson, procedure or draft' }, { status: 400 });
  }
  return NextResponse.json({ ok: true, judgmentId: id, owner, ownerId, linked });
});

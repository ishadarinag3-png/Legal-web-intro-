import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole, currentUser } from '@/lib/auth'; import { dedupeIds } from '@/lib/links';
import { withApi } from '@/lib/api';
// Link ONE judgment to MANY lessons without duplicating the judgment record.
// POST links (idempotent: linking twice stores one link); DELETE unlinks.
export const GET = withApi(async(_req: Request, { params }: { params: Promise<{ id: string }> })  =>{
  const { id } = await params;
  // Phase 1D — a draft lesson's judgment links are admin data.
  const lesson = await prisma.lesson.findUnique({ where: { id }, select: { status: true, deletedAt: true } });
  if (!lesson || lesson.deletedAt) return NextResponse.json({ error: 'Lesson not found' }, { status: 404 });
  if (lesson.status !== 'PUBLISHED') { const u = await currentUser(); if (!u || !['OWNER', 'EDITOR', 'LEGAL_EDITOR', 'INSTRUCTOR'].includes(u.role)) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 }); }
  const links = await prisma.lessonJudgment.findMany({ where: { lessonId: id } });
  return NextResponse.json({ lessonId: id, judgmentIds: dedupeIds(links.map((x) => x.judgmentId)) });
});
export const POST = withApi(async(req: Request, { params }: { params: Promise<{ id: string }> })  =>{
  await requireRole(['OWNER', 'EDITOR']);
  const { id } = await params;
  const b = await req.json();
  const judgment = await prisma.judgment.findUnique({ where: { id: String(b.judgmentId) } });
  if (!judgment) return NextResponse.json({ error: 'Judgment not found' }, { status: 404 });
  const existing = await prisma.lessonJudgment.findUnique({ where: { lessonId_judgmentId: { lessonId: id, judgmentId: String(b.judgmentId) } } });
  if (!existing) await prisma.lessonJudgment.create({ data: { lessonId: id, judgmentId: String(b.judgmentId) } });
  return NextResponse.json({ ok: true }, { status: 201 });
});
export const DELETE = withApi(async(req: Request, { params }: { params: Promise<{ id: string }> })  =>{
  await requireRole(['OWNER', 'EDITOR']);
  const { id } = await params;
  const b = await req.json();
  await prisma.lessonJudgment.deleteMany({ where: { lessonId: id, judgmentId: String(b.judgmentId) } });
  return NextResponse.json({ ok: true });
});

import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { dedupeIds } from '@/lib/links';
// Link ONE judgment to MANY lessons without duplicating the judgment record.
// POST links (idempotent: linking twice stores one link); DELETE unlinks.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const links = await prisma.lessonJudgment.findMany({ where: { lessonId: id } });
  return NextResponse.json({ lessonId: id, judgmentIds: dedupeIds(links.map((x) => x.judgmentId)) });
}
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireRole(['SUPER_ADMIN', 'CONTENT_ADMIN']);
  const { id } = await params;
  const b = await req.json();
  const judgment = await prisma.judgment.findUnique({ where: { id: String(b.judgmentId) } });
  if (!judgment) return NextResponse.json({ error: 'Judgment not found' }, { status: 404 });
  const existing = await prisma.lessonJudgment.findUnique({ where: { lessonId_judgmentId: { lessonId: id, judgmentId: String(b.judgmentId) } } });
  if (!existing) await prisma.lessonJudgment.create({ data: { lessonId: id, judgmentId: String(b.judgmentId) } });
  return NextResponse.json({ ok: true }, { status: 201 });
}
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireRole(['SUPER_ADMIN', 'CONTENT_ADMIN']);
  const { id } = await params;
  const b = await req.json();
  await prisma.lessonJudgment.deleteMany({ where: { lessonId: id, judgmentId: String(b.judgmentId) } });
  return NextResponse.json({ ok: true });
}

import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { dedupeIds } from '@/lib/links';
import { withApi } from '@/lib/api';
// PATCH edits a drafting template: the previous version is snapshotted into
// Revision first, then the version number increments — so editing a v1
// template creates v2 with a v1 history entry. Judgment links are replaced
// (deduplicated) when judgmentIds is passed.
export const PATCH = withApi(async(req: Request, { params }: { params: Promise<{ id: string }> })  =>{
  const u = await requireRole(['OWNER', 'EDITOR']);
  const { id } = await params;
  const b = await req.json();
  const old = await prisma.draftingTemplate.findUnique({ where: { id } });
  if (!old) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  await prisma.revision.create({ data: { draftingTemplateId: id, snapshot: { version: old.version, title: old.title, content: old.content }, note: `v${old.version}`, authorId: u.id } });
  const data: Record<string, unknown> = { version: old.version + 1 };
  for (const k of ['title', 'category', 'content', 'status'] as const) if (b[k] !== undefined) data[k] = b[k];
  if (b.scheduledAt !== undefined) data.scheduledAt = b.scheduledAt ? new Date(b.scheduledAt) : null;
  const updated = await prisma.draftingTemplate.update({ where: { id }, data: data as never });
  if (b.judgmentIds !== undefined) {
    const judgmentIds = dedupeIds(b.judgmentIds as string[]);
    await prisma.draftJudgment.deleteMany({ where: { draftId: id } });
    if (judgmentIds.length > 0) await prisma.draftJudgment.createMany({ data: judgmentIds.map((judgmentId) => ({ draftId: id, judgmentId: String(judgmentId) })), skipDuplicates: true });
  }
  return NextResponse.json(updated);
});

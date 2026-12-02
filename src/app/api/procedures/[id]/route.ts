import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { dedupeIds } from '@/lib/links';
import { withApi } from '@/lib/api';
// PATCH updates a procedure and replaces its supporting-judgment links
// (deduplicated). Pass judgmentIds to set the links; omit it to leave them.
export const PATCH = withApi(async(req: Request, { params }: { params: Promise<{ id: string }> })  =>{
  await requireRole(['OWNER', 'EDITOR']);
  const { id } = await params;
  const b = await req.json();
  const p = await prisma.procedure.findUnique({ where: { id } });
  if (!p) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  const data: Record<string, unknown> = {};
  for (const k of ['title', 'category', 'court', 'jurisdiction', 'statutoryRules', 'localCourtRules', 'responsibleBranch', 'prerequisites', 'requiredDocuments', 'commonObjections', 'feeFormRefs', 'deadlines', 'practicalNotes', 'officialRefs', 'lastCheckedAt', 'status'] as const) if (b[k] !== undefined) data[k] = b[k];
  if (b.steps !== undefined) data.steps = b.steps;
  if (b.scheduledAt !== undefined) data.scheduledAt = b.scheduledAt ? new Date(b.scheduledAt) : null;
  const updated = await prisma.procedure.update({ where: { id }, data: data as never });
  if (b.judgmentIds !== undefined) {
    const judgmentIds = dedupeIds(b.judgmentIds as string[]);
    await prisma.procedureJudgment.deleteMany({ where: { procedureId: id } });
    if (judgmentIds.length > 0) await prisma.procedureJudgment.createMany({ data: judgmentIds.map((judgmentId) => ({ procedureId: id, judgmentId: String(judgmentId) })), skipDuplicates: true });
  }
  return NextResponse.json(updated);
});

import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { dedupeIds } from '@/lib/links';
import { withApi } from '@/lib/api';
export const POST = withApi(async(req: Request)  =>{
  await requireRole(['OWNER', 'EDITOR']);
  const f = await req.formData();
  const p = await prisma.procedure.create({ data: { title: String(f.get('title')), category: String(f.get('category')) } });
  return NextResponse.redirect(new URL('/admin/procedures', req.url));
});
// GET returns published procedures with their supporting judgment ids.
export const GET = withApi(async()  =>{
  const rows = await prisma.procedure.findMany({ where: { status: 'PUBLISHED', deletedAt: null }, include: { judgments: { select: { judgmentId: true } } } });
  return NextResponse.json(rows.map((p) => ({ ...p, judgmentIds: dedupeIds(p.judgments.map((x) => x.judgmentId)) })));
});

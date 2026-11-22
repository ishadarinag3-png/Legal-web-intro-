import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { dedupeIds } from '@/lib/links';
export async function POST(req: Request) {
  await requireRole(['SUPER_ADMIN', 'CONTENT_ADMIN']);
  const f = await req.formData();
  const p = await prisma.procedure.create({ data: { title: String(f.get('title')), category: String(f.get('category')) } });
  return NextResponse.redirect(new URL('/admin/procedures', req.url));
}
// GET returns published procedures with their supporting judgment ids.
export async function GET() {
  const rows = await prisma.procedure.findMany({ where: { status: 'PUBLISHED', deletedAt: null }, include: { judgments: { select: { judgmentId: true } } } });
  return NextResponse.json(rows.map((p) => ({ ...p, judgmentIds: dedupeIds(p.judgments.map((x) => x.judgmentId)) })));
}

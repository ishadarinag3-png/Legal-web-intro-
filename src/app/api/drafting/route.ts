import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { dedupeIds } from '@/lib/links';
export async function POST(req: Request) {
  await requireRole(['SUPER_ADMIN', 'CONTENT_ADMIN']);
  const f = await req.formData();
  const t = await prisma.draftingTemplate.create({ data: { title: String(f.get('title')), category: String(f.get('category')) } });
  return NextResponse.redirect(new URL('/admin/drafting', req.url));
}
// GET returns published templates with their case-law references and
// version history (earlier versions, from Revision snapshots).
export async function GET() {
  const rows = await prisma.draftingTemplate.findMany({
    where: { status: 'PUBLISHED', deletedAt: null },
    include: { judgments: { select: { judgmentId: true } }, revisions: { orderBy: { createdAt: 'desc' } } },
  });
  return NextResponse.json(rows.map((t) => ({
    ...t,
    judgmentIds: dedupeIds(t.judgments.map((x) => x.judgmentId)),
    versionHistory: t.revisions.map((r) => ({ version: (r.snapshot as { version?: number })?.version ?? 0, note: r.note ?? '', createdAt: r.createdAt.toISOString() })).filter((h) => h.version > 0),
  })));
}

import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole, currentUser } from '@/lib/auth'; import { dedupeIds } from '@/lib/links';
import { withApi } from '@/lib/api';
export const POST = withApi(async(req: Request)  =>{
  await requireRole(['OWNER', 'EDITOR']);
  const f = await req.formData();
  const t = await prisma.draftingTemplate.create({ data: { title: String(f.get('title')), category: String(f.get('category')) } });
  return NextResponse.redirect(new URL('/admin/drafting', req.url));
});
// GET returns published templates with their case-law references and
// version history (earlier versions, from Revision snapshots).
export const GET = withApi(async()  =>{
  // Phase 1D — revision records are admin data: they are only included
  // for a signed-in admin. Public callers get the published template with
  // no revision history attached.
  const u = await currentUser();
  const isAdmin = !!u && ['OWNER', 'EDITOR', 'LEGAL_EDITOR'].includes(u.role);
  const rows = await prisma.draftingTemplate.findMany({
    where: { status: 'PUBLISHED', deletedAt: null },
    include: { judgments: { select: { judgmentId: true } }, revisions: isAdmin ? { orderBy: { createdAt: 'desc' } } : false },
  });
  return NextResponse.json(rows.map((t) => ({
    ...t,
    judgmentIds: dedupeIds(t.judgments.map((x) => x.judgmentId)),
    versionHistory: isAdmin ? (t as { revisions: { snapshot: unknown; note: string | null; createdAt: Date }[] }).revisions.map((r) => ({ version: (r.snapshot as { version?: number })?.version ?? 0, note: r.note ?? '', createdAt: r.createdAt.toISOString() })).filter((h) => h.version > 0) : [],
  })));
});

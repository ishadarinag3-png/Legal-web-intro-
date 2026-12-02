import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { audit } from '@/lib/audit';
import { withApi } from '@/lib/api';

// Restore an earlier PUBLISHED version — Stage 2, Owner-only. Unlike the
// draft restore (POST /api/revisions/[id]/restore), this promotes the
// revision straight to the live published snapshot. The current published
// version is snapshotted as a revision first, so the restore is itself
// undoable. Accepts JSON { revisionId } or a form post from /admin/pages.
export const POST = withApi(async(req: Request, { params }: { params: Promise<{ id: string }> })  =>{
  const u = await requireRole(['OWNER']);
  const { id } = await params;
  const contentType = req.headers.get('content-type') || '';
  let revisionId = '';
  if (contentType.includes('application/json')) {
    const b = await req.json();
    revisionId = String(b.revisionId || '');
  } else {
    const f = await req.formData();
    revisionId = String(f.get('revisionId') || '');
  }
  const rev = await prisma.revision.findUnique({ where: { id: revisionId }, include: { page: { include: { blocks: true } } } });
  if (!rev || rev.pageId !== id || !rev.page) return NextResponse.json({ error: 'Revision not found for this page' }, { status: 404 });
  const snap: any = rev.snapshot;
  // Snapshot the current live version first, so this restore can be undone.
  await prisma.revision.create({
    data: { pageId: id, snapshot: { blocks: (rev.page.publishedSnapshot as any)?.blocks ?? rev.page.blocks.map((b: any) => ({ type: b.type, content: b.content })), title: rev.page.publishedTitle ?? rev.page.title }, note: 'Before published restore', authorId: u.id },
  });
  const p = await prisma.page.update({
    where: { id },
    data: {
      publishedSnapshot: { blocks: snap.blocks || [], title: snap.title || rev.page.title },
      publishedTitle: snap.title || rev.page.title,
      title: snap.title || rev.page.title,
      status: 'PUBLISHED',
      hasUnpublishedEdits: false,
      blocks: { deleteMany: {}, create: (snap.blocks || []).map((x: any, i: number) => ({ type: x.type, content: x.content, sortOrder: i })) },
    },
  });
  await audit(u.id, 'page.restorePublished', 'Page', id, { revisionId });
  if (!contentType.includes('application/json')) return NextResponse.redirect(new URL('/admin/pages', req.url));
  return NextResponse.json({ ok: true, page: p });
});

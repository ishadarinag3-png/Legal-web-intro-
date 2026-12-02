import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { audit } from '@/lib/audit';
import { withApi } from '@/lib/api';
// Phase 1C — restore a previous menu arrangement from a snapshot.
// The current menu is snapshotted first, so restoring is itself reversible.
// Items are recreated in two passes (parents first, then parent links),
// because the snapshot's old ids no longer exist after the menu is cleared.
export const POST = withApi(async(_req: Request, { params }: { params: Promise<{ id: string }> })  =>{
  const u = await requireRole(['OWNER', 'EDITOR']);
  const { id } = await params;
  const snap = await prisma.navSnapshot.findUnique({ where: { id } });
  if (!snap) return NextResponse.json({ error: 'Snapshot not found' }, { status: 404 });
  const current = await prisma.navItem.findMany({ orderBy: { sortOrder: 'asc' } });
  await prisma.navSnapshot.create({ data: { items: current as never, note: 'Before menu restore', authorId: u.id } });
  const items = snap.items as any[];
  const idMap = new Map<string, string>();
  await prisma.$transaction(async (tx) => {
    await tx.navItem.deleteMany({});
    for (const item of items) {
      const created = await tx.navItem.create({ data: { label: String(item.label), href: String(item.href), sortOrder: Number(item.sortOrder || 0), visible: item.visible !== false } });
      if (item.id) idMap.set(String(item.id), created.id);
    }
    for (const item of items) {
      if (item.parentId && item.id && idMap.get(String(item.parentId)) && idMap.get(String(item.id))) {
        await tx.navItem.update({ where: { id: idMap.get(String(item.id))! }, data: { parentId: idMap.get(String(item.parentId)) } });
      }
    }
  });
  await audit(u.id, 'menu.restore', 'NavSnapshot', id);
  return NextResponse.json({ ok: true, restoredItems: items.length });
});

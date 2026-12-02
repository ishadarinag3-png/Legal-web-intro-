import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { audit } from '@/lib/audit';
import { withApi } from '@/lib/api';
// Phase 1C — menu snapshots. GET lists snapshots (newest first).
// POST takes a snapshot of the current menu arrangement. A snapshot is
// also taken automatically before every menu change (see /api/menus).
export const GET = withApi(async()  =>{
  await requireRole(['OWNER', 'EDITOR']);
  const rows = await prisma.navSnapshot.findMany({ orderBy: { createdAt: 'desc' }, take: 20 });
  return NextResponse.json(rows);
});
export const POST = withApi(async(req: Request)  =>{
  const u = await requireRole(['OWNER', 'EDITOR']);
  const b = await req.json().catch(() => ({}));
  const items = await prisma.navItem.findMany({ orderBy: { sortOrder: 'asc' } });
  const row = await prisma.navSnapshot.create({ data: { items: items as never, note: String(b.note || 'Manual snapshot'), authorId: u.id } });
  await audit(u.id, 'menu.snapshot', 'NavSnapshot', row.id);
  return NextResponse.json(row, { status: 201 });
});

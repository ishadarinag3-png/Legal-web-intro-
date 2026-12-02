import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { audit } from '@/lib/audit';
import { withApi } from '@/lib/api';
// GET downloads one stored backup (full JSON payload, admin only).
// DELETE removes a stored backup record.
export const GET = withApi(async(_req: Request, { params }: { params: Promise<{ id: string }> })  =>{
  await requireRole(['OWNER']);
  const { id } = await params;
  const row = await prisma.backup.findUnique({ where: { id } });
  if (!row) return NextResponse.json({ error: 'Backup not found' }, { status: 404 });
  return NextResponse.json(row.payload);
});
export const DELETE = withApi(async(_req: Request, { params }: { params: Promise<{ id: string }> })  =>{
  const u = await requireRole(['OWNER']);
  const { id } = await params;
  await prisma.backup.delete({ where: { id } });
  await audit(u.id, 'backup.delete', 'Backup', id);
  return NextResponse.json({ ok: true });
});

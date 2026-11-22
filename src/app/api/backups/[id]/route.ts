import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { audit } from '@/lib/audit';
// GET downloads one stored backup (full JSON payload, admin only).
// DELETE removes a stored backup record.
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireRole(['SUPER_ADMIN']);
  const { id } = await params;
  const row = await prisma.backup.findUnique({ where: { id } });
  if (!row) return NextResponse.json({ error: 'Backup not found' }, { status: 404 });
  return NextResponse.json(row.payload);
}
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await requireRole(['SUPER_ADMIN']);
  const { id } = await params;
  await prisma.backup.delete({ where: { id } });
  await audit(u.id, 'backup.delete', 'Backup', id);
  return NextResponse.json({ ok: true });
}

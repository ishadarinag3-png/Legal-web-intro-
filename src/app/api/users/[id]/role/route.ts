import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import type { Role } from '@/generated/prisma/client';
import { requireRole } from '@/lib/auth';
import { roleChangeError } from '@/lib/roles';
import { audit } from '@/lib/audit';
import { withApi } from '@/lib/api';

// Role assignment — Stage 2. Owner-only, enforced server-side. Accepts
// JSON { role } or a form post from /admin/users (which redirects back).
// Refuses: non-Owners, invalid roles, changing your own role, and
// demoting the last Owner.
export const POST = withApi(async(req: Request, { params }: { params: Promise<{ id: string }> })  =>{
  const actor = await requireRole(['OWNER']);
  const { id } = await params;
  const contentType = req.headers.get('content-type') || '';
  let newRole = '';
  if (contentType.includes('application/json')) {
    const b = await req.json();
    newRole = String(b.role || '');
  } else {
    const f = await req.formData();
    newRole = String(f.get('role') || '');
  }
  const target = await prisma.user.findUnique({ where: { id } });
  if (!target) return NextResponse.json({ error: 'User not found' }, { status: 404 });
  const ownerCount = await prisma.user.count({ where: { role: 'OWNER' } });
  const err = roleChangeError({ actorRole: actor.role, actorId: actor.id, targetId: target.id, targetRole: target.role, newRole, ownerCount });
  if (err) return NextResponse.json({ error: err }, { status: 403 });
  const updated = await prisma.user.update({ where: { id }, data: { role: newRole as Role } });
  await audit(actor.id, 'user.role', 'User', id, { from: target.role, to: newRole });
  if (!contentType.includes('application/json')) return NextResponse.redirect(new URL('/admin/users', req.url));
  return NextResponse.json({ id: updated.id, email: updated.email, role: updated.role });
});

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/auth';
import { roleChangeError, ASSIGNABLE_ROLES } from '@/lib/roles';
import { audit } from '@/lib/audit';

// Users — Stage 2. Only the Owner can list users or assign roles, and
// that is enforced here on the server, not just by hiding the UI.
export async function GET() {
  await requireRole(['OWNER']);
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'asc' },
    select: { id: true, email: true, name: true, role: true, totpEnabled: true, createdAt: true },
  });
  return NextResponse.json(users);
}

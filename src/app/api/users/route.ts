import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import type { Role } from '@/generated/prisma/client';
import { requireRole, hashPassword } from '@/lib/auth';
import { roleChangeError, ASSIGNABLE_ROLES } from '@/lib/roles';
import { audit } from '@/lib/audit';
import { withApi } from '@/lib/api';

// Users — Stage 2. Only the Owner can list users or assign roles, and
// that is enforced here on the server, not just by hiding the UI.
export const GET = withApi(async()  =>{
  await requireRole(['OWNER']);
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'asc' },
    select: { id: true, email: true, name: true, role: true, totpEnabled: true, createdAt: true },
  });
  return NextResponse.json(users);
});

// POST /api/users — Owner-only. Creates a non-Owner account (any
// assignable role). Password must be at least 12 characters, matching
// first-installation setup. The role is set explicitly: User.role has an
// invalid @default(STUDENT) in the schema (P0), so a create without an
// explicit role would fail Prisma generation/validation.
// Accepts JSON or a form post from /admin/users (which redirects back).
export const POST = withApi(async(req: Request)  =>{
  const actor = await requireRole(['OWNER']);
  const contentType = req.headers.get('content-type') || '';
  let email = '';
  let name: string | null = null;
  let password = '';
  let role = '';
  if (contentType.includes('application/json')) {
    const b = await req.json().catch(() => null);
    if (!b) return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
    email = String(b.email || '').trim().toLowerCase();
    name = typeof b.name === 'string' ? b.name.trim() : null;
    password = String(b.password || '');
    role = String(b.role || '');
  } else {
    const f = await req.formData();
    email = String(f.get('email') || '').trim().toLowerCase();
    name = typeof f.get('name') === 'string' ? (f.get('name') as string).trim() : null;
    password = String(f.get('password') || '');
    role = String(f.get('role') || '');
  }
  if (!email || !email.includes('@')) return NextResponse.json({ error: 'A valid email is required' }, { status: 400 });
  if (password.length < 12) return NextResponse.json({ error: 'Password must be at least 12 characters' }, { status: 400 });
  if (!ASSIGNABLE_ROLES.includes(role as (typeof ASSIGNABLE_ROLES)[number])) return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return NextResponse.json({ error: 'An account with this email already exists' }, { status: 409 });
  const u = await prisma.user.create({
    data: { email, name: name || null, passwordHash: await hashPassword(password), role: role as Role },
  });
  await audit(actor.id, 'user.create', 'User', u.id, { email, role });
  if (!contentType.includes('application/json')) return NextResponse.redirect(new URL('/admin/users', req.url));
  return NextResponse.json({ id: u.id, email: u.email, name: u.name, role: u.role, totpEnabled: false }, { status: 201 });
});

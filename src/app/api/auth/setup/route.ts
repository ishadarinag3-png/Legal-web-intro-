import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hashPassword } from '@/lib/auth';
import { signIn } from '@/auth';
import { audit } from '@/lib/audit';
import { withApi } from '@/lib/api';

// First-installation setup — Stage 2. Creates the FIRST account, with the
// Owner role (was Super Admin before Stage 2). Refuses to run again once
// any user exists, so there is no way to create a second first Owner.
// Password must be at least 12 characters. No default credentials.
export const POST = withApi(async(req: Request)  =>{
  const f = await req.formData();
  const email = String(f.get('email') || '').trim().toLowerCase();
  const password = String(f.get('password') || '');
  if (await prisma.user.count() > 0) return NextResponse.json({ error: 'Setup already completed' }, { status: 409 });
  if (password.length < 12) return NextResponse.json({ error: 'Password must be at least 12 characters' }, { status: 400 });
  const u = await prisma.user.create({ data: { email, name: 'Owner', passwordHash: await hashPassword(password), role: 'OWNER' } });
  await audit(u.id, 'user.create', 'User', u.id);
  // Sign the new Owner straight in through Auth.js (creates the JWT session).
  await signIn('credentials', { email, password, redirectTo: '/admin' });
  return NextResponse.redirect(new URL('/admin', req.url));
});

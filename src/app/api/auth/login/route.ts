import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { verifyPassword, createSession, isLockedOut, shouldLock, LOCKOUT_MS } from '@/lib/auth'; import { authenticator } from 'otplib';
// Sign-in with lockout: 5 consecutive failed passwords lock the account for
// 15 minutes. A successful sign-in resets the failure count. Wrong passwords
// and unknown emails return the same generic error (no user enumeration).
export async function POST(req: Request) {
  const f = await req.formData();
  const email = String(f.get('email') || '');
  const password = String(f.get('password') || '');
  const totp = String(f.get('totp') || '');
  const u = await prisma.user.findUnique({ where: { email } });
  if (!u) return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
  if (isLockedOut(u.lockedUntil)) return NextResponse.json({ error: 'Account locked after repeated failed sign-ins. Try again later.' }, { status: 429 });
  if (!(await verifyPassword(password, u.passwordHash))) {
    const failedAttempts = u.failedAttempts + 1;
    await prisma.user.update({ where: { id: u.id }, data: { failedAttempts, ...(shouldLock(failedAttempts) ? { lockedUntil: new Date(Date.now() + LOCKOUT_MS) } : {}) } });
    return NextResponse.json({ error: 'Invalid credentials' }, { status: 401 });
  }
  if (u.totpEnabled) {
    if (!u.totpSecret || !authenticator.check(totp, u.totpSecret)) return NextResponse.json({ error: 'TOTP code required / invalid' }, { status: 401 });
  }
  await prisma.user.update({ where: { id: u.id }, data: { failedAttempts: 0, lockedUntil: null } });
  await createSession(u.id);
  return NextResponse.redirect(new URL('/admin', req.url));
}

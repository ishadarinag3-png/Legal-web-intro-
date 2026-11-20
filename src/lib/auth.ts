// Auth: bcrypt passwords, SHA-256-hashed server-side session tokens, no defaults.
// First-installation setup (POST /api/auth/setup) creates the ONE Super Admin;
// it refuses to run again once any user exists. TOTP enrolment uses otplib;
// totpEnabled is only honoured after a verified TOTP code (see /api/auth/mfa).
import bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { cookies } from 'next/headers';
import { prisma } from './prisma';
export const SESSION_COOKIE = 'lpa_session';
export async function hashPassword(pw: string) { return bcrypt.hash(pw, 12); }
export async function verifyPassword(pw: string, hash: string) { return bcrypt.compare(pw, hash); }
export function hashToken(token: string) { return createHash('sha256').update(token).digest('hex'); }
export async function createSession(userId: string) {
  const token = randomBytes(32).toString('hex');
  await prisma.session.create({ data: { tokenHash: hashToken(token), userId, expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000) } });
  (await cookies()).set(SESSION_COOKIE, token, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 7 * 24 * 3600 });
  return token;
}
export async function currentUser() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const s = await prisma.session.findUnique({ where: { tokenHash: hashToken(token) }, include: { user: true } });
  if (!s || s.expiresAt < new Date()) return null;
  return s.user;
}
export async function requireRole(roles: string[]) {
  const u = await currentUser();
  if (!u || !roles.includes(u.role)) throw new Error('Unauthorized');
  return u;
}
export async function destroySession() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (token) await prisma.session.deleteMany({ where: { tokenHash: hashToken(token) } });
  (await cookies()).delete(SESSION_COOKIE);
}

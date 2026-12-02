// Auth — Stage 2 (v1.5.0). Sign-in is Auth.js (next-auth v5, see
// src/auth.ts); this module keeps the pure password/lockout helpers and
// the server-side permission helpers used by every API route.
//
// What changed in Stage 2: createSession/destroySession (hand-rolled
// SHA-256 session tokens) are GONE — sessions are Auth.js JWT sessions.
// currentUser()/requireRole() now read the Auth.js session. Password
// hashes are unchanged (bcryptjs) and TOTP stays a second step after the
// password check, inside the Auth.js Credentials provider.
// No default credentials anywhere: the first Owner is created only by
// first-installation setup (POST /api/auth/setup).
import bcrypt from 'bcryptjs';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { normalizeRole } from '@/lib/roles';

export const SESSION_COOKIE = 'lpa_session'; // legacy cookie name, kept for reference; Auth.js uses its own session cookie
export const SESSION_TTL_MS = 12 * 3600 * 1000; // 12 hours
export const MAX_FAILED_ATTEMPTS = 5;
export const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

export function isLockedOut(lockedUntil: Date | null | undefined, now = new Date()): boolean {
  return !!lockedUntil && lockedUntil > now;
}
export function shouldLock(failedAttempts: number): boolean {
  return failedAttempts >= MAX_FAILED_ATTEMPTS;
}
export async function hashPassword(pw: string) { return bcrypt.hash(pw, 12); }
export async function verifyPassword(pw: string, hash: string) { return bcrypt.compare(pw, hash); }

export type SessionUser = { id: string; email: string; name?: string | null; role: string };

/** Thrown by requireRole(). Carries the HTTP status the route wrapper maps it to. */
export class AuthError extends Error {
  constructor(
    public readonly status: 401 | 403,
    message = 'Unauthorized',
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

/** The signed-in user from the Auth.js session, or null. Role is always a Stage 2 name (legacy values are normalized). */
export async function currentUser(): Promise<SessionUser | null> {
  const session = await auth();
  const u = session?.user as { id?: string; email?: string; name?: string | null; role?: string } | undefined;
  if (!u?.id || !u?.email) return null;
  // Live check: the JWT role is a snapshot from sign-in (up to 12h old).
  // Re-read the user row on every server call, so a demotion or a lock
  // takes effect immediately. This runs in Node only — never in the Edge
  // middleware, which keeps using the token role as a first gate.
  const live = await prisma.user.findUnique({ where: { id: u.id }, select: { email: true, name: true, role: true, lockedUntil: true } });
  if (!live) return null;
  if (isLockedOut(live.lockedUntil)) return null;
  return { id: u.id, email: live.email, name: live.name ?? null, role: normalizeRole(live.role) };
}

/**
 * Server-side permission gate. Accepts Stage 2 role names (OWNER, EDITOR,
 * LEGAL_EDITOR, INSTRUCTOR, LEARNER) and legacy names (SUPER_ADMIN,
 * CONTENT_ADMIN, STUDENT) — both are normalized before comparison.
 * Throws AuthError(401) when there is no session and AuthError(403)
 * when the role is not allowed. Every API route must call this (or
 * currentUser() + a role check) before doing anything.
 */
export async function requireRole(roles: string[]): Promise<SessionUser> {
  const u = await currentUser();
  if (!u) throw new AuthError(401, 'Unauthorized');
  const allowed = roles.map(normalizeRole);
  if (!allowed.includes(u.role)) throw new AuthError(403, 'Forbidden');
  return u;
}

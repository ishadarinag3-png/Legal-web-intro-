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

/** The signed-in user from the Auth.js session, or null. Role is always a Stage 2 name (legacy values are normalized). */
export async function currentUser(): Promise<SessionUser | null> {
  const session = await auth();
  const u = session?.user as { id?: string; email?: string; name?: string | null; role?: string } | undefined;
  if (!u?.id || !u?.email) return null;
  return { id: u.id, email: u.email, name: u.name ?? null, role: normalizeRole(u.role) };
}

/**
 * Server-side permission gate. Accepts Stage 2 role names (OWNER, EDITOR,
 * LEGAL_EDITOR, INSTRUCTOR, LEARNER) and legacy names (SUPER_ADMIN,
 * CONTENT_ADMIN, STUDENT) — both are normalized before comparison.
 * Throws Error('Unauthorized') when there is no session or the role is
 * not allowed. Every API route must call this (or currentUser() + a role
 * check) before doing anything.
 */
export async function requireRole(roles: string[]): Promise<SessionUser> {
  const u = await currentUser();
  const allowed = roles.map(normalizeRole);
  if (!u || !allowed.includes(u.role)) throw new Error('Unauthorized');
  return u;
}

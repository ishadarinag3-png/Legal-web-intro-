import { describe, it, expect, vi } from 'vitest';
import { SESSION_TTL_MS, MAX_FAILED_ATTEMPTS, LOCKOUT_MS, isLockedOut, shouldLock } from '../src/lib/auth';

// src/lib/auth.ts also imports the Auth.js server (src/auth.ts) and the
// Prisma client (src/lib/prisma.ts). Neither is used by the assertions
// below, which only check the pure session/lockout constants and helpers.
// Both are mocked so this suite can load under Vitest:
// - src/auth.ts pulls in next-auth, whose node_modules/next-auth/lib/env.js
//   does `import { NextRequest } from "next/server"` (with next-auth's own
//   comment that Next.js does not correctly use the package.json#exports
//   field). Vitest externalises node_modules, so that import is loaded by
//   native Node ESM, which cannot resolve the extensionless 'next/server'
//   specifier and throws ERR_MODULE_NOT_FOUND (suggesting 'next/server.js').
//   A Vitest resolve alias alone cannot fix this: the import lives inside
//   an externalised package, so Vite's resolver never sees it.
// - src/lib/prisma.ts constructs `new PrismaClient()` at import time, so it
//   also throws until `prisma generate` has succeeded (still P1012-broken
//   in round 2 until the datasource fix lands).
// The real src/lib/auth.ts is still loaded and exercised; only its two
// heavy server-only dependencies are stubbed. Assertions unchanged.
vi.mock('../src/auth', () => ({ auth: async () => null }));
vi.mock('../src/lib/prisma', () => ({ prisma: {} }));

describe('Phase 1B sessions and lockout', () => {
  it('sessions last 12 hours (aligned with the hosted app)', () => {
    expect(SESSION_TTL_MS).toBe(12 * 3600 * 1000);
  });
  it('locks after 5 failed attempts for 15 minutes', () => {
    expect(MAX_FAILED_ATTEMPTS).toBe(5);
    expect(LOCKOUT_MS).toBe(15 * 60 * 1000);
    expect(shouldLock(4)).toBe(false);
    expect(shouldLock(5)).toBe(true);
    expect(isLockedOut(new Date(Date.now() + 60_000))).toBe(true);
    expect(isLockedOut(new Date(Date.now() - 60_000))).toBe(false);
    expect(isLockedOut(null)).toBe(false);
    expect(isLockedOut(undefined)).toBe(false);
  });
});

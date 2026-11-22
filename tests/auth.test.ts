import { describe, it, expect } from 'vitest';
import { SESSION_TTL_MS, MAX_FAILED_ATTEMPTS, LOCKOUT_MS, isLockedOut, shouldLock } from '../src/lib/auth';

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

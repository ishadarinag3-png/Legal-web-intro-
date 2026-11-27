import { describe, it, expect } from 'vitest';
import {
  normalizeRole,
  canAccessDashboard,
  canAssignRoles,
  canRestorePublished,
  canEditPages,
  isLearner,
  roleChangeError,
} from '../src/lib/roles';

describe('Stage 2 role names and legacy mapping', () => {
  it('maps the old role names onto the Stage 2 names', () => {
    expect(normalizeRole('SUPER_ADMIN')).toBe('OWNER');
    expect(normalizeRole('CONTENT_ADMIN')).toBe('EDITOR');
    expect(normalizeRole('STUDENT')).toBe('LEARNER');
    expect(normalizeRole('OWNER')).toBe('OWNER');
    expect(normalizeRole('LEGAL_EDITOR')).toBe('LEGAL_EDITOR');
    expect(normalizeRole('INSTRUCTOR')).toBe('INSTRUCTOR');
  });

  it('lets staff into the dashboard and keeps Learners out', () => {
    expect(canAccessDashboard('OWNER')).toBe(true);
    expect(canAccessDashboard('EDITOR')).toBe(true);
    expect(canAccessDashboard('LEGAL_EDITOR')).toBe(true);
    expect(canAccessDashboard('INSTRUCTOR')).toBe(true);
    expect(canAccessDashboard('LEARNER')).toBe(false);
    expect(canAccessDashboard('STUDENT')).toBe(false); // legacy Learner
    expect(canAccessDashboard(null)).toBe(false);
    expect(canAccessDashboard(undefined)).toBe(false);
    expect(isLearner('LEARNER')).toBe(true);
    expect(isLearner('STUDENT')).toBe(true);
    expect(isLearner('EDITOR')).toBe(false);
  });

  it('lets only the Owner assign roles or restore a published version', () => {
    expect(canAssignRoles('OWNER')).toBe(true);
    expect(canAssignRoles('EDITOR')).toBe(false);
    expect(canAssignRoles('LEARNER')).toBe(false);
    expect(canRestorePublished('OWNER')).toBe(true);
    expect(canRestorePublished('EDITOR')).toBe(false);
    expect(canRestorePublished('SUPER_ADMIN')).toBe(true); // legacy Owner
  });

  it('lets Owners, Editors and Legal Editors edit pages, not Learners', () => {
    expect(canEditPages('OWNER')).toBe(true);
    expect(canEditPages('EDITOR')).toBe(true);
    expect(canEditPages('LEGAL_EDITOR')).toBe(true);
    expect(canEditPages('INSTRUCTOR')).toBe(false);
    expect(canEditPages('LEARNER')).toBe(false);
  });
});

describe('Stage 2 role-assignment rules (server-side)', () => {
  const base = { actorRole: 'OWNER', actorId: 'a1', targetId: 'u2', targetRole: 'LEARNER', newRole: 'EDITOR', ownerCount: 2 };
  it('allows the Owner to promote a Learner to Editor', () => {
    expect(roleChangeError(base)).toBeNull();
  });
  it('refuses a non-Owner assigning roles', () => {
    expect(roleChangeError({ ...base, actorRole: 'EDITOR' })).toBe('Only the Owner can assign roles');
    expect(roleChangeError({ ...base, actorRole: 'LEARNER' })).toBe('Only the Owner can assign roles');
  });
  it('refuses an invalid role', () => {
    expect(roleChangeError({ ...base, newRole: 'SUPER_ADMIN' })).toBe('Invalid role');
    expect(roleChangeError({ ...base, newRole: 'ADMIN' })).toBe('Invalid role');
  });
  it('refuses changing your own role', () => {
    expect(roleChangeError({ ...base, targetId: 'a1' })).toBe('You cannot change your own role');
  });
  it('refuses demoting the last Owner', () => {
    expect(roleChangeError({ ...base, targetRole: 'OWNER', newRole: 'EDITOR', ownerCount: 1 })).toBe('Cannot demote the last Owner');
    expect(roleChangeError({ ...base, targetRole: 'OWNER', newRole: 'EDITOR', ownerCount: 2 })).toBeNull();
    expect(roleChangeError({ ...base, targetRole: 'OWNER', newRole: 'OWNER', ownerCount: 1 })).toBeNull();
  });
});

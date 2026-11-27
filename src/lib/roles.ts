// Roles — Stage 2 (v1.5.0). Pure functions; no database access, so they
// are unit-testable (see tests/roles.test.ts).
//
// Role names: Owner, Editor, Learner are the Stage 2 names. They map onto
// the pre-Stage 2 names: SUPER_ADMIN -> OWNER, CONTENT_ADMIN -> EDITOR,
// STUDENT -> LEARNER. LEGAL_EDITOR and INSTRUCTOR keep their narrower
// scopes. Legacy names are still accepted by normalizeRole() so old data,
// old API clients and the migration window keep working; new code must use
// the Stage 2 names.
export const ROLES = ['OWNER', 'EDITOR', 'LEGAL_EDITOR', 'INSTRUCTOR', 'LEARNER'] as const;
export type RoleName = (typeof ROLES)[number];

// Roles the Owner may assign to another user (every role except none —
// the Owner can assign any role, including Owner, subject to the
// last-Owner guard in canChangeRole()).
export const ASSIGNABLE_ROLES: RoleName[] = ['OWNER', 'EDITOR', 'LEGAL_EDITOR', 'INSTRUCTOR', 'LEARNER'];

// Roles allowed into the Owner Dashboard (/admin). Learners are NOT staff:
// a Learner session is redirected to the public site by the middleware and
// by the admin layout — the dashboard is never shown to a Learner.
export const STAFF_ROLES: RoleName[] = ['OWNER', 'EDITOR', 'LEGAL_EDITOR', 'INSTRUCTOR'];

// Roles allowed to create/edit/preview/publish basic pages.
export const PAGE_EDITOR_ROLES: RoleName[] = ['OWNER', 'EDITOR', 'LEGAL_EDITOR'];

const LEGACY_ROLE_MAP: Record<string, RoleName> = {
  SUPER_ADMIN: 'OWNER',
  CONTENT_ADMIN: 'EDITOR',
  STUDENT: 'LEARNER',
};

/** Map a stored role value (new or legacy) to its Stage 2 name. Unknown values pass through unchanged. */
export function normalizeRole(role: string | null | undefined): string {
  if (!role) return '';
  return LEGACY_ROLE_MAP[role] ?? role;
}

/** True when the (possibly legacy) role may open the Owner Dashboard. */
export function canAccessDashboard(role: string | null | undefined): boolean {
  return STAFF_ROLES.includes(normalizeRole(role) as RoleName);
}

/** True only for the Owner. Only the Owner can assign roles. */
export function canAssignRoles(role: string | null | undefined): boolean {
  return normalizeRole(role) === 'OWNER';
}

/** True only for the Owner. Only the Owner can restore an earlier published version of a page. */
export function canRestorePublished(role: string | null | undefined): boolean {
  return normalizeRole(role) === 'OWNER';
}

/** True when the role may create/edit/preview/publish basic pages. */
export function canEditPages(role: string | null | undefined): boolean {
  return PAGE_EDITOR_ROLES.includes(normalizeRole(role) as RoleName);
}

/** True for a Learner (including the legacy STUDENT value). */
export function isLearner(role: string | null | undefined): boolean {
  return normalizeRole(role) === 'LEARNER';
}

export type RoleChangeRequest = {
  actorRole: string;
  actorId: string;
  targetId: string;
  targetRole: string;
  newRole: string;
  /** Number of users who currently hold the Owner role (excluding nobody). */
  ownerCount: number;
};

/**
 * Pure server-side rule for role assignment. Returns an error message when
 * the change must be refused, or null when it is allowed. Used by
 * POST /api/users/[id]/role and by the admin Users page.
 * Rules: only the Owner assigns roles; the new role must be assignable;
 * nobody changes their own role; the last Owner cannot be demoted or
 * removed (ownerCount counts Owners before the change).
 */
export function roleChangeError(r: RoleChangeRequest): string | null {
  if (!canAssignRoles(r.actorRole)) return 'Only the Owner can assign roles';
  if (!ASSIGNABLE_ROLES.includes(r.newRole as RoleName)) return 'Invalid role';
  if (r.actorId === r.targetId) return 'You cannot change your own role';
  if (normalizeRole(r.targetRole) === 'OWNER' && r.ownerCount <= 1 && r.newRole !== 'OWNER') {
    return 'Cannot demote the last Owner';
  }
  return null;
}

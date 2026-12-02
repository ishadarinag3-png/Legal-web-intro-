import { prisma } from '@/lib/prisma';
import { currentUser } from '@/lib/auth';
import { canAssignRoles, ASSIGNABLE_ROLES } from '@/lib/roles';
import { redirect } from 'next/navigation';

// Users & roles — Stage 2, Owner-only. Only the Owner can assign roles
// (enforced server-side in POST /api/users/[id]/role); this page is not
// shown to anyone else. The Owner cannot change their own role here, and
// cannot demote the last Owner — both are refused by the endpoint.
export default async function Users() {
  const me = await currentUser();
  if (!me || !canAssignRoles(me.role)) redirect('/admin');
  const users = await prisma.user.findMany({ orderBy: { createdAt: 'asc' }, select: { id: true, email: true, name: true, role: true, totpEnabled: true } });
  return (
    <div>
      <h1 className="text-2xl font-bold">Users &amp; roles</h1>
      <p className="text-sm mt-1">Only the Owner can assign roles. New accounts are created by the Owner; there is no public sign-up. Roles: Owner (full control), Editor (content), Legal Editor (narrow editing), Instructor, Learner (reads published content only, no dashboard).</p>
      <form method="post" action="/api/users" className="card mt-2">
        <h2 className="font-bold">Create account</h2>
        <p className="text-sm">Only the Owner can create accounts. New accounts sign in at /admin/login; enrol MFA in Security settings.</p>
        <label className="text-sm">Email <input name="email" type="email" required /></label>
        <label className="text-sm">Name <input name="name" /></label>
        <label className="text-sm">Password (min 12 characters) <input name="password" type="password" required /></label>
        <label className="text-sm">Role <select name="role">{ASSIGNABLE_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}</select></label>
        <button>Create account</button>
      </form>
      {users.map((u) => (
        <div key={u.id} className="card mt-2">
          <p>{u.email} {u.name ? `· ${u.name}` : ''} · {u.role} · MFA {u.totpEnabled ? 'on' : 'off'}</p>
          {u.id === me.id ? (
            <p className="text-sm">This is you — you cannot change your own role.</p>
          ) : (
            <form method="post" action={`/api/users/${u.id}/role`} className="flex gap-2 mt-2">
              <select name="role" defaultValue={u.role}>
                {ASSIGNABLE_ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
              </select>
              <button>Change role</button>
            </form>
          )}
        </div>
      ))}
    </div>
  );
}

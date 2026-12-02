import { currentUser } from '@/lib/auth';
import { canAccessDashboard, canAssignRoles } from '@/lib/roles';
import Link from 'next/link';
import { redirect } from 'next/navigation';

// Stage 2 — server-side dashboard gate (defence in depth behind the
// Auth.js middleware). Unauthenticated visitors go to sign-in; signed-in
// Learners are redirected to the public home page and never see the
// dashboard. The Users link is shown only to the Owner — role assignment
// is Owner-only, enforced server-side in POST /api/users/[id]/role.
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const u = await currentUser();
  if (!u) redirect('/admin/login');
  if (!canAccessDashboard(u.role)) redirect('/');
  const isOwner = canAssignRoles(u.role);
  return (
    <div>
      <nav className="flex flex-wrap gap-3 border-b pb-2 mb-4">
        <Link href="/admin">Overview</Link>
        <Link href="/admin/pages">Pages</Link>
        <Link href="/admin/courses">Courses</Link>
        <Link href="/admin/judgments">Judgments</Link>
        <Link href="/admin/procedures">Procedures</Link>
        <Link href="/admin/drafting">Drafting</Link>
        <Link href="/admin/files">Files</Link>
        <Link href="/admin/modules">Modules</Link>
        <Link href="/admin/menus">Menus</Link>
        <Link href="/admin/settings">Settings</Link>
        <Link href="/admin/trash">Trash</Link>
        {isOwner && <Link href="/admin/users">Users</Link>}
        <form method="post" action="/api/auth/logout" className="ml-auto">
          <span>{u.email} ({u.role})</span>
          <button type="submit">Sign out</button>
        </form>
      </nav>
      {children}
    </div>
  );
}

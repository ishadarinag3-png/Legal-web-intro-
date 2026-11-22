import { NextResponse } from 'next/server'; import { prisma } from '@/lib/prisma'; import { requireRole } from '@/lib/auth'; import { checkNavItems } from '@/lib/nav';
// Phase 1C — check-all-links audit for the menu builder: validates every
// saved nav destination server-side and reports each broken one.
export async function GET() {
  await requireRole(['SUPER_ADMIN', 'CONTENT_ADMIN']);
  const items = await prisma.navItem.findMany({ orderBy: { sortOrder: 'asc' } });
  const problems = checkNavItems(items.map((i) => ({ id: i.id, label: i.label, href: i.href })));
  return NextResponse.json({ total: items.length, problems, ok: problems.length === 0 });
}

import { NextResponse } from 'next/server'; import { searchAcademy, loadSearchIndex } from '@/lib/search'; import { currentUser } from '@/lib/auth'; import { canAccessDashboard } from '@/lib/roles';
import { withApi } from '@/lib/api';
// GET /api/search?q=… — unified results with relationship context in both
// directions (which course/lesson a judgment belongs to, which judgments
// support a procedure, …) and an href that opens the right page.
// Phase 1D — unauthenticated search is FORCED to public-only: ?public=0
// is honoured only for a signed-in admin. Before this fix an anonymous
// caller could pass public=0 and read draft content through search.
export const GET = withApi(async(req: Request)  =>{
  const params = new URL(req.url).searchParams;
  const q = params.get('q') || '';
  if (!q) return NextResponse.json({ results: [] });
  const u = await currentUser();
  const publicOnly = !canAccessDashboard(u?.role) || params.get('public') !== '0';
  const results = searchAcademy(await loadSearchIndex(), q, publicOnly);
  return NextResponse.json({ results });
});

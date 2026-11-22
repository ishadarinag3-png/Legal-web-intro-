import { NextResponse } from 'next/server'; import { searchAcademy, loadSearchIndex } from '@/lib/search';
// GET /api/search?q=… — unified results with relationship context in both
// directions (which course/lesson a judgment belongs to, which judgments
// support a procedure, …) and an href that opens the right page.
// Public search (default) only matches PUBLISHED rows; ?public=0 is
// admin-only and also matches drafts.
export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const q = params.get('q') || '';
  if (!q) return NextResponse.json({ results: [] });
  const publicOnly = params.get('public') !== '0';
  const results = searchAcademy(await loadSearchIndex(), q, publicOnly);
  return NextResponse.json({ results });
}

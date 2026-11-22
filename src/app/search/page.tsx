import Link from 'next/link';
import { searchAcademy, loadSearchIndex } from '@/lib/search';

// Search the Academy — results carry relationship context (which course and
// lesson a judgment belongs to, and back) and link to the right page.
export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = '' } = await searchParams;
  const results = q ? searchAcademy(await loadSearchIndex(), q, true) : [];
  return (
    <div>
      <h1 className="text-2xl font-bold">Search the Academy</h1>
      <form className="flex gap-2 mt-2"><input name="q" defaultValue={q} placeholder="Course, lesson, judgment, procedure, template…" /><button>Search</button></form>
      {q && (
        <div className="mt-4 space-y-3">
          {results.length === 0 && <p>Nothing published matches “{q}”.</p>}
          {results.map((r) => (
            <Link key={`${r.kind}-${r.id}`} href={r.href} className="card mt-2 block">
              <span className="text-xs font-semibold uppercase">{r.kind}</span>
              <span className="block text-lg font-semibold">{r.title}</span>
              <span className="block text-sm">{r.snippet}</span>
              {r.context && <span className="block text-xs mt-1 font-medium">{r.context}</span>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

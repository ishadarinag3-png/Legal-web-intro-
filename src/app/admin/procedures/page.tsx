import { prisma } from '@/lib/prisma';
// Admin procedures. Phase 1B: a procedure lists its supporting judgments
// from the shared judgment library (PATCH /api/procedures/[id] with
// judgmentIds, deduplicated) — no duplicate judgment copies.
export default async function Procedures() {
  const p = await prisma.procedure.findMany({ where: { deletedAt: null }, include: { _count: { select: { judgments: true } } } });
  return <div><h1 className="text-2xl font-bold">Court Procedures</h1><form method="post" action="/api/procedures" className="flex gap-2 mt-2"><input name="title" required placeholder="Procedure title" /><input name="category" required placeholder="Category e.g. filing-civil-suit" /><button>Create procedure</button></form>{p.map((x) => <div key={x.id} className="card mt-2">{x.title} — {x.category} · {x._count.judgments} supporting judgment(s) · last checked {x.lastCheckedAt ? x.lastCheckedAt.toISOString().slice(0, 10) : 'not recorded'}</div>)}</div>;
}

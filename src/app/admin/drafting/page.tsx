import { prisma } from '@/lib/prisma';
// Admin drafting library. Phase 1B: editing a template snapshots the
// previous version first (PATCH /api/drafting/[id]) — v2 keeps a v1 history
// entry — and templates link case-law references from the shared library.
export default async function Drafting() {
  const t = await prisma.draftingTemplate.findMany({ where: { deletedAt: null }, include: { _count: { select: { judgments: true, revisions: true } } } });
  return <div><h1 className="text-2xl font-bold">Drafting Library</h1><form method="post" action="/api/drafting" className="flex gap-2 mt-2"><input name="title" required placeholder="Template title" /><input name="category" required placeholder="Category" /><button>Create template</button></form>{t.map((x) => <div key={x.id} className="card mt-2">{x.title} — v{x.version} · {x._count.judgments} case-law reference(s) · {x._count.revisions} earlier version(s) saved</div>)}</div>;
}

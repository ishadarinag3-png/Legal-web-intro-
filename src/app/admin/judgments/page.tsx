import { prisma } from '@/lib/prisma';
// Admin judgments. Phase 1B: one judgment record links both ways — the
// counts below show how many lessons, procedures and drafting templates
// each judgment is linked to. Link/unlink via POST /api/judgments/[id]/links
// ({ owner: 'lesson' | 'procedure' | 'draft', ownerId, linked }).
export default async function Judgments() {
  const j = await prisma.judgment.findMany({ where: { deletedAt: null }, include: { _count: { select: { lessons: true, procedures: true, templates: true } } } });
  return <div><h1 className="text-2xl font-bold">Judgments</h1><p className="text-sm">Enter details manually. Never mark VERIFIED without documented human review. One judgment record can be linked from many lessons, procedures and templates — never upload a duplicate copy.</p><form method="post" action="/api/judgments" className="grid gap-2 mt-2"><input name="caseTitle" required placeholder="Case title" /><input name="caseNumber" placeholder="Case number" /><input name="court" placeholder="Court" /><input name="subject" placeholder="Subject" /><button>Create judgment (draft, unreviewed)</button></form>{j.map((x) => <div key={x.id} className="card mt-2">{x.caseTitle} — {x.verification} · linked to {x._count.lessons} lesson(s), {x._count.procedures} procedure(s), {x._count.templates} template(s)</div>)}</div>;
}
